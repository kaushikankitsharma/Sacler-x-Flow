// AlertCard.jsx – Alert display for missed doses and emergencies
import React from 'react';

export default function AlertCard({ alert, medicine, onTaken }) {
  return (
    <div className={`alert-card ${alert.type === 'EMERGENCY' ? 'alert-emergency' : 'alert-missed'}`}>
      <div className="alert-text">{alert.textHi}</div>
      <div className="alert-actions">
        {alert.type === 'MISSED' && (
          <button className="btn btn-green" onClick={() => onTaken(alert)}>
            ✓ ली गई
          </button>
        )}
        {alert.type === 'EMERGENCY' && (
          <>
            <a href="tel:112" className="btn btn-red">112 पर फ़ोन</a>
          </>
        )}
      </div>
    </div>
  );
}
