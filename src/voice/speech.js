// speech.js – Browser speech synthesis and recognition wrappers

let activeUtterance = null;

function isHindiVoice(v) {
  return /^hi([-_]|$)/i.test(v.lang || '') || /hindi|हिन्दी|lekha|swara/i.test(v.name || '');
}

export function hasHindiVoice({ strict = false } = {}) {
  if (typeof window === 'undefined' || !window.speechSynthesis) return false;
  const voices = speechSynthesis.getVoices();
  if (voices.length === 0) return !strict; // wait for voiceschanged unless strict check
  return voices.some(isHindiVoice);
}

export function onVoicesChanged(callback) {
  if (typeof window === 'undefined' || !window.speechSynthesis) return () => {};
  const handler = () => callback(hasHindiVoice({ strict: true }));
  speechSynthesis.addEventListener?.('voiceschanged', handler);
  return () => speechSynthesis.removeEventListener?.('voiceschanged', handler);
}

export function unlockAudio() {
  if (typeof window === 'undefined') return;
  try {
    if (window.speechSynthesis) {
      window.speechSynthesis.getVoices();
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      const ctx = new AC();
      if (ctx.state === 'suspended') ctx.resume();
      setTimeout(() => ctx.close(), 200);
    }
  } catch (e) { /* ignore */ }
}

export function speak(text) {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !window.speechSynthesis || !text || !text.trim()) {
      return resolve();
    }

    const startSpeak = () => {
      // Strip '?' so fallback TTS voices never read it aloud as "question mark"
      const spokenText = text.replace(/\?/g, '').trim();
      const u = new SpeechSynthesisUtterance(spokenText);
      u.lang = 'hi-IN';
      u.rate = 0.8;
      u.volume = 1;

      const hindi = speechSynthesis.getVoices().filter(isHindiVoice);
      if (hindi.length) {
        u.voice = hindi.find(v => /lekha|swara|female|हिन्दी/i.test(v.name)) || hindi[0];
      }

      // Hold a module reference so Chrome/Safari does not garbage-collect the utterance
      activeUtterance = u;

      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        clearTimeout(guard);
        if (activeUtterance === u) activeUtterance = null;
        resolve();
      };

      const guard = setTimeout(() => {
        try { speechSynthesis.cancel(); } catch (e) { /* ignore */ }
        done();
      }, 4000 + text.length * 150);

      u.onend = done;
      u.onerror = done;

      if (speechSynthesis.paused) {
        speechSynthesis.resume();
      }
      speechSynthesis.speak(u);
    };

    // Chrome bug: calling cancel() synchronously right before speak() can swallow the new utterance
    if (speechSynthesis.speaking || speechSynthesis.pending) {
      speechSynthesis.cancel();
      setTimeout(startSpeak, 60);
    } else {
      startSpeak();
    }
  });
}

export function listen({ timeoutMs = 8000 } = {}) {
  const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
  if (!SR) return Promise.reject(new Error('unsupported'));
  // Ensure the mic never listens while the app is still speaking
  if (typeof window !== 'undefined' && window.speechSynthesis?.speaking) {
    try { window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  }
  return new Promise((resolve, reject) => {
    const r = new SR();
    r.lang = 'hi-IN'; r.interimResults = false; r.maxAlternatives = 3;
    let heard = null, err = null;
    const timer = setTimeout(() => r.stop(), timeoutMs);
    r.onresult = (e) => { heard = Array.from(e.results[0]).map(a => a.transcript); };
    r.onerror = (e) => { err = e.error; };
    r.onend = () => {
      clearTimeout(timer);
      heard ? resolve(heard) : reject(new Error(err || 'no-speech'));
    };
    r.start();
  });
}
