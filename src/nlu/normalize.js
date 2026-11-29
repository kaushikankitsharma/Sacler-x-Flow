// normalize.js – Hindi text normalization
// IMPORTANT: Do not use \b in regex – it does not work with Devanagari

export function normalize(s) {
  return String(s).normalize('NFD')
    .replace(/़/g, '')          // remove nukta
    .replace(/ँ/g, 'ं')         // chandrabindu → anusvara
    .normalize('NFC').toLowerCase()
    .replace(/[०-९]/g, d => String(d.charCodeAt(0) - 0x0966))
    .replace(/[।,!?;"'-]|\.(?!\d)/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

// whole-word / whole-phrase match helper
export const has = (text, phrases) =>
  phrases.some(p => ` ${text} `.includes(` ${normalize(p)} `));
