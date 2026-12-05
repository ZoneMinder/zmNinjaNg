/**
 * Alarm marker placement on timeline bars (refs #622).
 */
import { describe, expect, it } from 'vitest';
import { alarmTicks } from '../alarm-ticks';

// 0..1000 ms across 100 px: 10 ms per pixel.
const view = { startMs: 0, endMs: 1000, width: 100 };

describe('alarmTicks', () => {
  it('places a tick at the pixel of each alarm', () => {
    const ticks = alarmTicks([{ ms: 250, score: 100 }, { ms: 700, score: 100 }], view);
    expect(ticks.map((t) => t.x)).toEqual([25, 70]);
  });

  it('merges alarms on one pixel and keeps the highest score', () => {
    const ticks = alarmTicks([{ ms: 251, score: 10 }, { ms: 253, score: 90 }, { ms: 254, score: 40 }], view);
    expect(ticks).toHaveLength(1);
    expect(ticks[0].strength).toBe(0.9);
  });

  it('scales strength with score and caps it at a score of 100', () => {
    const [low] = alarmTicks([{ ms: 100, score: 5 }], view);
    const [high] = alarmTicks([{ ms: 100, score: 100 }], view);
    const [over] = alarmTicks([{ ms: 100, score: 255 }], view);
    expect(low.strength).toBe(0.05);
    expect(high.strength).toBe(1);
    expect(over.strength).toBe(1);
  });

  it('drops alarms outside the visible range', () => {
    expect(alarmTicks([{ ms: -50, score: 50 }, { ms: 1200, score: 50 }], view)).toEqual([]);
  });
});
