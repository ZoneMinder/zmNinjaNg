import { describe, expect, it, vi, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useFillHeight } from '../useFillHeight';

// A scroller at `top` whose box ends at `bottom`. When it grows with its
// content, `bottom` is past the window.
const scroller = (top: number, bottom: number) => {
  const el = document.createElement('div');
  el.getBoundingClientRect = () => ({ top, bottom }) as DOMRect;
  return el;
};

afterEach(() => vi.unstubAllGlobals());

describe('useFillHeight (refs #631)', () => {
  it('measures from the scroller top to its bottom when the scroller ends inside the window', () => {
    vi.stubGlobal('innerHeight', 900);
    const { result } = renderHook(() => useFillHeight(scroller(100, 800)));
    expect(result.current).toBe(700);
  });

  it('stops at the window bottom when the scroller grows with its content, so rows cannot feed back', () => {
    vi.stubGlobal('innerHeight', 900);
    const el = scroller(100, 2400);
    const { result } = renderHook(() => useFillHeight(el));
    expect(result.current).toBe(800);
    // Taller content makes the scroller taller still; the height holds.
    el.getBoundingClientRect = () => ({ top: 100, bottom: 5000 }) as DOMRect;
    act(() => { window.dispatchEvent(new Event('resize')); });
    expect(result.current).toBe(800);
  });

  it('follows a window resize', () => {
    vi.stubGlobal('innerHeight', 900);
    const { result } = renderHook(() => useFillHeight(scroller(100, 5000)));
    vi.stubGlobal('innerHeight', 600);
    act(() => { window.dispatchEvent(new Event('resize')); });
    expect(result.current).toBe(500);
  });

  it('is 0 with no scroller', () => {
    const { result } = renderHook(() => useFillHeight(null));
    expect(result.current).toBe(0);
  });
});
