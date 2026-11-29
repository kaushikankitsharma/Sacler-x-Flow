// matchMedicine.js – Match a word to a known medicine key

import { normalize } from './normalize.js';
import { MEDICINE_SYNONYMS } from './lexicon.js';

function levenshtein(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
  return dp[m][n];
}

export function matchMedicine(word) {
  const norm = normalize(word);
  // Exact synonym match
  for (const [key, syns] of Object.entries(MEDICINE_SYNONYMS)) {
    for (const syn of syns) {
      if (normalize(syn) === norm) return { key, exact: true };
    }
  }
  // Fuzzy: Levenshtein ≤ 2, only for words of 4+ chars
  if (norm.length >= 4) {
    let best = null, bestDist = 3;
    for (const [key, syns] of Object.entries(MEDICINE_SYNONYMS)) {
      for (const syn of syns) {
        const ns = normalize(syn);
        if (ns.length < 4) continue;
        const d = levenshtein(norm, ns);
        if (d < bestDist) { bestDist = d; best = key; }
      }
    }
    if (best) return { key: best, exact: false };
  }
  return null;
}
