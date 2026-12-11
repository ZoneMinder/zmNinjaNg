/**
 * Row collapse for hidden monitors (refs #622): a row that leaves keeps its
 * place and shrinks while the rows below slide up; a row that arrives grows.
 */
import { describe, expect, it, vi } from 'vitest';
import { diffRows, animatedRowHeights } from '../row-collapse';
import { LAYOUT } from '../timeline-layout';
import type { MonitorRow } from '../timeline-renderer';

const row = (id: string): MonitorRow => ({ id, filterId: id, name: id });
const H = LAYOUT.rowHeight;

describe('diffRows', () => {
  it('keeps a leaving row at its old place between the rows that stay', () => {
    const anim = diffRows([row('a'), row('b'), row('c')], [row('a'), row('c')]);
    expect(anim.map((r) => `${r.row.id}:${r.state}`)).toEqual(['a:stay', 'b:leaving', 'c:stay']);
  });

  it('marks a new row as entering', () => {
    const anim = diffRows([row('a')], [row('a'), row('b')]);
    expect(anim.map((r) => `${r.row.id}:${r.state}`)).toEqual(['a:stay', 'b:entering']);
  });

  it('keeps a leaving first row first', () => {
    const anim = diffRows([row('a'), row('b')], [row('b')]);
    expect(anim.map((r) => r.row.id)).toEqual(['a', 'b']);
  });
});

describe('animatedRowHeights', () => {
  const anim = diffRows([row('a'), row('b')], [row('a'), row('c')]);

  it('shrinks leaving rows and grows entering ones with progress', () => {
    expect(animatedRowHeights(anim, 0)).toEqual([H, H, 0]);
    expect(animatedRowHeights(anim, 0.5)).toEqual([H, H / 2, H / 2]);
    expect(animatedRowHeights(anim, 1)).toEqual([H, 0, H]);
  });
});

describe('useRowCollapse', () => {
  it('finishes the collapse even when the page re-renders with new row objects mid-animation', async () => {
    const { renderHook, act } = await import('@testing-library/react');
    const { useRowCollapse } = await import('../row-collapse');
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
    const { result, rerender } = renderHook(({ monitors }) => useRowCollapse(monitors), {
      initialProps: { monitors: [row('a'), row('b')] },
    });

    rerender({ monitors: [row('a')] });
    expect(result.current.rows.map((r) => r.id)).toEqual(['a', 'b']);
    act(() => vi.advanceTimersByTime(50));
    // A refetch rebuilds the same rows as new objects.
    rerender({ monitors: [row('a')] });
    act(() => vi.advanceTimersByTime(400));

    expect(result.current.rows.map((r) => r.id)).toEqual(['a']);
    expect(result.current.heights).toBeUndefined();
    vi.useRealTimers();
  });
});
