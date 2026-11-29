// DemoBar.jsx – Small collapsible demo controls at the bottom
import React, { useState } from 'react';

export default function DemoBar({ onFastForward, onNextDose, onNoise, onReset, demoTime }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="demo-bar">
      <button
        type="button"
        className="demo-toggle"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
      >
        <span className="demo-label">Demo</span>
        {demoTime && <span className="demo-clock">🕐 {demoTime}</span>}
        <span className="demo-chevron">{open ? '▾' : '▴'}</span>
      </button>
      {open && (
        <div className="demo-actions">
          <button type="button" className="btn-demo" onClick={onFastForward}>+10 मिनट</button>
          <button type="button" className="btn-demo" onClick={onNextDose}>अगली खुराक</button>
          <button type="button" className="btn-demo" onClick={onNoise}>शोर (noise)</button>
          <button type="button" className="btn-demo btn-reset" onClick={onReset}>Reset</button>
        </div>
      )}
    </div>
  );
}
