// SetupFlow.jsx – Flow 1: family adds medicines by voice (with read-back + "haan" confirm)
// plus a manual form fallback so setup always works even without a mic.

import React, { useState } from 'react';
import { useVoiceSession } from '../voice/useVoiceSession.js';
import { parseSchedule } from '../nlu/parseSchedule.js';
import { matchMedicine } from '../nlu/matchMedicine.js';
import lines from '../voice/lines.js';

const KNOWN_KEYS = ['bp', 'sugar', 'thyroid', 'heart'];
const KEY_LABEL = { bp: 'बीपी', sugar: 'शुगर', thyroid: 'थायराइड', heart: 'दिल' };
const KEY_COLOR = { bp: 'लाल', sugar: 'पीली', thyroid: 'सफ़ेद', heart: 'लाल' };
const KEY_CRITICAL = { bp: true, sugar: true, thyroid: false, heart: true };

const COLOURS = ['लाल', 'सफ़ेद', 'पीली', 'नीली', 'हरी', 'गुलाबी'];

export function formatTimeHi(timeStr) {
  const [h, m] = String(timeStr).split(':').map(Number);
  let period = 'रात';
  if (h >= 4 && h <= 11) period = 'सुबह';
  else if (h >= 12 && h <= 15) period = 'दोपहर';
  else if (h >= 16 && h <= 19) period = 'शाम';
  let hour12 = h % 12;
  if (hour12 === 0) hour12 = 12;
  if (m === 0) return `${period} ${hour12} बजे`;
  if (m === 30) return `${period} साढ़े ${hour12} बजे`;
  if (m === 15) return `${period} सवा ${hour12} बजे`;
  if (m === 45) {
    const prev = hour12 === 1 ? 12 : hour12 - 1;
    return `${period} पौने ${prev + 1} बजे`;
  }
  return `${period} ${hour12} बजकर ${m} मिनट`;
}

function foodLabel(food) {
  if (food === 'before') return 'खाने से पहले';
  if (food === 'after') return 'खाने के बाद';
  if (food === 'empty') return 'खाली पेट';
  return '';
}

function segmentSummary(seg) {
  const name = seg.nameHi || KEY_LABEL[seg.key] || seg.key || 'दवाई';
  const qty = seg.qty === 0.5 ? 'आधी' : `${seg.qty || 1}`;
  const food = foodLabel(seg.food);
  return `${formatTimeHi(seg.time)} ${name} की ${qty} गोली${food ? ', ' + food : ''}`;
}

function toMedicine(seg, index) {
  const key = seg.key && seg.key !== 'other' ? seg.key : 'other';
  return {
    id: `m${Date.now()}_${index}`,
    key,
    nameHi: seg.nameHi || KEY_LABEL[key] || 'दवाई',
    color: seg.color || KEY_COLOR[key] || 'सफ़ेद',
    qty: seg.qty || 1,
    time: seg.time,
    food: seg.food === 'unspecified' ? '' : seg.food || '',
    critical: KEY_CRITICAL[key] || false,
    createdAt: Date.now(),
  };
}

export default function SetupFlow({ medicines, onSave, onCancel }) {
  const { status, lastSpoken, lastHeard, runSession, speakOnly } = useVoiceSession();
  const [step, setStep] = useState('idle'); // idle | confirm | needsName
  const [draft, setDraft] = useState([]);
  const [heard, setHeard] = useState('');
  const [candidateKeys, setCandidateKeys] = useState([]);
  const [hint, setHint] = useState('');

  // Manual form state
  const [manualKey, setManualKey] = useState('bp');
  const [manualTime, setManualTime] = useState('08:00');
  const [manualQty, setManualQty] = useState(1);
  const [manualFood, setManualFood] = useState('after');
  const [manualColor, setManualColor] = useState('लाल');

  const saveDraft = (segs) => {
    const list = (segs || draft).map((s, i) => toMedicine(s, i));
    speakOnly(lines.saved);
    onSave(list);
  };

  const goConfirm = (segs) => {
    setDraft(segs);
    setStep('confirm');
    const summary = segs.map(segmentSummary).join(', ');
    const readback = lines.confirmSetup.replace('{schedule}', summary);
    runSession(readback, (intent) => {
      if (intent === 'YES' || intent === 'TAKEN') {
        saveDraft(segs);
      } else if (intent === 'NO') {
        setHint('ठीक है, दोबारा बोलिए।');
        setStep('idle');
      } else {
        // USE_BUTTONS / UNCLEAR / anything else: show the confirm buttons
        setDraft(segs);
        setStep('confirm');
      }
    });
  };

  const handleScheduleHeard = (intent, heardText) => {
    if (!heardText) return;
    setHeard(heardText);
    const segs = parseSchedule(heardText);
    if (segs.length === 0) {
      setHint('समय समझ नहीं आया। जैसे बोलिए: "सुबह 8 बजे BP की एक गोली"।');
      runSession(lines.whichMedicine, handleScheduleHeard);
      return;
    }
    if (segs.some((s) => (s.problems || []).includes('ampm'))) {
      setHint('समय साफ़ नहीं था — सुबह / दोपहर / शाम / रात के साथ बोलिए।');
      runSession('समय समझ नहीं आया, दोबारा बोलिए।', handleScheduleHeard);
      return;
    }
    const nameProblem = segs.some((s) => (s.problems || []).includes('name'));
    if (nameProblem) {
      // Closest matches from the heard words (fuzzy), plus all known medicines to tap
      const found = new Set();
      for (const w of heardText.split(/\s+/)) {
        const m = matchMedicine(w);
        if (m) found.add(m.key);
      }
      const candidates = [...found, ...KNOWN_KEYS.filter((k) => !found.has(k))];
      setCandidateKeys(candidates);
      setDraft(segs);
      setStep('needsName');
      speakOnly(lines.whichMedicine);
      return;
    }
    goConfirm(segs);
  };

  const startVoice = () => {
    setHint('');
    setStep('idle');
    runSession('बोलिए — कौन सी दवाई, कब, कितनी गोली?', handleScheduleHeard);
  };

  const pickName = (key) => {
    const fixed = draft.map((s) =>
      (s.problems || []).includes('name')
        ? { ...s, key, nameHi: KEY_LABEL[key] || s.nameHi, problems: (s.problems || []).filter((p) => p !== 'name') }
        : s,
    );
    setDraft(fixed);
    setStep('confirm');
    const summary = fixed.map(segmentSummary).join(', ');
    const readback = lines.confirmSetup.replace('{schedule}', summary);
    runSession(readback, (intent) => {
      if (intent === 'YES' || intent === 'TAKEN') saveDraft(fixed);
      else if (intent === 'NO') {
        setHint('ठीक है, दोबारा बोलिए।');
        setStep('idle');
      } else {
        setDraft(fixed);
        setStep('confirm');
      }
    });
  };

  const saveManual = (e) => {
    e.preventDefault();
    const med = {
      id: `m${Date.now()}_manual`,
      key: manualKey,
      nameHi: KEY_LABEL[manualKey] || manualKey,
      color: manualColor,
      qty: Number(manualQty) || 1,
      time: manualTime,
      food: manualFood === 'unspecified' ? '' : manualFood,
      critical: KEY_CRITICAL[manualKey] || false,
      createdAt: Date.now(),
    };
    onSave([med]);
  };

  return (
    <div className="setup-flow">
      <h3>दवाई जोड़ें</h3>
      <p className="setup-hint">
        बोलकर जोड़ें — जैसे: “सुबह 8 बजे BP की एक गोली, रात 9 बजे थायराइड की एक गोली।”
      </p>

      {status !== 'idle' && (
        <div className="big-text-box">
          <div className="big-text-label">App ने कहा</div>
          <div className="big-text">{lastSpoken}</div>
        </div>
      )}
      {lastHeard && (
        <div className="big-text-box heard-text">
          <div className="big-text-label">मैंने सुना</div>
          <div className="big-text">{lastHeard}</div>
        </div>
      )}
      {heard && step === 'idle' && hint && <p className="setup-hint">{hint}</p>}

      <button
        type="button"
        className="btn btn-huge btn-green setup-mic"
        onClick={startVoice}
        disabled={status !== 'idle'}
      >
        {status === 'idle' ? 'बोलकर जोड़ें' : status === 'listening' ? 'सुन रही हूँ...' : 'बोल रही हूँ...'}
      </button>

      {step === 'needsName' && (
        <div className="setup-fix">
          <p className="setup-hint">कौन सी दवाई है? नीचे से चुनिए:</p>
          <div className="chip-row">
            {candidateKeys.map((k) => (
              <button key={k} type="button" className="chip" onClick={() => pickName(k)}>
                {KEY_LABEL[k] || k}
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 'confirm' && draft.length > 0 && (
        <div className="setup-confirm">
          <p className="setup-hint">ये सही है?</p>
          {draft.map((s, i) => (
            <div key={i} className="dose-item">
              <span className="dose-name">{s.nameHi || KEY_LABEL[s.key] || 'दवाई'}</span>
              <span className="dose-time">{formatTimeHi(s.time)}</span>
              <span className="dose-status">
                {s.qty === 0.5 ? 'आधी' : `${s.qty || 1}`} गोली
                {foodLabel(s.food) ? ` · ${foodLabel(s.food)}` : ''}
              </span>
            </div>
          ))}
          <div className="fallback-buttons">
            <button type="button" className="btn btn-huge btn-green" onClick={() => saveDraft(draft)}>
              हाँ, सही है
            </button>
            <button
              type="button"
              className="btn btn-huge btn-red"
              onClick={() => {
                setHint('ठीक है, दोबारा बोलिए।');
                setStep('idle');
              }}
            >
              नहीं, दोबारा
            </button>
          </div>
        </div>
      )}

      <form className="manual-form" onSubmit={saveManual}>
        <p className="setup-hint">या हाथ से जोड़ें:</p>
        <div className="form-row">
          <label>
            दवाई
            <select value={manualKey} onChange={(e) => { setManualKey(e.target.value); setManualColor(KEY_COLOR[e.target.value] || 'सफ़ेद'); }}>
              {KNOWN_KEYS.map((k) => (
                <option key={k} value={k}>{KEY_LABEL[k]}</option>
              ))}
            </select>
          </label>
          <label>
            समय
            <input type="time" value={manualTime} onChange={(e) => setManualTime(e.target.value)} required />
          </label>
        </div>
        <div className="form-row">
          <label>
            गोली
            <input
              type="number"
              min="0.5"
              max="10"
              step="0.5"
              value={manualQty}
              onChange={(e) => setManualQty(e.target.value)}
            />
          </label>
          <label>
            खाना
            <select value={manualFood} onChange={(e) => setManualFood(e.target.value)}>
              <option value="after">खाने के बाद</option>
              <option value="before">खाने से पहले</option>
              <option value="empty">खाली पेट</option>
              <option value="unspecified">—</option>
            </select>
          </label>
          <label>
            रंग
            <select value={manualColor} onChange={(e) => setManualColor(e.target.value)}>
              {COLOURS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>
        </div>
        <button type="submit" className="btn btn-small btn-save">
          जोड़ें
        </button>
      </form>

      <button type="button" className="btn btn-small btn-back" onClick={onCancel}>
        वापस
      </button>
    </div>
  );
}
