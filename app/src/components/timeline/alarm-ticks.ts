/**
 * Where to draw an event's alarm markers (refs #622).
 *
 * Alarms that land on the same pixel merge into one tick that keeps the
 * highest score, so a burst of motion reads as one dark mark rather than a
 * pile of overlapping translucent ones.
 */

import { TIMELINE } from '../../lib/zmninja-ng-constants';
import { timeToX, type AlarmMark } from './timeline-layout';

export interface AlarmTick {
  /** CSS pixels from the canvas's left edge. */
  x: number;
  /** 0..1: the highest score on this pixel over TIMELINE.alarmScoreCap. */
  strength: number;
}

export function alarmTicks(
  alarms: AlarmMark[],
  view: { startMs: number; endMs: number; width: number },
): AlarmTick[] {
  const best = new Map<number, number>();
  for (const a of alarms) {
    if (a.ms < view.startMs || a.ms > view.endMs) continue;
    const x = Math.round(timeToX(a.ms, view.startMs, view.endMs, view.width));
    best.set(x, Math.max(best.get(x) ?? 0, a.score));
  }
  const cap = TIMELINE.alarmScoreCap;
  return [...best].map(([x, score]) => ({ x, strength: Math.min(score, cap) / cap }));
}
