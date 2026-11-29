// FamilyView.jsx – Placeholder for P3 (family view with alerts, setup, etc.)
import React from 'react';
import DemoBar from '../components/DemoBar.jsx';

export default function FamilyView({ state, onStateChange, currentTime, onFastForward, onNextDose, onReset, demoTime }) {
  return (
    <div className="family-view">
      <h2>👨‍👩‍👧 परिवार</h2>
      <p className="disclaimer">यह ऐप डॉक्टर की जगह नहीं है।</p>
      <p style={{ color: '#888', textAlign: 'center' }}>Family view coming in Phase P3.</p>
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
