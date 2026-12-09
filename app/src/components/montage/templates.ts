/**
 * Montage template layouts.
 *
 * A template is a fixed arrangement of cameras on a grid: one "big" camera
 * plus a number of small cameras around it. Each template is described by
 * explicit cell coordinates in grid units, so the layout is easy to read
 * and to change: `cols` and `rows` give the grid size, and `cells` lists
 * every camera with its position and size.
 *
 * Coordinates are in grid units, not pixels: `TemplateGrid` turns them into
 * CSS Grid `span`s over `1fr` tracks, so every cell scales proportionally
 * when the container is resized. The cell shape follows the container's
 * aspect ratio (square container -> square cells, wide container -> wider
 * than tall), the same as any other template.
 */

import type { Layout } from 'react-grid-layout';

/** Where the big camera sits in the grid. */
export type TemplatePosition =
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'
  | 'center';

/** One camera in a template: id, position and size in grid units. */
export interface TemplateCell {
  /** Stable id: 'big', 'right-0', 'bottom-1', ... */
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A template's parameters. */
export interface TemplateConfig {
  /** Grid size in small-cell units. */
  cols: number;
  rows: number;
  /** Where the big camera sits (informational; cells carry the geometry). */
  position: TemplatePosition;
  /** Every camera in the grid, big one included. */
  cells: TemplateCell[];
}

/** Template registry. */
export const TEMPLATES: Record<string, TemplateConfig> = {
  // One big camera on the left (3x3), a ring of 3 on the right and 4 on
  // the bottom. Grid 4x4; the bottom-right cell is filled by the bottom
  // row's last camera, so the right ring stops one row short.
  'tl-1-3-4': {
    cols: 4,
    rows: 4,
    position: 'top-left',
    cells: [
      { i: 'big', x: 0, y: 0, w: 3, h: 3 },
      { i: 'right-0', x: 3, y: 0, w: 1, h: 1 },
      { i: 'right-1', x: 3, y: 1, w: 1, h: 1 },
      { i: 'right-2', x: 3, y: 2, w: 1, h: 1 },
      { i: 'bottom-0', x: 0, y: 3, w: 1, h: 1 },
      { i: 'bottom-1', x: 1, y: 3, w: 1, h: 1 },
      { i: 'bottom-2', x: 2, y: 3, w: 1, h: 1 },
      { i: 'bottom-3', x: 3, y: 3, w: 1, h: 1 },
    ],
  },
  // Big camera top-left (3x3). Right column: two cameras, each 1x2 (both
  // the same size). Bottom row: three 1x1 cameras. The bottom-right cell
  // belongs to the lower right camera, so the bottom row stops one column
  // short of the right edge. Grid 4x4.
  t2: {
    cols: 4,
    rows: 4,
    position: 'top-left',
    cells: [
      { i: 'big', x: 0, y: 0, w: 3, h: 3 },
      { i: 'right-0', x: 3, y: 0, w: 1, h: 2 },
      { i: 'right-1', x: 3, y: 2, w: 1, h: 2 },
      { i: 'bottom-0', x: 0, y: 3, w: 1, h: 1 },
      { i: 'bottom-1', x: 1, y: 3, w: 1, h: 1 },
      { i: 'bottom-2', x: 2, y: 3, w: 1, h: 1 },
    ],
  },
  // Big camera top-left (2x2). Right column: three small cameras; the
  // bottom one is shared with the bottom row, which stops one column
  // short of the right edge. Grid 3x3.
  t3: {
    cols: 3,
    rows: 3,
    position: 'top-left',
    cells: [
      { i: 'big', x: 0, y: 0, w: 2, h: 2 },
      { i: 'right-0', x: 2, y: 0, w: 1, h: 1 },
      { i: 'right-1', x: 2, y: 1, w: 1, h: 1 },
      { i: 'right-2', x: 2, y: 2, w: 1, h: 1 },
      { i: 'bottom-0', x: 0, y: 2, w: 1, h: 1 },
      { i: 'bottom-1', x: 1, y: 2, w: 1, h: 1 },
    ],
  },
};
/**
 * Build a react-grid-layout Layout[] for a template.
 *
 * The coordinates are already in grid units in the config, so this is just
 * a copy: the grid size is `config.cols` x `config.rows` and every cell is
 * placed as written. Keeping it explicit makes each template a small,
 * readable table and removes the arithmetic that only worked for a ring
 * around the big camera.
 */
export function buildTemplateLayout(
  config: TemplateConfig,
  _internalCols: number,
  _totalRows: number
): Layout[] {
  return config.cells.map((cell) => ({
    i: cell.i,
    x: cell.x,
    y: cell.y,
    w: cell.w,
    h: cell.h,
  }));
}
