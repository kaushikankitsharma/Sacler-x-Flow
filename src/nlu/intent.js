// intent.js – Classify a Hindi utterance into an intent
// Check order: EMERGENCY → QUESTION → LATER → NO → TAKEN → YES → UNRELATED/UNCLEAR

import { normalize, has } from './normalize.js';
import {
  EMERGENCY_PHRASES, QUESTION_PHRASES, LATER_PHRASES,
  NO_PHRASES, TAKEN_PHRASES, YES_PHRASES,
  KHALI_NOT_TAKEN, MEDICINE_SYNONYMS,
} from './lexicon.js';

const MEDICINE_WORDS = ['दवा', 'दवाई', 'गोली'];

export function classifyIntent(raw) {
  const text = normalize(raw);
  const words = text.split(' ');

  // 1. EMERGENCY
  if (has(text, EMERGENCY_PHRASES)) return 'EMERGENCY';

  // 2. QUESTION
  if (has(text, QUESTION_PHRASES)) return 'QUESTION';

  // 3. LATER
  if (has(text, LATER_PHRASES)) return 'LATER';

  // 4. NO
  if (has(text, NO_PHRASES)) return 'NO';

  // 5. TAKEN – including khali disambiguation
  if (has(text, TAKEN_PHRASES)) return 'TAKEN';
  // "खाली" / "khali" special case
  if (has(text, ['खाली', 'khali'])) {
    if (words.length <= 3 && !KHALI_NOT_TAKEN.some(w => has(text, [w]))) {
      return 'TAKEN';
    }
  }

  // 6. YES
  if (has(text, YES_PHRASES)) return 'YES';

  // 7. Fallback: UNCLEAR vs UNRELATED
  const hasMedWord = MEDICINE_WORDS.some(w => has(text, [w]));
  const hasMedName = Object.values(MEDICINE_SYNONYMS).flat().some(syn => has(text, [syn]));
  if (hasMedWord || hasMedName) return 'UNCLEAR';
  if (words.length >= 3) return 'UNRELATED';
  return 'UNCLEAR';
}

// For voice: pick the best intent from multiple recognition alternatives
export function bestIntent(alternatives) {
  const intents = alternatives.map(a => classifyIntent(a));
  // If any is EMERGENCY, use that
  if (intents.includes('EMERGENCY')) return 'EMERGENCY';
  // Find the first that is not UNCLEAR or UNRELATED
  const useful = intents.find(i => i !== 'UNCLEAR' && i !== 'UNRELATED');
  if (!useful) return intents[0] || 'UNCLEAR';
  // If alternatives disagree between TAKEN and NO/LATER, choose NO or LATER
  const hasNo = intents.includes('NO');
  const hasLater = intents.includes('LATER');
  const hasTaken = intents.includes('TAKEN');
  if (hasTaken && hasNo) return 'NO';
  if (hasTaken && hasLater) return 'LATER';
  return useful;
}
