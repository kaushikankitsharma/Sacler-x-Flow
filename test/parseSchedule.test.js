// parseSchedule.test.js – Tests from section 17 for the schedule parser
import { describe, it, expect } from 'vitest';
import { parseSchedule } from '../src/nlu/parseSchedule.js';

describe('parseSchedule', () => {
  it('parses two medicines: bp 08:00 and thyroid 21:00', () => {
    const result = parseSchedule('सुबह 8 बजे बीपी की एक गोली रात के 9 बजे थायराइड की एक गोली');
    expect(result).toHaveLength(2);
    expect(result[0].key).toBe('bp');
    expect(result[0].time).toBe('08:00');
    expect(result[0].qty).toBe(1);
    expect(result[1].key).toBe('thyroid');
    expect(result[1].time).toBe('21:00');
    expect(result[1].qty).toBe(1);
  });

  it('parses romanised input: subah 8 baje BP ki ek goli', () => {
    const result = parseSchedule('subah 8 baje BP ki ek goli');
    expect(result).toHaveLength(1);
    expect(result[0].key).toBe('bp');
    expect(result[0].time).toBe('08:00');
    expect(result[0].qty).toBe(1);
  });

  it('parses half-hour, half tablet, before food', () => {
    const result = parseSchedule('शाम साढ़े 6 बजे शुगर की आधी गोली खाने से पहले');
    expect(result).toHaveLength(1);
    expect(result[0].key).toBe('sugar');
    expect(result[0].time).toBe('18:30');
    expect(result[0].qty).toBe(0.5);
    expect(result[0].food).toBe('before');
  });

  it('reports ampm and qty problems for ambiguous input', () => {
    const result = parseSchedule('8 बजे बीपी की गोली');
    expect(result).toHaveLength(1);
    expect(result[0].problems).toContain('ampm');
    expect(result[0].problems).toContain('qty');
  });

  it('reports ampm when hour is outside period range', () => {
    const result = parseSchedule('सुबह 2 बजे बीपी की एक गोली');
    expect(result).toHaveLength(1);
    expect(result[0].problems).toContain('ampm');
  });
});
