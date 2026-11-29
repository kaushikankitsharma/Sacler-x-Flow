// SetupFlow.jsx – Placeholder for P3 (voice medicine setup flow)
import React from 'react';

export default function SetupFlow({ onSave, onCancel }) {
  return (
    <div className="setup-flow">
      <h2>दवाई जोड़ें</h2>
      <p style={{ color: '#888', textAlign: 'center' }}>Setup flow coming in Phase P3.</p>
      <button className="btn" onClick={onCancel}>वापस</button>
    </div>
  );
}
