// parseSchedule.js – Parse a spoken Hindi medicine schedule into structured data

import { normalize } from './normalize.js';
import {
  MEDICINE_SYNONYMS, PERIOD_WORDS, NUMBER_WORDS, HALF_HOUR_WORDS,
  FOOD_PHRASES, COLOUR_WORDS, UNIT_WORDS,
} from './lexicon.js';
import { matchMedicine } from './matchMedicine.js';

// Build normalized lookup maps so normalized text words match correctly
const NORM_HALF = {};
for (const [k, v] of Object.entries(HALF_HOUR_WORDS)) {
  NORM_HALF[normalize(k)] = v;
}

const NORM_NUMBERS = {};
for (const [k, v] of Object.entries(NUMBER_WORDS)) {
  NORM_NUMBERS[normalize(k)] = v;
}

const NORM_COLOURS = {};
for (const [k, v] of Object.entries(COLOUR_WORDS)) {
  NORM_COLOURS[normalize(k)] = v;
}

const NORM_PERIODS = {};
for (const [k, v] of Object.entries(PERIOD_WORDS)) {
  NORM_PERIODS[normalize(k)] = v;
}

function toPeriod(word) {
  return NORM_PERIODS[word] || null;
}

function wordToNum(w) {
  if (NORM_NUMBERS[w] !== undefined) return NORM_NUMBERS[w];
  const n = Number(w);
  return isNaN(n) ? null : n;
}

function resolveHour(hour, period) {
  if (!period) return null; // ampm ambiguous
  if (period === 'morning') {
    return (hour >= 4 && hour <= 11) ? hour : null;
  }
  if (period === 'afternoon') {
    if (hour === 12) return 12;
    if (hour >= 1 && hour <= 3) return hour + 12;
    return null;
  }
  if (period === 'evening') {
    return (hour >= 4 && hour <= 8) ? hour + 12 : null;
  }
  if (period === 'night') {
    if (hour >= 7 && hour <= 11) return hour + 12;
    if (hour === 12) return 0;
    if (hour >= 1 && hour <= 3) return hour;
    return null;
  }
  return null;
}

function pad(n) { return String(n).padStart(2, '0'); }

export function parseSchedule(input) {
  const text = normalize(input);
  const words = text.split(' ');

  // Find all time expressions (positions of "बजे" / "baje")
  const timePositions = [];
  for (let i = 0; i < words.length; i++) {
    if (words[i] === 'बजे' || words[i] === 'baje') {
      timePositions.push(i);
    }
  }

  if (timePositions.length === 0) return [];

  // Build segments: each segment centered on a बजे occurrence
  const segments = [];
  for (let t = 0; t < timePositions.length; t++) {
    const bajeIdx = timePositions[t];
    // Find the period word and hour before बजे
    // Scan backwards from bajeIdx to find the period and hour
    let period = null;
    let hourNum = null;
    let halfMod = null;
    let segStart = bajeIdx;

    for (let j = bajeIdx - 1; j >= 0 && j >= bajeIdx - 5; j--) {
      const w = words[j];
      if (toPeriod(w)) {
        period = toPeriod(w);
        segStart = j;
        break;
      }
      if (w === 'के' || w === 'ke') {
        segStart = j;
        continue;
      }
      const n = wordToNum(w);
      if (n !== null && hourNum === null) {
        hourNum = n;
        segStart = j;
      }
      if (NORM_HALF[w]) {
        halfMod = NORM_HALF[w];
        segStart = j;
      }
    }

    // Determine segment end: start of next segment, or end of text
    const nextStart = t + 1 < timePositions.length ? (() => {
      // Find the start of the next time expression (period word, or hour/halfMod)
      let ns = timePositions[t + 1];
      let sawHour = false;
      for (let j = timePositions[t + 1] - 1; j > bajeIdx; j--) {
        const w = words[j];
        if (toPeriod(w)) { ns = j; break; }
        if (w === 'के' || w === 'ke') { ns = j; continue; }
        if (NORM_HALF[w]) { ns = j; continue; }
        const n = wordToNum(w);
        if (n !== null && !sawHour) { ns = j; sawHour = true; continue; }
        break;
      }
      return ns;
    })() : words.length;

    const segWords = words.slice(bajeIdx + 1, nextStart);

    // Resolve hour and minutes
    let minutes = 0;
    const problems = [];

    // Handle special half-hour words
    if (halfMod === 'dedh') { hourNum = 1; minutes = 30; }
    else if (halfMod === 'dhai') { hourNum = 2; minutes = 30; }
    else if (halfMod === 'saadhe' && hourNum !== null) { minutes = 30; }
    else if (halfMod === 'sava' && hourNum !== null) { minutes = 15; }
    else if (halfMod === 'paune' && hourNum !== null) { hourNum -= 1; minutes = 45; }

    if (hourNum === null) continue; // skip if no hour found

    const resolved = resolveHour(hourNum, period);
    if (resolved === null) {
      problems.push('ampm');
    }
    const finalHour = resolved !== null ? resolved : hourNum;
    const timeStr = `${pad(finalHour)}:${pad(minutes)}`;

    // Extract info from segment words (after बजे)
    // Remove time words to avoid confusion
    const contentWords = segWords.filter(w =>
      !toPeriod(w) && w !== 'बजे' && w !== 'baje' && w !== 'के' && w !== 'ke'
      && wordToNum(w) === null && !NORM_HALF[w]
    );
    const segText = segWords.join(' ');

    // Find medicine
    let key = null, nameHi = null;
    for (const w of segWords) {
      if (w === 'की' || w === 'ki' || w === 'का' || w === 'ka') continue;
      const m = matchMedicine(w);
      if (m) {
        key = m.key;
        // Find a friendly Hindi name
        const syns = MEDICINE_SYNONYMS[key];
        nameHi = syns ? syns[0] : w;
        break;
      }
    }
    if (!key) {
      // Try multi-word matches
      for (const [k, syns] of Object.entries(MEDICINE_SYNONYMS)) {
        for (const syn of syns) {
          const ns = normalize(syn);
          if (ns.includes(' ') && segText.includes(ns)) {
            key = k;
            nameHi = syns[0];
          }
        }
      }
    }
    if (!key) problems.push('name');

    // Find quantity: number before a unit word
    let qty = null;
    for (let j = 0; j < segWords.length; j++) {
      const w = segWords[j];
      if (w === 'आधी' || w === 'aadhi') { qty = 0.5; break; }
      const n = wordToNum(w);
      if (n !== null && n <= 10) {
        // Check if next word is a unit
        const next = segWords[j + 1] || '';
        if (UNIT_WORDS.some(u => normalize(u) === next || next === normalize(u))) {
          qty = n;
          break;
        }
        // Also count if no next word but this is a small number
        if (qty === null) qty = n;
      }
    }
    if (qty === null) problems.push('qty');

    // Find food timing
    let food = 'unspecified';
    for (const [timing, phrases] of Object.entries(FOOD_PHRASES)) {
      for (const phrase of phrases) {
        if (segText.includes(normalize(phrase))) {
          food = timing;
        }
      }
    }
    // Also check in full segment including pre-baje words
    const fullSegText = words.slice(segStart, nextStart).join(' ');
    for (const [timing, phrases] of Object.entries(FOOD_PHRASES)) {
      for (const phrase of phrases) {
        if (fullSegText.includes(normalize(phrase))) {
          food = timing;
        }
      }
    }

    // Find colour
    let color = null;
    for (const w of segWords) {
      if (NORM_COLOURS[w]) { color = NORM_COLOURS[w]; break; }
    }

    segments.push({
      key: key || 'other',
      nameHi: nameHi || '',
      qty: qty || undefined,
      time: timeStr,
      food,
      color: color || undefined,
      problems,
    });
  }

  return segments;
}
