// answer.js – Answer medicine questions from the patient
import { normalize, has } from './normalize.js';
import { MEDICINE_INFO } from './medicineInfo.js';
import { DOSE_CHANGE_PHRASES, COLOUR_WORDS, MEDICINE_SYNONYMS } from './lexicon.js';
import { matchMedicine } from './matchMedicine.js';
import lines from '../voice/lines.js';

export function answerQuestion(text, medicines, dueMed = null) {
  const norm = normalize(text);

  // If dose change question → askDoctor
  if (has(norm, DOSE_CHANGE_PHRASES)) {
    return { line: lines.askDoctor, safe: true };
  }

  // Try to find which medicine they're asking about: colour -> name -> dueMed
  const matches = [];

  // By colour
  for (const [word, colour] of Object.entries(COLOUR_WORDS)) {
    if (has(norm, [word])) {
      const found = medicines.filter(m => m.color && normalize(m.color) === normalize(colour));
      found.forEach(f => { if (!matches.find(x => x.id === f.id)) matches.push(f); });
    }
  }

  // By name
  if (matches.length === 0) {
    const words = norm.split(' ');
    for (const w of words) {
      const m = matchMedicine(w);
      if (m) {
        const found = medicines.filter(med => med.key === m.key);
        found.forEach(f => { if (!matches.find(x => x.id === f.id)) matches.push(f); });
      }
    }
  }

  // Fallback to the dose due now
  if (matches.length === 0 && dueMed) {
    matches.push(dueMed);
  }

  if (matches.length === 0) {
    const list = medicines.map(m => m.nameHi).join(', ');
    return {
      line: list ? lines.whichOne.replace('{list}', list) : lines.unknown,
      safe: true,
    };
  }
  if (matches.length > 1) {
    const list = matches.map(m => m.nameHi).join(', ');
    return { line: lines.whichOne.replace('{list}', list), safe: true };
  }

  const med = matches[0];
  const info = MEDICINE_INFO[med.key];
  if (!info) {
    return { line: lines.unknown, safe: true };
  }

  let foodLine = '';
  if (med.food === 'before') foodLine = 'खाने से पहले लीजिए।';
  else if (med.food === 'after') foodLine = 'खाने के बाद लीजिए।';
  else if (med.food === 'empty') foodLine = 'खाली पेट लीजिए।';
  else foodLine = 'खाने से पहले या बाद, यह डॉक्टर के पर्चे के अनुसार लीजिए।';

  return {
    line: `${info.purposeHi} ${foodLine} ${info.cautionHi}`,
    safe: true,
  };
}
