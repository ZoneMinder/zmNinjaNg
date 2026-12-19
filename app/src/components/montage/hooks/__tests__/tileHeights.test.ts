import { describe, expect, it } from 'vitest';
import { isLayoutSize } from '../tileHeights';

describe('isLayoutSize', () => {
  it.each([
    [{ width: 800, headerPx: 32 }, true],
    [{ width: 1, headerPx: 0 }, true],
    [{ width: 0, headerPx: 32 }, false],
    [{ width: -10, headerPx: 32 }, false],
    [{ width: 800, headerPx: -1 }, false],
    [{ width: Number.NaN, headerPx: 32 }, false],
    [{ width: Number.POSITIVE_INFINITY, headerPx: 32 }, false],
    [{ width: '800', headerPx: 32 }, false],
    [{ width: 800 }, false],
    [{ headerPx: 32 }, false],
    [null, false],
    [undefined, false],
    ['800x32', false],
  ])('[A67] %j is a layout size: %s', (value, expected) => {
    expect(isLayoutSize(value)).toBe(expected);
  });
});
