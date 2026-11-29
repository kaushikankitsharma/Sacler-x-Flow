// FamilyView.jsx – The family view: on-time %, medicine list, alerts, dose log, voice log.
// Setup (Flow 1) opens inline via SetupFlow.

import React, { useState } from 'react';
import DemoBar from '../components/DemoBar.jsx';
import DoseList from '../components/DoseList.jsx';
import AlertCard from '../components/AlertCard.jsx';
import SetupFlow from './SetupFlow.jsx';
import { onTimePercent, applyReply } from '../engine/engine.js';
import lines from '../voice/lines.js';

function foodLabel(food) {
  if (food === 'before') return 'खाने से पहले';
  if (food === 'after') return 'खाने के बाद';
  if (food === 'empty') return 'खाली पेट';
  return '';
}

function getColor(colorHi) {
  const map = { 'लाल': '#e53e3e', 'सफ़ेद': '#a0aec0', 'सफेद': '#a0aec0', 'पीली': '#d69e2e', 'नीली': '#3182ce', 'हरी': '#38a169', 'गुलाबी': '#ed64a6' };
  return map[colorHi] || '#718096';
}

export default function FamilyView({ state, onStateChange, currentTime, onFastForward, onNextDose, onReset, demoTime }) {
  const [showSetup, setShowSetup] = useState(false);

  const percent = onTimePercent(state);

  const todayDoses = state.doses.filter((d) => {
    const today = new Date(currentTime);
    return new Date(d.dueAt).toDateString() === today.toDateString();
  }).sort((a, b) => a.dueAt - b.dueAt);

  const takenToday = todayDoses.filter((d) => d.status === 'TAKEN' || d.status === 'TAKEN_LATE').length;
  const missedToday = todayDoses.filter((d) => d.status === 'MISSED').length;
  const dueToday = todayDoses.filter((d) => d.status === 'DUE').length;

  const alerts = [...(state.alerts || [])].sort((a, b) => b.createdAt - a.createdAt);
  const unseenAlerts = alerts.filter((a) => !a.seen);
  const seenAlerts = alerts.filter((a) => a.seen);

  const voiceLog = [...(state.voiceLog || [])].slice(-5).reverse();

  const handleSaveMedicines = (newMeds) => {
    onStateChange((prev) => ({
      ...prev,
      medicines: [...prev.medicines, ...newMeds],
    }));
    setShowSetup(false);
  };

  const handleDeleteMedicine = (medId) => {
    onStateChange((prev) => ({
      ...prev,
      medicines: prev.medicines.filter((m) => m.id !== medId),
      // Remove that medicine's doses too, so no orphan reminders remain
      doses: prev.doses.filter((d) => d.medicineId !== medId),
    }));
  };

  const handleAlertTaken = (alert) => {
    if (!alert.doseId) return;
    onStateChange((prev) => {
      let next = applyReply(prev, alert.doseId, 'FAMILY_TAKEN', currentTime);
      next = {
        ...next,
        alerts: next.alerts.map((a) => (a.id === alert.id ? { ...a, seen: true } : a)),
      };
      return next;
    });
  };

  const handleAlertSeen = (alert) => {
    onStateChange((prev) => ({
      ...prev,
      alerts: prev.alerts.map((a) => (a.id === alert.id ? { ...a, seen: true } : a)),
    }));
  };

  const handleCallPatient = () => {
    if (state.patientPhone) {
      window.location.href = `tel:${state.patientPhone}`;
    }
  };

  return (
    <div className="family-view">
      <h2 className="greeting">परिवार</h2>
      <p className="disclaimer-small">{lines.disclaimer}</p>

      {/* On-time % stat */}
      <div className="stat-card">
        <div className="stat-label">समय पर खुराक</div>
        <div className="stat-value">{percent === null ? '—' : `${percent}%`}</div>
        <div className="stat-sub">
          {percent === null
            ? 'अभी कोई खुराक पूरी नहीं हुई'
            : '30 मिनट के अंदर ली गई खुराक'}
        </div>
        <div className="stat-counts">
          <span>आज: ली गई {takenToday}</span>
          <span>बाकी {dueToday}</span>
          <span>नहीं ली {missedToday}</span>
        </div>
      </div>

      {/* Setup (Flow 1) */}
      {showSetup ? (
        <SetupFlow
          medicines={state.medicines}
          onSave={handleSaveMedicines}
          onCancel={() => setShowSetup(false)}
        />
      ) : (
        <button type="button" className="btn btn-huge btn-green" onClick={() => setShowSetup(true)}>
          दवाई जोड़ें
        </button>
      )}

      {/* Medicine list */}
      <div className="dose-list">
        <h3>दवाइयाँ ({state.medicines.length})</h3>
        {state.medicines.length === 0 && (
          <div className="dose-list-empty">कोई दवाई नहीं — ऊपर से जोड़ें</div>
        )}
        {state.medicines.map((med) => (
          <div key={med.id} className="dose-item">
            {med.color && (
              <span className="color-dot" style={{ background: getColor(med.color) }}>●</span>
            )}
            <span className="dose-name">
              {med.nameHi}
              {med.critical ? <span className="badge-critical">ज़रूरी</span> : null}
            </span>
            <span className="dose-time">{med.time}</span>
            <span className="dose-status">
              {med.qty === 0.5 ? 'आधी' : `${med.qty}`} गोली
              {foodLabel(med.food) ? ` · ${foodLabel(med.food)}` : ''}
            </span>
            <button
              type="button"
              className="btn-delete"
              aria-label={`${med.nameHi} हटाएँ`}
              onClick={() => handleDeleteMedicine(med.id)}
            >
              ×
            </button>
          </div>
        ))}
      </div>

      {/* Alerts */}
      <div className="alerts-section">
        <h3>अलर्ट ({unseenAlerts.length} नए)</h3>
        {alerts.length === 0 && (
          <div className="dose-list-empty">अभी कोई अलर्ट नहीं</div>
        )}
        {unseenAlerts.map((alert) => {
          const med = alert.doseId
            ? state.medicines.find((m) => m.id === state.doses.find((d) => d.id === alert.doseId)?.medicineId)
            : null;
          return (
            <div key={alert.id} className="alert-wrap">
              <AlertCard alert={alert} medicine={med} onTaken={handleAlertTaken} />
              <div className="alert-actions-row">
                {state.patientPhone && (
                  <button type="button" className="btn btn-small" onClick={handleCallPatient}>
                    परिवार को फ़ोन
                  </button>
                )}
                <button type="button" className="btn btn-small btn-seen" onClick={() => handleAlertSeen(alert)}>
                  देख लिया
                </button>
              </div>
            </div>
          );
        })}
        {seenAlerts.map((alert) => (
          <div key={alert.id} className="alert-wrap alert-seen">
            <div className="alert-text alert-text-seen">{alert.textHi}</div>
            <div className="alert-seen-label">देख लिया</div>
          </div>
        ))}
      </div>

      {/* Today's dose log */}
      <DoseList doses={todayDoses} medicines={state.medicines} />

      {/* Voice log (last 5, for the demo) */}
      {voiceLog.length > 0 && (
        <div className="voice-log">
          <h3>आवाज़ लॉग</h3>
          {voiceLog.map((entry, i) => (
            <div key={i} className="voice-log-row">
              <span className="voice-log-time">
                {new Date(entry.at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false })}
              </span>
              <span className="voice-log-heard">“{entry.heard}”</span>
              <span className="voice-log-intent">{entry.intent}</span>
            </div>
          ))}
        </div>
      )}

      <DemoBar
        onFastForward={onFastForward}
        onNextDose={onNextDose}
        onNoise={() => {}}
        onReset={onReset}
        demoTime={demoTime}
      />
    </div>
  );
}
