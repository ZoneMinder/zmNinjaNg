/** loadImage reports what an <img> did with a URL (refs #629). */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadImage } from '../image-load';

// jsdom never fetches images; this stand-in fires the outcome each test names.
let outcome: 'load' | 'error' | 'never' = 'load';
class FakeImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  set src(value: string) {
    if (!value) return;
    queueMicrotask(() => (outcome === 'load' ? this.onload?.() : outcome === 'error' ? this.onerror?.() : undefined));
  }
}

describe('loadImage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('says loaded when the image loads', async () => {
    outcome = 'load';
    vi.stubGlobal('Image', FakeImage);
    expect(await loadImage('https://zm/x.jpg', 1000)).toBe('loaded');
  });

  it('says error when the image fails', async () => {
    outcome = 'error';
    vi.stubGlobal('Image', FakeImage);
    expect(await loadImage('https://zm/x.jpg', 1000)).toBe('error');
  });

  it('says timeout when the image never settles', async () => {
    outcome = 'never';
    vi.stubGlobal('Image', FakeImage);
    vi.useFakeTimers();
    const result = loadImage('https://zm/x.jpg', 1000);
    await vi.advanceTimersByTimeAsync(1000);
    expect(await result).toBe('timeout');
  });
});
