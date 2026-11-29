// useVoiceSession.js – React hook for speak → listen → handle, one at a time

import { useState, useRef, useCallback } from 'react';
import { speak, listen } from './speech.js';
import { playChime } from './chime.js';
import { bestIntent } from '../nlu/intent.js';
import lines from './lines.js';

export function useVoiceSession() {
  const [status, setStatus] = useState('idle'); // idle | speaking | listening | thinking
  const [lastSpoken, setLastSpoken] = useState('');
  const [lastHeard, setLastHeard] = useState('');
  const busyRef = useRef(false);
  const failCountRef = useRef(0);

  const handleFailure = useCallback(async (errCode, onIntent) => {
    if (errCode === 'not-allowed' || errCode === 'unsupported') {
      setStatus('idle');
      busyRef.current = false;
      onIntent('USE_BUTTONS', '', errCode);
      return true; // stop loop
    }
    if (errCode === 'network') {
      setStatus('speaking');
      setLastSpoken(lines.noInternet);
      await speak(lines.noInternet);
      setStatus('idle');
      busyRef.current = false;
      onIntent('USE_BUTTONS', '', errCode);
      return true; // stop loop
    }

    // no-speech or other transient recognition error
    failCountRef.current += 1;
    if (failCountRef.current >= 2) {
      setStatus('idle');
      busyRef.current = false;
      onIntent('USE_BUTTONS', '', errCode);
      return true; // stop loop
    }

    // 1st failed try: speak retry
    setStatus('speaking');
    setLastSpoken(lines.retry);
    await speak(lines.retry);
    await new Promise(r => setTimeout(r, 300));
    return false; // continue loop
  }, []);

  const runSession = useCallback(async (textToSpeak, onIntent) => {
    if (busyRef.current) return;
    busyRef.current = true;
    failCountRef.current = 0;
    setStatus('speaking');
    setLastSpoken(textToSpeak);

    try {
      // Chime -> speak -> wait 300ms -> listen
      playChime();
      await new Promise(r => setTimeout(r, 300));

      await speak(textToSpeak);
      await new Promise(r => setTimeout(r, 300));

      while (failCountRef.current < 2) {
        setStatus('listening');
        try {
          const alternatives = await listen();
          setLastHeard(alternatives[0]);
          setStatus('thinking');
          const intent = bestIntent(alternatives);
          // Release busy BEFORE invoking callback so follow-up sessions can start
          busyRef.current = false;
          setStatus('idle');
          onIntent(intent, alternatives[0]);
          return;
        } catch (err) {
          const stop = await handleFailure(err?.message || 'no-speech', onIntent);
          if (stop) return;
        }
      }
    } catch (e) {
      busyRef.current = false;
      setStatus('idle');
      onIntent('USE_BUTTONS', '');
    } finally {
      busyRef.current = false;
    }
  }, [handleFailure]);

  // Inject a real no-speech failure for DemoBar's "शोर (noise)" button
  const injectNoSpeech = useCallback(async (onIntent) => {
    if (busyRef.current) return;
    busyRef.current = true;
    try {
      const stop = await handleFailure('no-speech', onIntent);
      if (!stop) {
        // 1st failure: spoken retry finished, return to idle waiting for next try
        busyRef.current = false;
        setStatus('idle');
      }
    } finally {
      busyRef.current = false;
    }
  }, [handleFailure]);

  const speakOnly = useCallback(async (text) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setStatus('speaking');
    setLastSpoken(text);
    try {
      await speak(text);
    } finally {
      busyRef.current = false;
      setStatus('idle');
    }
  }, []);

  const isBusy = useCallback(() => busyRef.current, []);

  const resetSession = useCallback(() => {
    busyRef.current = false;
    failCountRef.current = 0;
    setStatus('idle');
    setLastSpoken('');
    setLastHeard('');
  }, []);

  return {
    status,
    lastSpoken,
    lastHeard,
    runSession,
    speakOnly,
    injectNoSpeech,
    resetSession,
    isBusy,
    failCount: failCountRef,
  };
}
