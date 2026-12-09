import { describe, expect, it } from 'vitest';
import { countOptimalFaults, ReplacementEngine, REPLACEMENT_PRESETS } from '../core/replacement/replacementEngine';

describe('Optimal replacement benchmark', () => {
  it('matches the textbook trace and provides a lower bound for FIFO and LRU', () => {
    const { referenceString, defaultFrameCount } = REPLACEMENT_PRESETS[0];
    const { fifo, lru } = new ReplacementEngine(referenceString, defaultFrameCount).runFullSimulation();

    expect(fifo.faults).toBe(15);
    expect(lru.faults).toBe(12);
    expect(countOptimalFaults(referenceString, defaultFrameCount)).toBe(9);
  });

  it('prefers never-used pages and handles cold and repeated references', () => {
    expect(countOptimalFaults([1, 2, 3, 1, 3], 2)).toBe(3);
    expect(countOptimalFaults([1, 1, 2, 1], 1)).toBe(3);
    expect(countOptimalFaults([], 1)).toBe(0);
  });

  it('rejects fractional, non-finite, and out-of-range frame counts', () => {
    for (const frames of [0, 11, 1.5, NaN, Infinity]) {
      expect(() => countOptimalFaults([1], frames)).toThrow(RangeError);
      expect(() => new ReplacementEngine([1], frames)).toThrow(RangeError);
    }
  });
});
