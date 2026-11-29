// BigText.jsx – Large Devanagari text display
import React from 'react';

export default function BigText({ label, text, className }) {
  if (!text) return null;
  return (
    <div className={`big-text-box ${className || ''}`}>
      {label && <div className="big-text-label">{label}</div>}
      <div className="big-text">{text}</div>
    </div>
  );
}
