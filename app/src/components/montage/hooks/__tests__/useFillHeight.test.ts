import { describe, expect, it, vi, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useFillHeight } from '../useFillHeight';

// A scroller at `top` whose box ends at `bottom`. Outside fullscreen it is
// only as tall as its content, so `bottom` says nothing about the space.
const scroller = (top: number, bottom: number, parent?: HTMLElement) => {
  const el = document.createElement('div');
  el.getBoundingClientRect = () => ({ top, bottom }) as DOMRect;
  (parent ?? document.body).appendChild(el);
  return el;
};

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

describe('useFillHeight (refs #631)', () => {
  it('measures to the window bottom when the scroller is empty, as after a reload', () => {
    vi.stubGlobal('innerHeight', 900);
    const { result } = renderHook(() => useFillHeight(scroller(100, 100)));
    expect(result.current).toBe(800);
  });

  it('keeps the height when taller content makes the scroller taller', () => {
    vi.stubGlobal('innerHeight', 900);
    const el = scroller(100, 2400);
    const { result } = renderHook(() => useFillHeight(el));
    el.getBoundingClientRect = () => ({ top: 100, bottom: 5000 }) as DOMRect;
    act(() => { window.dispatchEvent(new Event('resize')); });
    expect(result.current).toBe(800);
  });

  it("leaves out the app main's bottom padding (the safe area)", () => {
    vi.stubGlobal('innerHeight', 900);
    const main = document.createElement('main');
    main.style.paddingBottom = '34px';
    document.body.appendChild(main);
    const { result } = renderHook(() => useFillHeight(scroller(100, 100, main)));
    expect(result.current).toBe(766);
  });

  it('follows a window resize', () => {
    vi.stubGlobal('innerHeight', 900);
    const { result } = renderHook(() => useFillHeight(scroller(100, 5000)));
    vi.stubGlobal('innerHeight', 600);
    act(() => { window.dispatchEvent(new Event('resize')); });
    expect(result.current).toBe(500);
  });

  it('follows a banner that appears above the scroller and moves it down', () => {
    vi.stubGlobal('innerHeight', 900);
    const observed: Array<{ target: Element; callback: () => void }> = [];
    vi.stubGlobal('ResizeObserver', class {
      callback: () => void;
      constructor(callback: () => void) { this.callback = callback; }
      observe(target: Element) { observed.push({ target, callback: this.callback }); }
      disconnect() {}
    });
    const page = document.createElement('div');
    document.body.appendChild(page);
    const el = scroller(100, 100, page);
    const { result } = renderHook(() => useFillHeight(el));
    // The banner grows the page, not the scroller.
    el.getBoundingClientRect = () => ({ top: 160, bottom: 160 }) as DOMRect;
    act(() => { observed.filter((o) => o.target === page).forEach((o) => o.callback()); });
    expect(result.current).toBe(740);
  });

  it('is 0 with no scroller', () => {
    const { result } = renderHook(() => useFillHeight(null));
    expect(result.current).toBe(0);
  });
});
