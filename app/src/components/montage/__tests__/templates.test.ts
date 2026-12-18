import { describe, expect, it } from 'vitest';
import { TEMPLATES } from '../templates';

describe('TEMPLATES', () => {
  // Each grid square belongs to exactly one cell: no overlap, nothing out of
  // bounds, no gap. The icon draws the same cells, so a wrong number here
  // shows tiles that do not match the picker.
  it.each(Object.entries(TEMPLATES))('[A67] %s tiles its grid exactly once', (_key, config) => {
    const owner: (string | null)[][] = Array.from({ length: config.rows }, () => Array(config.cols).fill(null));
    for (const cell of config.cells) {
      expect(cell.w).toBeGreaterThan(0);
      expect(cell.h).toBeGreaterThan(0);
      expect(cell.x).toBeGreaterThanOrEqual(0);
      expect(cell.y).toBeGreaterThanOrEqual(0);
      expect(cell.x + cell.w, `${cell.i} past the right edge`).toBeLessThanOrEqual(config.cols);
      expect(cell.y + cell.h, `${cell.i} past the bottom edge`).toBeLessThanOrEqual(config.rows);
      for (let y = cell.y; y < cell.y + cell.h; y++) {
        for (let x = cell.x; x < cell.x + cell.w; x++) {
          expect(owner[y][x], `${cell.i} overlaps at ${x},${y}`).toBeNull();
          owner[y][x] = cell.i;
        }
      }
    }
    expect(owner.flat().filter((id) => id === null)).toHaveLength(0);
    expect(new Set(config.cells.map((c) => c.i)).size).toBe(config.cells.length);
  });
});
