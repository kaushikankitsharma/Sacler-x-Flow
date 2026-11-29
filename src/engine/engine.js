// engine.js – Pure functions: tick, dueReminders, markReminded, applyReply, onTimePercent

const MINUTE = 60 * 1000;
const REMIND_OFFSETS = [0, 10, 20]; // minutes after dueAt
const MISS_THRESHOLD = 30; // minutes

function dateStr(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function timeToMs(timeStr, dateTimestamp) {
  const [h, m] = timeStr.split(':').map(Number);
  const d = new Date(dateTimestamp);
  d.setHours(h, m, 0, 0);
  return d.getTime();
}

function startOfDay(ts) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function makeDoseId(medicineId, dateString, time) {
  return `${medicineId}_${dateString}_${time}`;
}

export function tick(state, currentTime) {
  let newState = JSON.parse(JSON.stringify(state));
  const todayStart = startOfDay(currentTime);
  const yesterdayStart = todayStart - 24 * 60 * MINUTE;

  // 1. Create doses for yesterday and today
  for (const med of newState.medicines) {
    for (const dayStart of [yesterdayStart, todayStart]) {
      const dueAt = timeToMs(med.time, dayStart);
      const ds = dateStr(dayStart);
      const doseId = makeDoseId(med.id, ds, med.time);

      if (dueAt < med.createdAt) continue;
      if (dueAt > currentTime) continue;
      if (newState.doses.find(d => d.id === doseId)) continue;

      newState.doses.push({
        id: doseId,
        medicineId: med.id,
        dueAt,
        status: 'DUE',
        nextRemindAt: dueAt,
        snoozed: false,
        respondedAt: null,
        source: null,
      });
    }
  }

  // 2. Mark overdue doses as MISSED (30 min past due)
  for (const dose of newState.doses) {
    if (dose.status === 'DUE' && currentTime >= dose.dueAt + MISS_THRESHOLD * MINUTE) {
      dose.status = 'MISSED';
      const alertId = `${dose.id}:MISSED`;
      if (!newState.alerts.find(a => a.id === alertId)) {
        const med = newState.medicines.find(m => m.id === dose.medicineId);
        const dueDate = new Date(dose.dueAt);
        const timeText = `${dueDate.getHours()}:${String(dueDate.getMinutes()).padStart(2, '0')}`;
        newState.alerts.push({
          id: alertId,
          type: 'MISSED',
          doseId: dose.id,
          textHi: `${newState.patientName}: ${timeText} बजे की ${med ? med.nameHi : ''} की दवाई नहीं ली गई (पुष्टि नहीं हुई)।`,
          createdAt: currentTime,
          seen: false,
        });
      }
      if (!dose.snoozed) {
        dose.nextRemindAt = null;
      }
    }
  }

  return newState;
}

export function dueReminders(state, currentTime) {
  return state.doses
    .filter(d =>
      d.nextRemindAt !== null &&
      d.nextRemindAt <= currentTime &&
      (d.status === 'DUE' || d.status === 'MISSED')
    )
    .sort((a, b) => a.dueAt - b.dueAt);
}

export function markReminded(state, doseId, currentTime) {
  let newState = JSON.parse(JSON.stringify(state));
  const dose = newState.doses.find(d => d.id === doseId);
  if (!dose) return newState;

  dose.snoozed = false;

  // Next remind at: first of (dueAt+10, dueAt+20) that is > currentTime, else null
  const candidates = [dose.dueAt + 10 * MINUTE, dose.dueAt + 20 * MINUTE];
  const next = candidates.find(t => t > currentTime);
  dose.nextRemindAt = next || null;

  return newState;
}

export function applyReply(state, doseId, intent, currentTime) {
  let newState = JSON.parse(JSON.stringify(state));
  const dose = newState.doses.find(d => d.id === doseId);
  if (!dose) return newState;

  if (intent === 'TAKEN' || intent === 'YES') {
    if (dose.status === 'DUE') {
      dose.status = 'TAKEN';
    } else if (dose.status === 'MISSED') {
      dose.status = 'TAKEN_LATE';
    }
    dose.nextRemindAt = null;
    dose.respondedAt = currentTime;
    dose.source = 'voice';
  } else if (intent === 'NO') {
    dose.nextRemindAt = currentTime + 10 * MINUTE;
    dose.snoozed = true;
  } else if (intent === 'LATER') {
    dose.nextRemindAt = currentTime + 15 * MINUTE;
    dose.snoozed = true;
  } else if (intent === 'FAMILY_TAKEN') {
    if (dose.status === 'DUE') dose.status = 'TAKEN';
    else if (dose.status === 'MISSED') dose.status = 'TAKEN_LATE';
    dose.nextRemindAt = null;
    dose.respondedAt = currentTime;
    dose.source = 'family';
  } else if (intent === 'BUTTON_TAKEN') {
    if (dose.status === 'DUE') dose.status = 'TAKEN';
    else if (dose.status === 'MISSED') dose.status = 'TAKEN_LATE';
    dose.nextRemindAt = null;
    dose.respondedAt = currentTime;
    dose.source = 'button';
  }

  return newState;
}

export function onTimePercent(state) {
  const taken = state.doses.filter(d => d.status === 'TAKEN').length;
  const takenLate = state.doses.filter(d => d.status === 'TAKEN_LATE').length;
  const missed = state.doses.filter(d => d.status === 'MISSED').length;
  const total = taken + takenLate + missed;
  if (total === 0) return null;
  return Math.round((taken / total) * 100);
}
