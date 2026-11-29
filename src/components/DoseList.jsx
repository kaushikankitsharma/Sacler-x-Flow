// DoseList.jsx – Shows today's doses with status
import React from 'react';

const STATUS_LABELS = {
  DUE: '⏳ बाकी',
  TAKEN: '✓ ली गई',
  MISSED: '✗ नहीं ली',
  TAKEN_LATE: '✓ बाद में ली',
};

export default function DoseList({ doses, medicines }) {
  if (!doses || doses.length === 0) {
    return <div className="dose-list-empty">आज की कोई खुराक नहीं</div>;
  }

  return (
    <div className="dose-list">
      <h3>आज की दवाइयाँ</h3>
      {doses.map(dose => {
        const med = medicines.find(m => m.id === dose.medicineId);
        const dueDate = new Date(dose.dueAt);
        const timeText = `${dueDate.getHours()}:${String(dueDate.getMinutes()).padStart(2, '0')}`;
        return (
          <div key={dose.id} className={`dose-item dose-${dose.status.toLowerCase()}`}>
            {med && med.color && <span className="color-dot" style={{ background: getColor(med.color) }}>●</span>}
            <span className="dose-name">{med ? med.nameHi : '?'}</span>
            <span className="dose-time">{timeText}</span>
            <span className="dose-status">{STATUS_LABELS[dose.status] || dose.status}</span>
          </div>
        );
      })}
    </div>
  );
}

function getColor(colorHi) {
  const map = { 'लाल': '#e53e3e', 'सफ़ेद': '#a0aec0', 'पीली': '#d69e2e', 'नीली': '#3182ce', 'हरी': '#38a169', 'गुलाबी': '#ed64a6' };
  return map[colorHi] || '#718096';
}
