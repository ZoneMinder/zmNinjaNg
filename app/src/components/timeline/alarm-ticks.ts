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
  alpha: number;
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
  const { alarmTickMinAlpha: min, alarmTickMaxAlpha: max, alarmScoreCap: cap } = TIMELINE;
  return [...best].map(([x, score]) => ({ x, alpha: min + (max - min) * (Math.min(score, cap) / cap) }));
}
