/**
 * Row collapse for the Timeline (refs #622): when a monitor row goes (its eye
 * button, or the filter), it keeps its place and shrinks to nothing while the
 * rows below slide up; a row that comes back grows in. The canvas and the
 * label sidebar both lay rows out from these heights, so they move together.
 */

import { useEffect, useState } from 'react';
import { LAYOUT } from './timeline-layout';
import { TIMELINE } from '../../lib/zmninja-ng-constants';
import type { MonitorRow } from './timeline-renderer';

export interface AnimatedRow {
  row: MonitorRow;
  state: 'stay' | 'leaving' | 'entering';
}

/** Merge old and new rows, leaving rows kept just after the row they followed. */
export function diffRows(prev: MonitorRow[], next: MonitorRow[]): AnimatedRow[] {
  const prevIds = new Set(prev.map((r) => r.id));
  const nextIds = new Set(next.map((r) => r.id));
  const out: AnimatedRow[] = next.map((row) => ({ row, state: prevIds.has(row.id) ? 'stay' : 'entering' }));
  let anchor: string | null = null;
  for (const row of prev) {
    if (nextIds.has(row.id)) {
      anchor = row.id;
      continue;
    }
    const at = anchor === null ? 0 : out.findIndex((r) => r.row.id === anchor) + 1;
    out.splice(at, 0, { row, state: 'leaving' });
    anchor = row.id;
  }
  return out;
}

/** Row heights in CSS px at animation progress `p` (0..1). */
export function animatedRowHeights(rows: AnimatedRow[], p: number): number[] {
  const h = LAYOUT.rowHeight;
  return rows.map((r) => (r.state === 'leaving' ? h * (1 - p) : r.state === 'entering' ? h * p : h));
}

/**
 * The rows to draw and their heights. Animates for TIMELINE.rowCollapseMs
 * whenever the set of row ids changes; skipped under prefers-reduced-motion.
 */
export function useRowCollapse(monitors: MonitorRow[]): { rows: MonitorRow[]; heights: number[] | undefined } {
  const idsKey = monitors.map((m) => m.id).join('\u0000');
  const [seen, setSeen] = useState({ key: idsKey, rows: monitors, seq: 0 });
  const [anim, setAnim] = useState<{ rows: AnimatedRow[]; seq: number; p: number } | null>(null);

  // A changed set of ids is spotted during render (React's pattern for state
  // that follows a prop), so the leaving row is already in place on the
  // render that drops it. Row objects are rebuilt on every page render, a
  // refetch mid-animation included; those keep the same ids and change nothing.
  if (seen.key !== idsKey) {
    const seq = seen.seq + 1;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    setSeen({ key: idsKey, rows: monitors, seq });
    setAnim(reduced ? null : { rows: diffRows(seen.rows, monitors), seq, p: 0 });
  }

  const seq = anim?.seq;
  useEffect(() => {
    if (seq === undefined) return;
    let frame = 0;
    let start: number | undefined;
    const tick = (now: number) => {
      start ??= now;
      const p = Math.min(1, (now - start) / TIMELINE.rowCollapseMs);
      setAnim((a) => (a?.seq !== seq ? a : p < 1 ? { ...a, p } : null));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [seq]);

  if (!anim) return { rows: monitors, heights: undefined };
  return { rows: anim.rows.map((r) => r.row), heights: animatedRowHeights(anim.rows, anim.p) };
}
