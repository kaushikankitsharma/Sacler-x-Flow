// MicButton.jsx – Large circular mic button with states (inline SVG icon, no emoji)
import React from 'react';

const STATUS_LABELS = {
  idle: 'बोलें',
  speaking: 'बोल रही हूँ...',
  listening: 'सुन रही हूँ...',
  thinking: 'सोच रही हूँ...',
};

function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" width="52" height="52" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" y1="19" x2="12" y2="23" />
      <line x1="8" y1="23" x2="16" y2="23" />
    </svg>
  );
}

function SpeakerIcon() {
  return (
    <svg viewBox="0 0 24 24" width="52" height="52" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
    </svg>
  );
}

export default function MicButton({ status, onClick, disabled }) {
  const isActive = status === 'listening';
  return (
    <button
      className={`mic-button ${isActive ? 'mic-active' : ''} ${status !== 'idle' ? 'mic-busy' : ''}`}
      onClick={onClick}
      disabled={disabled || (status !== 'idle')}
      aria-label="माइक"
    >
      <span className="mic-icon">{status === 'speaking' ? <SpeakerIcon /> : <MicIcon />}</span>
      <span className="mic-label">{STATUS_LABELS[status] || 'बोलें'}</span>
    </button>
  );
}
