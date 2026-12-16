/**
 * Template lock (refs #631): which monitor sits in each cell of an applied
 * template. Unlocked, a template is only a starting layout; locked, its cells
 * stay put, a cell whose monitor is gone shows empty, and monitors past the
 * last cell are hidden. The slots are settings data, so they are read through
 * `readTemplate`, which drops anything malformed.
 */

import type { Layout } from 'react-grid-layout';
import type { Monitor } from '../../api/types';
import type { MontageGroupLayout } from '../../stores/settings';
import { TEMPLATES, templateItems, type TemplateConfig } from './templates';
import { templateRowUnits } from './hooks/tileHeights';
import { COL_SUBDIVISION, internalColsForCols } from './hooks/useMontageGrid';

/** Tile id prefix of a locked cell with no monitor on screen. */
export const EMPTY_SLOT_PREFIX = 'empty-slot-';

export const isEmptySlotId = (tileId: string) => tileId.startsWith(EMPTY_SLOT_PREFIX);

export interface AppliedTemplate {
  key: string;
  config: TemplateConfig;
  /** One tile id per cell, '' for an empty cell. */
  slots: string[];
  /** Monitors added as extra tiles while unlocked. */
  extras: string[];
  locked: boolean;
}

type TemplateFields = Pick<MontageGroupLayout, 'templateKey' | 'templateSlots' | 'templateExtras' | 'templateLocked'>;

export const templateKeyOf = (config: TemplateConfig): string | null =>
  Object.keys(TEMPLATES).find((key) => TEMPLATES[key] === config) ?? null;

/** The tile ids in a template's cells, '' past the last tile. */
export const slotsFor = (config: TemplateConfig, tileIds: string[]): string[] =>
  config.cells.map((_, index) => tileIds[index] ?? '');

export function readTemplate(bucket: Partial<TemplateFields> | undefined): AppliedTemplate | null {
  const key = bucket?.templateKey;
  if (typeof key !== 'string' || !Object.hasOwn(TEMPLATES, key)) return null;
  const config = TEMPLATES[key];
  const stored: unknown[] = Array.isArray(bucket?.templateSlots) ? bucket.templateSlots : [];
  const slots = config.cells.map((_, index) => {
    const id = stored[index];
    return typeof id === 'string' ? id : '';
  });
  const extras = Array.isArray(bucket?.templateExtras)
    ? [...new Set((bucket.templateExtras as unknown[]).filter((id): id is string => typeof id === 'string' && id !== ''))]
    : [];
  return { key, config, slots, extras, locked: bucket?.templateLocked === true };
}

/** The tile id each cell renders: its monitor, or an empty cell's id. */
export const cellTileIds = (slots: string[], onScreen: Set<string>): string[] =>
  slots.map((id, index) => (id && onScreen.has(id) ? id : `${EMPTY_SLOT_PREFIX}${index}`));

/** Puts a monitor in a cell. A monitor that already has a cell trades with
 *  the cell's occupant; any other monitor replaces it. */
export function placeInCell(slots: string[], cell: number, tileId: string): string[] {
  const from = slots.indexOf(tileId);
  if (from === cell) return slots;
  const next = [...slots];
  if (from >= 0) next[from] = slots[cell];
  next[cell] = tileId;
  return next;
}

/** Follows an unlocked swap of two tiles' rectangles in the slots. */
export function swapInSlots(slots: string[], a: string, b: string): string[] {
  const ia = slots.indexOf(a);
  const ib = slots.indexOf(b);
  if (ia < 0 && ib < 0) return slots;
  const next = [...slots];
  if (ia >= 0) next[ia] = b;
  if (ib >= 0) next[ib] = a;
  return next;
}

/** A locked template's grid layout: one grid row per template row (the page
 *  sets the grid's row height so the rows fill the window), and no cell can
 *  be dragged or resized. */
export const lockedLayout = (config: TemplateConfig, cellIds: string[]): Layout[] =>
  templateItems(config, cellIds, COL_SUBDIVISION, 1).map((item) => ({
    ...item, isDraggable: false, isResizable: false,
  }));

/** The free layout an unlock leaves: the monitor cells in place, sized by
 *  camera rows as `applyTemplate` sizes them, the empty cells gone. */
export function unlockedLayout(
  config: TemplateConfig,
  cellIds: string[],
  monitorMap: Map<string, Monitor>,
  width: number,
  headerPx: number
): Layout[] {
  const rowUnit = templateRowUnits(monitorMap, width, internalColsForCols(config.cols), headerPx);
  return templateItems(config, cellIds, COL_SUBDIVISION, rowUnit)
    .filter((item) => !isEmptySlotId(item.i))
    .map((item) => ({ ...item, minW: 1, minH: 50 }));
}

/** One server's tiles of an unlocked template, closed up for a section of
 *  their own. The template's cells span every server, so a server's share has
 *  holes where the others sit. Each tile, in reading order, takes the highest
 *  then leftmost free spot it fits; sizes and array order stay. */
export function packSection(items: Layout[], cols: number): Layout[] {
  const placed: Layout[] = [];
  const isFree = (x: number, y: number, w: number, h: number) =>
    !placed.some((p) => x < p.x + p.w && p.x < x + w && y < p.y + p.h && p.y < y + h);
  for (const item of [...items].sort((a, b) => a.y - b.y || a.x - b.x)) {
    // A free spot always starts at an edge of the section or of a placed tile.
    const xs = [0, ...placed.map((p) => p.x + p.w)].filter((x) => x + item.w <= cols).sort((a, b) => a - b);
    const ys = [0, ...placed.map((p) => p.y + p.h)].sort((a, b) => a - b);
    const y = ys.find((top) => xs.some((x) => isFree(x, top, item.w, item.h))) ?? 0;
    const x = xs.find((left) => isFree(left, y, item.w, item.h)) ?? 0;
    placed.push({ ...item, x, y });
  }
  const byId = new Map(placed.map((item) => [item.i, item]));
  return items.map((item) => byId.get(item.i) ?? item);
}
