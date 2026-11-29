// store.js – localStorage persistence with key dbh:v1

import { now } from './engine/clock.js';

const STORAGE_KEY = 'dbh:v1';

export function createSeedData(timestamp) {
  const t = timestamp || Date.now();
  // Seed medicines are daily medicines the patient already takes, so they
  // start at midnight today — today's doses exist from the first open.
  // (Medicines added later use Date.now() as createdAt, so no dose is
  // created for a time before the medicine was added.)
  const dayStart = new Date(t);
  dayStart.setHours(0, 0, 0, 0);
  const start = dayStart.getTime();
  return {
    patientName: 'अम्मा',
    patientPhone: '',
    demoOffsetMs: 0,
    medicines: [
      { id: 'm1', key: 'bp', nameHi: 'BP', color: 'लाल', qty: 1, time: '08:00', food: 'after', critical: true, createdAt: start },
      { id: 'm2', key: 'thyroid', nameHi: 'थायराइड', color: 'सफ़ेद', qty: 1, time: '06:00', food: 'empty', critical: false, createdAt: start },
      { id: 'm3', key: 'sugar', nameHi: 'शुगर', color: 'पीली', qty: 1, time: '20:00', food: 'before', critical: true, createdAt: start },
    ],
    doses: [],
    alerts: [],
    voiceLog: [],
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    // corrupted data
  }
  const seed = createSeedData(now());
  saveState(seed);
  return seed;
}

export function saveState(state) {
  // Trim voiceLog to last 50
  if (state.voiceLog && state.voiceLog.length > 50) {
    state.voiceLog = state.voiceLog.slice(-50);
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function resetState() {
  const seed = createSeedData(now());
  saveState(seed);
  return seed;
}
