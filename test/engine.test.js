// engine.test.js – Tests from section 17 for the reminder engine
import { describe, it, expect } from 'vitest';
import { tick, dueReminders, markReminded, applyReply, onTimePercent, makeDoseId } from '../src/engine/engine.js';

const MINUTE = 60 * 1000;

function makeState(meds, overrides = {}) {
  return {
    patientName: 'अम्मा',
    patientPhone: '',
    demoOffsetMs: 0,
    medicines: meds,
    doses: [],
    alerts: [],
    voiceLog: [],
    ...overrides,
  };
}

function todayAt(h, m) {
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.getTime();
}

function dateStr(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

describe('engine', () => {
  const med = {
    id: 'm1', key: 'bp', nameHi: 'BP', color: 'लाल',
    qty: 1, time: '08:00', food: 'after', critical: true,
    createdAt: todayAt(0, 0),
  };

  it('creates a dose at due time', () => {
    const state = makeState([med]);
    const now = todayAt(8, 0);
    const result = tick(state, now);
    expect(result.doses.length).toBe(1);
    expect(result.doses[0].status).toBe('DUE');
    expect(result.doses[0].dueAt).toBe(todayAt(8, 0));
  });

  it('does not create a dose for a time before createdAt', () => {
    const lateMed = { ...med, createdAt: todayAt(9, 0) };
    const state = makeState([lateMed]);
    const now = todayAt(8, 30);
    const result = tick(state, now);
    // The 08:00 dose should not be created since createdAt is 09:00
    const doseForToday = result.doses.filter(d => d.dueAt === todayAt(8, 0));
    expect(doseForToday.length).toBe(0);
  });

  it('reminders at 0, 10, 20 minutes', () => {
    const state = makeState([med]);
    const dueAt = todayAt(8, 0);
    let s = tick(state, dueAt);

    // At due time, dose should have nextRemindAt = dueAt
    const dose = s.doses[0];
    expect(dose.nextRemindAt).toBe(dueAt);

    // At due time, dueReminders should return the dose
    let reminders = dueReminders(s, dueAt);
    expect(reminders.length).toBe(1);

    // After marking reminded at t=0, next remind at t+10
    s = markReminded(s, dose.id, dueAt);
    expect(s.doses[0].nextRemindAt).toBe(dueAt + 10 * MINUTE);

    // At t+10
    reminders = dueReminders(s, dueAt + 10 * MINUTE);
    expect(reminders.length).toBe(1);

    // After marking reminded at t+10, next remind at t+20
    s = markReminded(s, dose.id, dueAt + 10 * MINUTE);
    expect(s.doses[0].nextRemindAt).toBe(dueAt + 20 * MINUTE);

    // After marking reminded at t+20, no more reminders
    s = markReminded(s, dose.id, dueAt + 20 * MINUTE);
    expect(s.doses[0].nextRemindAt).toBeNull();
  });

  it('creates one alert at 30 minutes, ticking again adds none', () => {
    const state = makeState([med]);
    const dueAt = todayAt(8, 0);
    let s = tick(state, dueAt + 30 * MINUTE);
    expect(s.doses[0].status).toBe('MISSED');
    expect(s.alerts.length).toBe(1);
    expect(s.alerts[0].type).toBe('MISSED');

    // Tick again
    s = tick(s, dueAt + 31 * MINUTE);
    expect(s.alerts.length).toBe(1); // still just 1
  });

  it('TAKEN before 30 gives no alert', () => {
    const state = makeState([med]);
    const dueAt = todayAt(8, 0);
    let s = tick(state, dueAt);
    s = applyReply(s, s.doses[0].id, 'TAKEN', dueAt + 5 * MINUTE);
    expect(s.doses[0].status).toBe('TAKEN');
    s = tick(s, dueAt + 30 * MINUTE);
    expect(s.alerts.length).toBe(0);
  });

  it('"बाद में" at minute 20 still alerts at 30', () => {
    const state = makeState([med]);
    const dueAt = todayAt(8, 0);
    let s = tick(state, dueAt);
    // Snooze at minute 20
    s = applyReply(s, s.doses[0].id, 'LATER', dueAt + 20 * MINUTE);
    expect(s.doses[0].snoozed).toBe(true);
    expect(s.doses[0].nextRemindAt).toBe(dueAt + 35 * MINUTE); // 20 + 15
    // Tick at minute 30 → still becomes MISSED
    s = tick(s, dueAt + 30 * MINUTE);
    expect(s.doses[0].status).toBe('MISSED');
    expect(s.alerts.length).toBe(1);
    // But snoozed, so nextRemindAt is kept (snooze reminder still fires)
    expect(s.doses[0].nextRemindAt).toBe(dueAt + 35 * MINUTE);
  });

  it('late take → TAKEN_LATE', () => {
    const state = makeState([med]);
    const dueAt = todayAt(8, 0);
    let s = tick(state, dueAt + 30 * MINUTE);
    expect(s.doses[0].status).toBe('MISSED');
    s = applyReply(s, s.doses[0].id, 'TAKEN', dueAt + 35 * MINUTE);
    expect(s.doses[0].status).toBe('TAKEN_LATE');
  });

  it('a 23:50 dose still alerts after midnight', () => {
    const nightMed = { ...med, time: '23:50', createdAt: todayAt(0, 0) };
    const state = makeState([nightMed]);
    const dueAt = todayAt(23, 50);
    // Tick at 23:50 to create dose
    let s = tick(state, dueAt);
    expect(s.doses.length).toBe(1);
    // Tick after midnight (30+ minutes later)
    const afterMidnight = dueAt + 30 * MINUTE;
    s = tick(s, afterMidnight);
    expect(s.doses[0].status).toBe('MISSED');
    expect(s.alerts.length).toBe(1);
  });

  it('on-time % is correct', () => {
    const state = makeState([med], {
      doses: [
        { id: 'd1', medicineId: 'm1', dueAt: 0, status: 'TAKEN', nextRemindAt: null, snoozed: false, respondedAt: 0, source: 'voice' },
        { id: 'd2', medicineId: 'm1', dueAt: 0, status: 'TAKEN', nextRemindAt: null, snoozed: false, respondedAt: 0, source: 'voice' },
        { id: 'd3', medicineId: 'm1', dueAt: 0, status: 'MISSED', nextRemindAt: null, snoozed: false, respondedAt: null, source: null },
        { id: 'd4', medicineId: 'm1', dueAt: 0, status: 'TAKEN_LATE', nextRemindAt: null, snoozed: false, respondedAt: 0, source: 'voice' },
      ],
    });
    // TAKEN=2, TAKEN_LATE=1, MISSED=1, total=4, on-time = 2/4 = 50%
    expect(onTimePercent(state)).toBe(50);
  });

  it('on-time % returns null when no completed doses', () => {
    const state = makeState([med]);
    expect(onTimePercent(state)).toBeNull();
  });

  it('does not repeat reminder across 2-second ticks once markReminded is called', () => {
    const state = makeState([med]);
    const dueAt = todayAt(8, 0);
    let s = tick(state, dueAt);
    expect(dueReminders(s, dueAt)).toHaveLength(1);

    // Calling markReminded as soon as reminder starts prevents 2s ticks from re-triggering
    s = markReminded(s, s.doses[0].id, dueAt);
    for (let sec = 2; sec <= 120; sec += 2) {
      const t = dueAt + sec * 1000;
      s = tick(s, t);
      expect(dueReminders(s, t)).toHaveLength(0);
    }
  });

  it('creates only today dose - no stale yesterday dose or alert on first open', () => {
    const state = makeState([med]);
    const now = todayAt(9, 0);
    const s = tick(state, now);
    // Only today's 08:00 dose exists
    expect(s.doses.length).toBe(1);
    expect(s.doses[0].dueAt).toBe(todayAt(8, 0));
    // Yesterday's date must not appear in any dose id
    const yesterday = new Date(todayAt(0, 0) - 24 * 60 * 60 * 1000);
    const yStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
    expect(s.doses.some((d) => d.id.includes(yStr))).toBe(false);
    // Only one alert (for today's dose), not a second stale one
    expect(s.alerts.length).toBe(1);
  });
});
