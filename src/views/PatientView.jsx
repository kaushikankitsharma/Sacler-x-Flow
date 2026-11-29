// PatientView.jsx – The patient-facing view with reminders, voice, and button fallbacks
import React, { useState, useEffect, useRef, useCallback } from 'react';
import BigText from '../components/BigText.jsx';
import MicButton from '../components/MicButton.jsx';
import DoseList from '../components/DoseList.jsx';
import DemoBar from '../components/DemoBar.jsx';
import { useVoiceSession } from '../voice/useVoiceSession.js';
import { hasHindiVoice, onVoicesChanged, unlockAudio } from '../voice/speech.js';
import { classifyIntent } from '../nlu/intent.js';
import { answerQuestion } from '../nlu/answer.js';
import { dueReminders, markReminded, applyReply } from '../engine/engine.js';
import { formatReminder } from '../voice/lines.js';
import lines from '../voice/lines.js';

export default function PatientView({ state, onStateChange, currentTime, onFastForward, onNextDose, onReset, demoTime }) {
  const {
    status, lastSpoken, lastHeard,
    runSession, speakOnly, injectNoSpeech, resetSession, isBusy, failCount,
  } = useVoiceSession();

  const [started, setStarted] = useState(false);
  const [showButtons, setShowButtons] = useState(false);
  const [currentDoseId, setCurrentDoseId] = useState(null);
  const [awaitingCriticalConfirm, setAwaitingCriticalConfirm] = useState(false);
  const [emergencyActive, setEmergencyActive] = useState(false);
  const [hindiVoiceOk, setHindiVoiceOk] = useState(() => hasHindiVoice());
  const [typedInput, setTypedInput] = useState('');

  const reminderProcessed = useRef(new Set());
  const stateRef = useRef(state);
  const currentTimeRef = useRef(currentTime);
  const awaitingCriticalRef = useRef(awaitingCriticalConfirm);

  stateRef.current = state;
  currentTimeRef.current = currentTime;
  awaitingCriticalRef.current = awaitingCriticalConfirm;

  // Listen for voiceschanged (voices load asynchronously in Chrome) + strict fallback check
  useEffect(() => {
    setHindiVoiceOk(hasHindiVoice());
    const unsub = onVoicesChanged((ok) => setHindiVoiceOk(ok));
    const timer = setTimeout(() => {
      setHindiVoiceOk(hasHindiVoice({ strict: true }));
    }, 1500);
    return () => {
      unsub();
      clearTimeout(timer);
    };
  }, []);

  // Reset transient UI state when doses are cleared (e.g. DemoBar Reset)
  useEffect(() => {
    if (state.doses.length === 0) {
      reminderProcessed.current.clear();
      setCurrentDoseId(null);
      setShowButtons(false);
      setAwaitingCriticalConfirm(false);
      setEmergencyActive(false);
      resetSession();
    }
  }, [state.doses.length, resetSession]);

  const todayDoses = state.doses.filter(d => {
    const today = new Date(currentTime);
    const dueDate = new Date(d.dueAt);
    return dueDate.toDateString() === today.toDateString();
  }).sort((a, b) => a.dueAt - b.dueAt);

  // Active open dose: currentDoseId if still DUE/MISSED, else oldest DUE dose
  const activeDose = (currentDoseId && state.doses.find(d => d.id === currentDoseId && (d.status === 'DUE' || d.status === 'MISSED')))
    || state.doses.filter(d => d.status === 'DUE').sort((a, b) => a.dueAt - b.dueAt)[0]
    || null;

  const activeMed = activeDose
    ? state.medicines.find(m => m.id === activeDose.medicineId) || null
    : null;

  const logVoice = useCallback((heard, intent) => {
    if (!heard) return;
    const t = currentTimeRef.current;
    onStateChange(prev => ({
      ...prev,
      voiceLog: [...(prev.voiceLog || []), { at: t, heard, intent }],
    }));
  }, [onStateChange]);

  const handleIntent = useCallback((intent, heard, doseId, med) => {
    const latestState = stateRef.current;
    const latestTime = currentTimeRef.current;

    if (heard) {
      logVoice(heard, intent);
    }

    if (intent === 'USE_BUTTONS') {
      setShowButtons(true);
      if (heard !== 'network') {
        speakOnly(lines.useButtons);
      }
      return;
    }

    // Safety rule 2: EMERGENCY works on every screen immediately
    if (intent === 'EMERGENCY') {
      setEmergencyActive(true);
      setShowButtons(true);
      onStateChange(prev => {
        const next = JSON.parse(JSON.stringify(prev));
        const alertId = `${doseId || 'general'}:EMERGENCY`;
        if (!next.alerts.find(a => a.id === alertId)) {
          next.alerts.push({
            id: alertId,
            type: 'EMERGENCY',
            doseId: doseId || '',
            textHi: lines.doctor,
            createdAt: latestTime,
            seen: false,
          });
        }
        return next;
      });
      speakOnly(lines.doctor);
      return;
    }

    if (intent === 'QUESTION') {
      const result = answerQuestion(heard, latestState.medicines, med);
      speakOnly(result.line);
      return;
    }

    if (intent === 'UNRELATED') {
      if (awaitingCriticalRef.current) {
        setShowButtons(true);
        speakOnly(lines.useButtons);
        return;
      }
      if (doseId) {
        failCount.current += 1;
        if (failCount.current >= 2) {
          setShowButtons(true);
        }
      }
      speakOnly(lines.unrelated);
      return;
    }

    if (intent === 'UNCLEAR') {
      if (awaitingCriticalRef.current) {
        setShowButtons(true);
        speakOnly(lines.useButtons);
        return;
      }
      if (doseId) {
        failCount.current += 1;
        if (failCount.current >= 2) {
          setShowButtons(true);
        }
      }
      speakOnly(lines.whichMedicine);
      return;
    }

    // Resolve target dose: explicit doseId, or oldest open DUE/MISSED dose today
    const latestToday = latestState.doses.filter(d => {
      const today = new Date(latestTime);
      return new Date(d.dueAt).toDateString() === today.toDateString();
    }).sort((a, b) => a.dueAt - b.dueAt);

    const openDoses = latestToday.filter(d => d.status === 'DUE' || d.status === 'MISSED');
    const takenDoses = latestToday.filter(d => d.status === 'TAKEN' || d.status === 'TAKEN_LATE');

    const targetDose = doseId
      ? latestState.doses.find(d => d.id === doseId)
      : openDoses[0] || null;
    const targetMed = med || (targetDose
      ? latestState.medicines.find(m => m.id === targetDose.medicineId)
      : null);

    // Safety rules 3 & 4 when no open dose
    if (!targetDose) {
      if (intent === 'TAKEN' || intent === 'YES') {
        if (takenDoses.length > 0) {
          speakOnly(lines.already);
        } else {
          speakOnly(lines.nothingDue);
        }
      }
      return;
    }

    // Safety rule 3: already logged dose
    if ((intent === 'TAKEN' || intent === 'YES') && (targetDose.status === 'TAKEN' || targetDose.status === 'TAKEN_LATE')) {
      speakOnly(lines.already);
      return;
    }

    // Safety rule 5: Critical confirmation follow-up
    if (awaitingCriticalRef.current) {
      if (intent === 'TAKEN' || intent === 'YES') {
        onStateChange(prev => applyReply(prev, targetDose.id, 'TAKEN', latestTime));
        speakOnly(lines.taken);
        setCurrentDoseId(null);
        setAwaitingCriticalConfirm(false);
        setShowButtons(false);
      } else if (intent === 'NO') {
        onStateChange(prev => applyReply(prev, targetDose.id, 'NO', latestTime));
        speakOnly(lines.notTaken);
        setCurrentDoseId(null);
        setAwaitingCriticalConfirm(false);
        setShowButtons(false);
      } else {
        setShowButtons(true);
      }
      return;
    }

    if (intent === 'TAKEN') {
      if (targetMed && targetMed.critical) {
        setCurrentDoseId(targetDose.id);
        setAwaitingCriticalConfirm(true);
        const confirmText = lines.confirmCritical.replace('{med}', targetMed.nameHi);
        runSession(confirmText, (confirmIntent, confirmHeard) => {
          handleIntent(confirmIntent, confirmHeard, targetDose.id, targetMed);
        });
      } else {
        onStateChange(prev => applyReply(prev, targetDose.id, 'TAKEN', latestTime));
        speakOnly(lines.taken);
        setCurrentDoseId(null);
        setShowButtons(false);
      }
    } else if (intent === 'NO') {
      onStateChange(prev => applyReply(prev, targetDose.id, 'NO', latestTime));
      speakOnly(lines.notTaken);
      setCurrentDoseId(null);
      setShowButtons(false);
    } else if (intent === 'LATER') {
      onStateChange(prev => applyReply(prev, targetDose.id, 'LATER', latestTime));
      speakOnly(lines.later);
      setCurrentDoseId(null);
      setShowButtons(false);
    } else if (intent === 'YES') {
      // Bare YES during reminder is not TAKEN – ask explicitly
      setCurrentDoseId(targetDose.id);
      setAwaitingCriticalConfirm(true);
      runSession(lines.askTaken, (confirmIntent, confirmHeard) => {
        handleIntent(confirmIntent, confirmHeard, targetDose.id, targetMed);
      });
    }
  }, [onStateChange, speakOnly, runSession, logVoice, failCount]);

  // Handle a reminder session
  const handleReminder = useCallback((dose) => {
    const med = stateRef.current.medicines.find(m => m.id === dose.medicineId);
    if (!med) return;

    setCurrentDoseId(dose.id);
    setShowButtons(false);
    setAwaitingCriticalConfirm(false);

    const text = formatReminder(med);
    runSession(text, (intent, heard) => {
      handleIntent(intent, heard, dose.id, med);
    });
  }, [runSession, handleIntent]);

  // Check for due reminders when voice session is idle (queues additional reminders)
  useEffect(() => {
    if (!started || status !== 'idle' || isBusy()) return;
    const reminders = dueReminders(state, currentTime);
    if (reminders.length > 0) {
      const dose = reminders[0];
      const key = `${dose.id}_${dose.nextRemindAt}`;
      if (!reminderProcessed.current.has(key)) {
        reminderProcessed.current.add(key);
        onStateChange(prev => markReminded(prev, dose.id, currentTime));
        handleReminder(dose);
      }
    }
  }, [started, status, state, currentTime, onStateChange, handleReminder, isBusy]);

  const handleStart = async () => {
    unlockAudio();
    setStarted(true);
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach(track => track.stop());
      }
    } catch (e) {
      // Mic denied or unavailable: show fallback buttons immediately
      setShowButtons(true);
    }
  };

  const handleButtonTaken = () => {
    const targetDose = activeDose;
    if (!targetDose) {
      const takenToday = todayDoses.some(d => d.status === 'TAKEN' || d.status === 'TAKEN_LATE');
      speakOnly(takenToday ? lines.already : lines.nothingDue);
      return;
    }
    if (targetDose.status === 'TAKEN' || targetDose.status === 'TAKEN_LATE') {
      speakOnly(lines.already);
      return;
    }
    onStateChange(prev => applyReply(prev, targetDose.id, 'BUTTON_TAKEN', currentTime));
    speakOnly(lines.taken);
    setCurrentDoseId(null);
    setShowButtons(false);
    setAwaitingCriticalConfirm(false);
  };

  const handleButtonNo = () => {
    const targetDose = activeDose;
    if (!targetDose) {
      setShowButtons(false);
      return;
    }
    onStateChange(prev => applyReply(prev, targetDose.id, 'NO', currentTime));
    speakOnly(lines.notTaken);
    setCurrentDoseId(null);
    setShowButtons(false);
    setAwaitingCriticalConfirm(false);
  };

  const handleButtonLater = () => {
    const targetDose = activeDose;
    if (!targetDose) return;
    onStateChange(prev => applyReply(prev, targetDose.id, 'LATER', currentTime));
    speakOnly(lines.later);
    setCurrentDoseId(null);
    setShowButtons(false);
    setAwaitingCriticalConfirm(false);
  };

  const handleTypedSubmit = (e) => {
    e.preventDefault();
    if (!typedInput.trim()) return;
    const intent = classifyIntent(typedInput);
    handleIntent(intent, typedInput, activeDose?.id || null, activeMed);
    setTypedInput('');
  };

  const handleNoise = () => {
    injectNoSpeech((intent, heard) => {
      handleIntent(intent, heard, activeDose?.id || null, activeMed);
    });
  };

  const handleMicClick = () => {
    const promptText = activeDose ? lines.askTaken : lines.whichMedicine;
    runSession(promptText, (intent, heard) => {
      handleIntent(intent, heard, activeDose?.id || null, activeMed);
    });
  };

  if (!started) {
    return (
      <div className="patient-view">
        <div className="start-screen">
          <h1>दवाई बोलती है</h1>
          <p className="start-sub">बोलकर दवाई याद दिलाए — हिंदी में</p>
          <p className="disclaimer">{lines.disclaimer}</p>
          <button className="btn btn-start" onClick={handleStart}>
            शुरू करें
          </button>
        </div>
        <DemoBar
          onFastForward={onFastForward}
          onNextDose={onNextDose}
          onNoise={handleNoise}
          onReset={onReset}
          demoTime={demoTime}
        />
      </div>
    );
  }

  return (
    <div className="patient-view">
      <h2 className="greeting">नमस्ते, {state.patientName}</h2>
      <p className="disclaimer-small">{lines.disclaimer}</p>

      {!hindiVoiceOk && (
        <div className="voice-banner">{lines.noHindiVoice}</div>
      )}

      {emergencyActive && (
        <div className="alert-card alert-emergency">
          <div className="alert-text">{lines.doctor}</div>
          <div className="alert-actions">
            {state.patientPhone && (
              <a href={`tel:${state.patientPhone}`} className="btn btn-huge btn-red">
                परिवार को फ़ोन
              </a>
            )}
            <a href="tel:112" className="btn btn-huge btn-red">
              112 पर फ़ोन
            </a>
          </div>
        </div>
      )}

      {activeMed && activeDose && (
        <div className="current-medicine">
          <span className="color-dot" style={{ background: getColor(activeMed.color) }}>●</span>
          <span>
            {activeMed.nameHi} — {activeMed.qty === 0.5 ? 'आधी' : activeMed.qty} गोली — {activeMed.time}
          </span>
        </div>
      )}

      <MicButton status={status} onClick={handleMicClick} />

      <BigText label="App ने कहा" text={lastSpoken} />
      <BigText label="मैंने सुना" text={lastHeard} className="heard-text" />

      {showButtons ? (
        <div className="fallback-buttons">
          <button className="btn btn-huge btn-green" onClick={handleButtonTaken}>
            हाँ, ले ली ✓
          </button>
          <button className="btn btn-huge btn-red" onClick={handleButtonNo}>
            नहीं ली ✗
          </button>
        </div>
      ) : activeDose && (
        <div className="dose-action-buttons">
          <button className="btn btn-action btn-green" onClick={handleButtonTaken}>
            ✓ ले ली
          </button>
          <button className="btn btn-action btn-red" onClick={handleButtonNo}>
            ✗ नहीं ली
          </button>
          <button className="btn btn-action btn-later" onClick={handleButtonLater}>
            बाद में
          </button>
        </div>
      )}

      <form className="typed-input" onSubmit={handleTypedSubmit}>
        <label>टेस्ट के लिए लिखें</label>
        <div className="typed-row">
          <input
            type="text"
            value={typedInput}
            onChange={e => setTypedInput(e.target.value)}
            placeholder="हिंदी में लिखें..."
          />
          <button type="submit" className="btn btn-small">भेजें</button>
        </div>
      </form>

      <DoseList doses={todayDoses} medicines={state.medicines} />

      <DemoBar
        onFastForward={onFastForward}
        onNextDose={onNextDose}
        onNoise={handleNoise}
        onReset={onReset}
        demoTime={demoTime}
      />
    </div>
  );
}

function getColor(colorHi) {
  const map = { 'लाल': '#e53e3e', 'सफ़ेद': '#a0aec0', 'सफेद': '#a0aec0', 'पीली': '#d69e2e', 'नीली': '#3182ce', 'हरी': '#38a169', 'गुलाबी': '#ed64a6' };
  return map[colorHi] || '#718096';
}
