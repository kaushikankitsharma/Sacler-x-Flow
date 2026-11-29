// speech.test.js – Verify speak() calls speechSynthesis without cancelling itself and hasHindiVoice()
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { speak, hasHindiVoice } from '../src/voice/speech.js';

describe('speech', () => {
  const origWindow = globalThis.window;
  const origSpeechSynth = globalThis.speechSynthesis;
  const origUtterance = globalThis.SpeechSynthesisUtterance;

  beforeEach(() => {
    globalThis.SpeechSynthesisUtterance = class {
      constructor(text) {
        this.text = text;
        this.lang = '';
        this.rate = 1;
        this.volume = 1;
        this.voice = null;
        this.onend = null;
        this.onerror = null;
      }
    };
  });

  afterEach(() => {
    globalThis.window = origWindow;
    globalThis.speechSynthesis = origSpeechSynth;
    globalThis.SpeechSynthesisUtterance = origUtterance;
  });

  it('calls speechSynthesis.speak with hi-IN and does not cancel when idle', async () => {
    const cancel = vi.fn();
    const speakMock = vi.fn((u) => {
      setTimeout(() => u.onend && u.onend(), 5);
    });
    const synth = {
      speaking: false,
      pending: false,
      paused: false,
      getVoices: () => [{ lang: 'hi-IN', name: 'Lekha' }],
      cancel,
      speak: speakMock,
      resume: vi.fn(),
    };
    globalThis.speechSynthesis = synth;
    globalThis.window = { speechSynthesis: synth };

    await speak('क्या आपने गोली ले ली?');
    expect(cancel).not.toHaveBeenCalled();
    expect(speakMock).toHaveBeenCalledTimes(1);
    expect(speakMock.mock.calls[0][0].lang).toBe('hi-IN');
    expect(speakMock.mock.calls[0][0].rate).toBe(0.8);
    expect(speakMock.mock.calls[0][0].text).not.toContain('?');
  });

  it('hasHindiVoice returns false when no Hindi voice exists', () => {
    const synth = {
      getVoices: () => [{ lang: 'en-US', name: 'Samantha' }],
    };
    globalThis.speechSynthesis = synth;
    globalThis.window = { speechSynthesis: synth };
    expect(hasHindiVoice({ strict: true })).toBe(false);
  });

  it('hasHindiVoice returns true when Hindi voice exists', () => {
    const synth = {
      getVoices: () => [{ lang: 'hi-IN', name: 'Lekha' }],
    };
    globalThis.speechSynthesis = synth;
    globalThis.window = { speechSynthesis: synth };
    expect(hasHindiVoice({ strict: true })).toBe(true);
  });
});
