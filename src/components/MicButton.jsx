// MicButton.jsx – Large circular mic button with states
import React from 'react';

const STATUS_LABELS = {
  idle: '🎤 बोलें',
  speaking: '🔊 बोल रही हूँ...',
  listening: '👂 सुन रही हूँ...',
  thinking: '🤔 सोच रही हूँ...',
};

export default function MicButton({ status, onClick, disabled }) {
  const isActive = status === 'listening';
  return (
    <button
      className={`mic-button ${isActive ? 'mic-active' : ''} ${status !== 'idle' ? 'mic-busy' : ''}`}
      onClick={onClick}
      disabled={disabled || (status !== 'idle')}
      aria-label="माइक"
    >
      <span className="mic-icon">{status === 'idle' ? '🎤' : status === 'speaking' ? '🔊' : status === 'listening' ? '👂' : '🤔'}</span>
      <span className="mic-label">{STATUS_LABELS[status] || 'बोलें'}</span>
    </button>
  );
}
