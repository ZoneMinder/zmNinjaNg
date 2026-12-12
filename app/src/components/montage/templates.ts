/**
 * Montage template layouts.
 *
 * A template is a fixed arrangement of cameras on a grid: one "big" camera
 * plus a number of small cameras around it. Each template is described by
 * explicit cell coordinates in grid units, so the layout is easy to read
 * and to change: `cols` and `rows` give the grid size, and `cells` lists
 * every camera with its position and size.
 *
 * Coordinates are in grid units, not pixels. `applyTemplate` in
 * `useMontageGrid` turns a template into a starting free-form layout with
 * one display column per template column, and one template row the height
 * of a one-column tile of the montage's most common camera aspect, so the
 * cells keep the template's shape. `TemplateIcon` draws
 * the same cells as the picker's preview.
 */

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
  /** Every camera in the grid, big one included. */
  cells: TemplateCell[];
}

/**
 * A template's cells as grid items for `tileIds`, in cell order (big cell
 * first): one template column is `colUnits` grid columns and one template
 * row is `rowUnits` grid rows. Tile ids past the last cell are left out.
 */
export const templateItems = (
  config: TemplateConfig,
  tileIds: string[],
  colUnits: number,
  rowUnits: number
) =>
  tileIds.slice(0, config.cells.length).map((i, index) => {
    const cell = config.cells[index];
    return { i, x: cell.x * colUnits, y: cell.y * rowUnits, w: cell.w * colUnits, h: cell.h * rowUnits };
  });

/** Template registry. */
export const TEMPLATES: Record<string, TemplateConfig> = {
  // One big camera on the left (3x3), a ring of 3 on the right and 4 on
  // the bottom. Grid 4x4; the bottom-right cell is filled by the bottom
  // row's last camera, so the right ring stops one row short.
  t1: {
    cols: 4,
    rows: 4,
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
    cells: [
      { i: 'big', x: 0, y: 0, w: 2, h: 2 },
      { i: 'right-0', x: 2, y: 0, w: 1, h: 1 },
      { i: 'right-1', x: 2, y: 1, w: 1, h: 1 },
      { i: 'right-2', x: 2, y: 2, w: 1, h: 1 },
      { i: 'bottom-0', x: 0, y: 2, w: 1, h: 1 },
      { i: 'bottom-1', x: 1, y: 2, w: 1, h: 1 },
    ],
  },
  // Big camera top-left (3x3). Right block: two columns by four rows of
  // small cameras. Bottom row: three small cameras, one column short of
  // the right block. Grid 5x4.
  t4: {
    cols: 5,
    rows: 4,
    cells: [
      { i: 'big', x: 0, y: 0, w: 3, h: 3 },
      { i: 'right-0', x: 3, y: 0, w: 1, h: 1 },
      { i: 'right-1', x: 4, y: 0, w: 1, h: 1 },
      { i: 'right-2', x: 3, y: 1, w: 1, h: 1 },
      { i: 'right-3', x: 4, y: 1, w: 1, h: 1 },
      { i: 'right-4', x: 3, y: 2, w: 1, h: 1 },
      { i: 'right-5', x: 4, y: 2, w: 1, h: 1 },
      { i: 'right-6', x: 3, y: 3, w: 1, h: 1 },
      { i: 'right-7', x: 4, y: 3, w: 1, h: 1 },
      { i: 'bottom-0', x: 0, y: 3, w: 1, h: 1 },
      { i: 'bottom-1', x: 1, y: 3, w: 1, h: 1 },
      { i: 'bottom-2', x: 2, y: 3, w: 1, h: 1 },
    ],
  },
  // Big camera top-left (3x3). Right block: three columns by four rows of
  // small cameras. Bottom row: three small cameras, one column short of
  // the right block. Grid 6x4.
  t5: {
    cols: 6,
    rows: 4,
    cells: [
      { i: 'big', x: 0, y: 0, w: 3, h: 3 },
      { i: 'right-0', x: 3, y: 0, w: 1, h: 1 },
      { i: 'right-1', x: 4, y: 0, w: 1, h: 1 },
      { i: 'right-2', x: 5, y: 0, w: 1, h: 1 },
      { i: 'right-3', x: 3, y: 1, w: 1, h: 1 },
      { i: 'right-4', x: 4, y: 1, w: 1, h: 1 },
      { i: 'right-5', x: 5, y: 1, w: 1, h: 1 },
      { i: 'right-6', x: 3, y: 2, w: 1, h: 1 },
      { i: 'right-7', x: 4, y: 2, w: 1, h: 1 },
      { i: 'right-8', x: 5, y: 2, w: 1, h: 1 },
      { i: 'right-9', x: 3, y: 3, w: 1, h: 1 },
      { i: 'right-10', x: 4, y: 3, w: 1, h: 1 },
      { i: 'right-11', x: 5, y: 3, w: 1, h: 1 },
      { i: 'bottom-0', x: 0, y: 3, w: 1, h: 1 },
      { i: 'bottom-1', x: 1, y: 3, w: 1, h: 1 },
      { i: 'bottom-2', x: 2, y: 3, w: 1, h: 1 },
    ],
  },
  // Big camera top-left (6x3). Right column: four small cameras. Bottom
  // row: six small cameras, one column short of the right column. Grid 7x4.
  t6: {
    cols: 7,
    rows: 4,
    cells: [
      { i: 'big', x: 0, y: 0, w: 6, h: 3 },
      { i: 'right-0', x: 6, y: 0, w: 1, h: 1 },
      { i: 'right-1', x: 6, y: 1, w: 1, h: 1 },
      { i: 'right-2', x: 6, y: 2, w: 1, h: 1 },
      { i: 'right-3', x: 6, y: 3, w: 1, h: 1 },
      { i: 'bottom-0', x: 0, y: 3, w: 1, h: 1 },
      { i: 'bottom-1', x: 1, y: 3, w: 1, h: 1 },
      { i: 'bottom-2', x: 2, y: 3, w: 1, h: 1 },
      { i: 'bottom-3', x: 3, y: 3, w: 1, h: 1 },
      { i: 'bottom-4', x: 4, y: 3, w: 1, h: 1 },
      { i: 'bottom-5', x: 5, y: 3, w: 1, h: 1 },
    ],
  },
  // Big camera top-left (6x3). Right block: two columns by four rows of
  // small cameras. Bottom row: six small cameras, two columns short of
  // the right block. Grid 8x4.
  t7: {
    cols: 8,
    rows: 4,
    cells: [
      { i: 'big', x: 0, y: 0, w: 6, h: 3 },
      { i: 'right-0', x: 6, y: 0, w: 1, h: 1 },
      { i: 'right-1', x: 7, y: 0, w: 1, h: 1 },
      { i: 'right-2', x: 6, y: 1, w: 1, h: 1 },
      { i: 'right-3', x: 7, y: 1, w: 1, h: 1 },
      { i: 'right-4', x: 6, y: 2, w: 1, h: 1 },
      { i: 'right-5', x: 7, y: 2, w: 1, h: 1 },
      { i: 'right-6', x: 6, y: 3, w: 1, h: 1 },
      { i: 'right-7', x: 7, y: 3, w: 1, h: 1 },
      { i: 'bottom-0', x: 0, y: 3, w: 1, h: 1 },
      { i: 'bottom-1', x: 1, y: 3, w: 1, h: 1 },
      { i: 'bottom-2', x: 2, y: 3, w: 1, h: 1 },
      { i: 'bottom-3', x: 3, y: 3, w: 1, h: 1 },
      { i: 'bottom-4', x: 4, y: 3, w: 1, h: 1 },
      { i: 'bottom-5', x: 5, y: 3, w: 1, h: 1 },
    ],
  },
  // Big camera top-left (6x3). Right block: three columns by four rows of
  // small cameras. Bottom row: six small cameras, three columns short of
  // the right block. Grid 9x4.
  t8: {
    cols: 9,
    rows: 4,
    cells: [
      { i: 'big', x: 0, y: 0, w: 6, h: 3 },
      { i: 'right-0', x: 6, y: 0, w: 1, h: 1 },
      { i: 'right-1', x: 7, y: 0, w: 1, h: 1 },
      { i: 'right-2', x: 8, y: 0, w: 1, h: 1 },
      { i: 'right-3', x: 6, y: 1, w: 1, h: 1 },
      { i: 'right-4', x: 7, y: 1, w: 1, h: 1 },
      { i: 'right-5', x: 8, y: 1, w: 1, h: 1 },
      { i: 'right-6', x: 6, y: 2, w: 1, h: 1 },
      { i: 'right-7', x: 7, y: 2, w: 1, h: 1 },
      { i: 'right-8', x: 8, y: 2, w: 1, h: 1 },
      { i: 'right-9', x: 6, y: 3, w: 1, h: 1 },
      { i: 'right-10', x: 7, y: 3, w: 1, h: 1 },
      { i: 'right-11', x: 8, y: 3, w: 1, h: 1 },
      { i: 'bottom-0', x: 0, y: 3, w: 1, h: 1 },
      { i: 'bottom-1', x: 1, y: 3, w: 1, h: 1 },
      { i: 'bottom-2', x: 2, y: 3, w: 1, h: 1 },
      { i: 'bottom-3', x: 3, y: 3, w: 1, h: 1 },
      { i: 'bottom-4', x: 4, y: 3, w: 1, h: 1 },
      { i: 'bottom-5', x: 5, y: 3, w: 1, h: 1 },
    ],
  },
  // Big camera top-left (6x2). Right block: two columns by four rows of
  // small cameras. Bottom block: two rows of six small cameras. Grid 8x4.
  t9: {
    cols: 8,
    rows: 4,
    cells: [
      { i: 'big', x: 0, y: 0, w: 6, h: 2 },
      { i: 'right-0', x: 6, y: 0, w: 1, h: 1 },
      { i: 'right-1', x: 7, y: 0, w: 1, h: 1 },
      { i: 'right-2', x: 6, y: 1, w: 1, h: 1 },
      { i: 'right-3', x: 7, y: 1, w: 1, h: 1 },
      { i: 'right-4', x: 6, y: 2, w: 1, h: 1 },
      { i: 'right-5', x: 7, y: 2, w: 1, h: 1 },
      { i: 'right-6', x: 6, y: 3, w: 1, h: 1 },
      { i: 'right-7', x: 7, y: 3, w: 1, h: 1 },
      { i: 'bottom-0', x: 0, y: 2, w: 1, h: 1 },
      { i: 'bottom-1', x: 1, y: 2, w: 1, h: 1 },
      { i: 'bottom-2', x: 2, y: 2, w: 1, h: 1 },
      { i: 'bottom-3', x: 3, y: 2, w: 1, h: 1 },
      { i: 'bottom-4', x: 4, y: 2, w: 1, h: 1 },
      { i: 'bottom-5', x: 5, y: 2, w: 1, h: 1 },
      { i: 'bottom-6', x: 0, y: 3, w: 1, h: 1 },
      { i: 'bottom-7', x: 1, y: 3, w: 1, h: 1 },
      { i: 'bottom-8', x: 2, y: 3, w: 1, h: 1 },
      { i: 'bottom-9', x: 3, y: 3, w: 1, h: 1 },
      { i: 'bottom-10', x: 4, y: 3, w: 1, h: 1 },
      { i: 'bottom-11', x: 5, y: 3, w: 1, h: 1 },
    ],
  },
  // Big camera top-left (6x2). Right block: three columns by four rows of
  // small cameras. Bottom block: two rows of six small cameras. Grid 9x4.
  t10: {
    cols: 9,
    rows: 4,
    cells: [
      { i: 'big', x: 0, y: 0, w: 6, h: 2 },
      { i: 'right-0', x: 6, y: 0, w: 1, h: 1 },
      { i: 'right-1', x: 7, y: 0, w: 1, h: 1 },
      { i: 'right-2', x: 8, y: 0, w: 1, h: 1 },
      { i: 'right-3', x: 6, y: 1, w: 1, h: 1 },
      { i: 'right-4', x: 7, y: 1, w: 1, h: 1 },
      { i: 'right-5', x: 8, y: 1, w: 1, h: 1 },
      { i: 'right-6', x: 6, y: 2, w: 1, h: 1 },
      { i: 'right-7', x: 7, y: 2, w: 1, h: 1 },
      { i: 'right-8', x: 8, y: 2, w: 1, h: 1 },
      { i: 'right-9', x: 6, y: 3, w: 1, h: 1 },
      { i: 'right-10', x: 7, y: 3, w: 1, h: 1 },
      { i: 'right-11', x: 8, y: 3, w: 1, h: 1 },
      { i: 'bottom-0', x: 0, y: 2, w: 1, h: 1 },
      { i: 'bottom-1', x: 1, y: 2, w: 1, h: 1 },
      { i: 'bottom-2', x: 2, y: 2, w: 1, h: 1 },
      { i: 'bottom-3', x: 3, y: 2, w: 1, h: 1 },
      { i: 'bottom-4', x: 4, y: 2, w: 1, h: 1 },
      { i: 'bottom-5', x: 5, y: 2, w: 1, h: 1 },
      { i: 'bottom-6', x: 0, y: 3, w: 1, h: 1 },
      { i: 'bottom-7', x: 1, y: 3, w: 1, h: 1 },
      { i: 'bottom-8', x: 2, y: 3, w: 1, h: 1 },
      { i: 'bottom-9', x: 3, y: 3, w: 1, h: 1 },
      { i: 'bottom-10', x: 4, y: 3, w: 1, h: 1 },
      { i: 'bottom-11', x: 5, y: 3, w: 1, h: 1 },
    ],
  },
  // Big camera in the centre (2x2). Ring around it: four small cameras
  // on top, four on the bottom, two on each side. Grid 4x4.
  t11: {
    cols: 4,
    rows: 4,
    cells: [
      { i: 'big', x: 1, y: 1, w: 2, h: 2 },
      { i: 'top-0', x: 0, y: 0, w: 1, h: 1 },
      { i: 'top-1', x: 1, y: 0, w: 1, h: 1 },
      { i: 'top-2', x: 2, y: 0, w: 1, h: 1 },
      { i: 'top-3', x: 3, y: 0, w: 1, h: 1 },
      { i: 'bottom-0', x: 0, y: 3, w: 1, h: 1 },
      { i: 'bottom-1', x: 1, y: 3, w: 1, h: 1 },
      { i: 'bottom-2', x: 2, y: 3, w: 1, h: 1 },
      { i: 'bottom-3', x: 3, y: 3, w: 1, h: 1 },
      { i: 'left-0', x: 0, y: 1, w: 1, h: 1 },
      { i: 'left-1', x: 0, y: 2, w: 1, h: 1 },
      { i: 'right-0', x: 3, y: 1, w: 1, h: 1 },
      { i: 'right-1', x: 3, y: 2, w: 1, h: 1 },
    ],
  },
  // Big camera in the centre (2x2). Four 1x2 corner cameras (each spans
  // two rows), two small cameras on top, two on the bottom. Grid 4x4.
  t12: {
    cols: 4,
    rows: 4,
    cells: [
      { i: 'big', x: 1, y: 1, w: 2, h: 2 },
      { i: 'corner-0', x: 0, y: 0, w: 1, h: 2 },
      { i: 'corner-1', x: 3, y: 0, w: 1, h: 2 },
      { i: 'corner-2', x: 0, y: 2, w: 1, h: 2 },
      { i: 'corner-3', x: 3, y: 2, w: 1, h: 2 },
      { i: 'top-0', x: 1, y: 0, w: 1, h: 1 },
      { i: 'top-1', x: 2, y: 0, w: 1, h: 1 },
      { i: 'bottom-0', x: 1, y: 3, w: 1, h: 1 },
      { i: 'bottom-1', x: 2, y: 3, w: 1, h: 1 },
    ],
  },
    // Big camera in the centre (4x2). Eight small cameras on top, eight on
  // the bottom, two columns by two rows on each side. Grid 8x4.
  t13: {
    cols: 8,
    rows: 4,
    cells: [
      { i: 'big', x: 2, y: 1, w: 4, h: 2 },
      { i: 'top-0', x: 0, y: 0, w: 1, h: 1 },
      { i: 'top-1', x: 1, y: 0, w: 1, h: 1 },
      { i: 'top-2', x: 2, y: 0, w: 1, h: 1 },
      { i: 'top-3', x: 3, y: 0, w: 1, h: 1 },
      { i: 'top-4', x: 4, y: 0, w: 1, h: 1 },
      { i: 'top-5', x: 5, y: 0, w: 1, h: 1 },
      { i: 'top-6', x: 6, y: 0, w: 1, h: 1 },
      { i: 'top-7', x: 7, y: 0, w: 1, h: 1 },
      { i: 'bottom-0', x: 0, y: 3, w: 1, h: 1 },
      { i: 'bottom-1', x: 1, y: 3, w: 1, h: 1 },
      { i: 'bottom-2', x: 2, y: 3, w: 1, h: 1 },
      { i: 'bottom-3', x: 3, y: 3, w: 1, h: 1 },
      { i: 'bottom-4', x: 4, y: 3, w: 1, h: 1 },
      { i: 'bottom-5', x: 5, y: 3, w: 1, h: 1 },
      { i: 'bottom-6', x: 6, y: 3, w: 1, h: 1 },
      { i: 'bottom-7', x: 7, y: 3, w: 1, h: 1 },
      { i: 'left-0', x: 0, y: 1, w: 1, h: 1 },
      { i: 'left-1', x: 1, y: 1, w: 1, h: 1 },
      { i: 'left-2', x: 0, y: 2, w: 1, h: 1 },
      { i: 'left-3', x: 1, y: 2, w: 1, h: 1 },
      { i: 'right-0', x: 6, y: 1, w: 1, h: 1 },
      { i: 'right-1', x: 7, y: 1, w: 1, h: 1 },
      { i: 'right-2', x: 6, y: 2, w: 1, h: 1 },
      { i: 'right-3', x: 7, y: 2, w: 1, h: 1 },
    ],
  },
  // Two big cameras stacked in the centre (each 4x2). Two columns of
  // four small cameras on each side. Grid 8x4.
  t14: {
    cols: 8,
    rows: 4,
    cells: [
      { i: 'big1', x: 2, y: 0, w: 4, h: 2 },
      { i: 'big2', x: 2, y: 2, w: 4, h: 2 },
      { i: 'left-0', x: 0, y: 0, w: 1, h: 1 },
      { i: 'left-1', x: 1, y: 0, w: 1, h: 1 },
      { i: 'left-2', x: 0, y: 1, w: 1, h: 1 },
      { i: 'left-3', x: 1, y: 1, w: 1, h: 1 },
      { i: 'left-4', x: 0, y: 2, w: 1, h: 1 },
      { i: 'left-5', x: 1, y: 2, w: 1, h: 1 },
      { i: 'left-6', x: 0, y: 3, w: 1, h: 1 },
      { i: 'left-7', x: 1, y: 3, w: 1, h: 1 },
      { i: 'right-0', x: 6, y: 0, w: 1, h: 1 },
      { i: 'right-1', x: 7, y: 0, w: 1, h: 1 },
      { i: 'right-2', x: 6, y: 1, w: 1, h: 1 },
      { i: 'right-3', x: 7, y: 1, w: 1, h: 1 },
      { i: 'right-4', x: 6, y: 2, w: 1, h: 1 },
      { i: 'right-5', x: 7, y: 2, w: 1, h: 1 },
      { i: 'right-6', x: 6, y: 3, w: 1, h: 1 },
      { i: 'right-7', x: 7, y: 3, w: 1, h: 1 },
    ],
  },
};
