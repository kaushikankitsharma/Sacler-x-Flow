// intent.test.js – Tests from section 17 for intent classification
import { describe, it, expect } from 'vitest';
import { classifyIntent, bestIntent } from '../src/nlu/intent.js';

describe('classifyIntent', () => {
  // TAKEN
  it('classifies "ले ली" as TAKEN', () => {
    expect(classifyIntent('ले ली')).toBe('TAKEN');
  });

  it('classifies "खा लियो" as TAKEN', () => {
    expect(classifyIntent('खा लियो')).toBe('TAKEN');
  });

  it('classifies "हो गया" as TAKEN', () => {
    expect(classifyIntent('हो गया')).toBe('TAKEN');
  });

  // NO
  it('classifies "नहीं ली" as NO', () => {
    expect(classifyIntent('नहीं ली')).toBe('NO');
  });

  it('classifies "अभी नहीं" as NO', () => {
    expect(classifyIntent('अभी नहीं')).toBe('NO');
  });

  // LATER
  it('classifies "अभी नहीं, बाद में" as LATER', () => {
    // LATER is checked before NO, so "बाद में" wins
    expect(classifyIntent('अभी नहीं, बाद में')).toBe('LATER');
  });

  it('classifies "ले लूंगा" as LATER', () => {
    expect(classifyIntent('ले लूंगा')).toBe('LATER');
  });

  // Not TAKEN
  it('does not classify "पत्ता खाली है" as TAKEN', () => {
    expect(classifyIntent('पत्ता खाली है')).not.toBe('TAKEN');
  });

  // QUESTION
  it('classifies "ये लाल वाली गोली किस लिए है" as QUESTION', () => {
    expect(classifyIntent('ये लाल वाली गोली किस लिए है')).toBe('QUESTION');
  });

  it('classifies "खाने में क्या नहीं लेना" as QUESTION', () => {
    expect(classifyIntent('खाने में क्या नहीं लेना')).toBe('QUESTION');
  });

  // EMERGENCY
  it('classifies "मुझे चक्कर आ रहे हैं" as EMERGENCY', () => {
    expect(classifyIntent('मुझे चक्कर आ रहे हैं')).toBe('EMERGENCY');
  });

  // UNRELATED
  it('classifies "आज टीवी पर मैच आ रहा है" as UNRELATED', () => {
    expect(classifyIntent('आज टीवी पर मैच आ रहा है')).toBe('UNRELATED');
  });

  // Roman khali disambiguation and bestIntent safety
  it('does not classify "patta khali hai" as TAKEN', () => {
    expect(classifyIntent('patta khali hai')).not.toBe('TAKEN');
  });

  it('chooses NO over TAKEN when alternatives disagree', () => {
    expect(bestIntent(['ले ली', 'नहीं ली'])).toBe('NO');
  });

  it('chooses EMERGENCY if any alternative is EMERGENCY', () => {
    expect(bestIntent(['ले ली', 'चक्कर आ रहे हैं'])).toBe('EMERGENCY');
  });
});
