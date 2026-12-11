/**
 * Pure helpers for montage template slots.
 *
 * A bucket keeps one slot map per template (`templateSlots[templateId]`), and
 * each map is slot id -> tile id, where the tile id is `tileIdFor(item)`: the
 * bare monitor id in single mode, `profileId:monitorId` in All mode. That is
 * the key `hiddenMonitorIds` and the free-form layout already use, so a slot
 * matches a tile with a plain lookup.
 */

import { tileIdFor, type MontageTileMonitorData } from './hooks/useMontageGrid';
import type { TemplateCell } from './templates';

/** dataTransfer type a dragged template tile carries its slot id under. */
export const TEMPLATE_SLOT_DRAG_TYPE = 'text/slot-id';

/** Slot id -> tile id for one template. Absent keys are empty slots. */
export type TemplateSlotMap = Record<string, string>;

const NO_SLOTS: TemplateSlotMap = {};

/** One template's slot map. A value that is not an object (a flat map an
 *  early build stored) reads as empty rather than crashing. The empty map is
 *  one shared object, so a page memoizing on it does not recompute. */
export function slotsFor(
  all: Record<string, TemplateSlotMap> | undefined,
  templateId: string,
): TemplateSlotMap {
  const slots = all?.[templateId];
  return slots && typeof slots === 'object' ? slots : NO_SLOTS;
}

/** Swap the cameras in two slots. Absent slots stay absent. */
export function swapSlots(
  slots: TemplateSlotMap,
  fromSlotId: string,
  toSlotId: string,
): TemplateSlotMap {
  const fromTile = slots[fromSlotId];
  const toTile = slots[toSlotId];
  const next = { ...slots };
  if (toTile) {
    next[fromSlotId] = toTile;
  } else {
    delete next[fromSlotId];
  }
  if (fromTile) {
    next[toSlotId] = fromTile;
  } else {
    delete next[toSlotId];
  }
  return next;
}

/** Put a tile into a slot, or clear the slot when `tileId` is null. */
export function pickSlot(
  slots: TemplateSlotMap,
  slotId: string,
  tileId: string | null,
): TemplateSlotMap {
  const next = { ...slots };
  if (tileId) {
    next[slotId] = tileId;
  } else {
    delete next[slotId];
  }
  return next;
}

/** Tile ids sitting in any slot other than `slotId`: a slot holds one
 *  camera, so the picker disables these. */
export function tilesInOtherSlots(slots: TemplateSlotMap, slotId: string): Set<string> {
  return new Set(
    Object.entries(slots)
      .filter(([id]) => id !== slotId)
      .map(([, tileId]) => tileId),
  );
}

/** The tiles a template shows, in slot order: each slot's tile if it is in
 *  `tiles`. A slot whose camera is hidden, filtered out or offline has no
 *  tile here and renders empty. */
export function templateTiles<T extends MontageTileMonitorData>(
  cells: TemplateCell[],
  slots: TemplateSlotMap,
  tiles: T[],
): T[] {
  const byId = new Map(tiles.map((tile) => [tileIdFor(tile), tile]));
  return cells.flatMap((cell) => {
    const tile = byId.get(slots[cell.i]);
    return tile ? [tile] : [];
  });
}

/** Server, then monitor id, the way "Fill empty slots" places cameras. In
 *  single mode tiles carry no profile, so only the id counts; ids compare
 *  as numbers, so 2 comes before 10. */
const byServerThenId = (
  a: MontageTileMonitorData & { profileChip?: string },
  b: MontageTileMonitorData & { profileChip?: string },
): number =>
  (a.profileChip ?? '').localeCompare(b.profileChip ?? '') ||
  (a.profileId ?? '').localeCompare(b.profileId ?? '') ||
  a.Monitor.Id.localeCompare(b.Monitor.Id, undefined, { numeric: true });

/** Fill every empty slot, in cell order (big first), with the candidates no
 *  slot shows yet, sorted by server then monitor id. A slot is empty when it
 *  has no tile or its tile is not a candidate (hidden, filtered, offline):
 *  either way it renders empty. Slots that show a camera are kept, extra
 *  cameras are left out, and leftover slots stay empty. Returns `slots`
 *  itself when there is nothing to fill. */
export function fillEmptySlots<T extends MontageTileMonitorData & { profileChip?: string }>(
  cells: TemplateCell[],
  slots: TemplateSlotMap,
  candidates: T[],
): TemplateSlotMap {
  const candidateIds = new Set(candidates.map(tileIdFor));
  const shown = new Set(cells.map((cell) => slots[cell.i]).filter((id) => candidateIds.has(id)));
  const queue = candidates
    .filter((tile) => !shown.has(tileIdFor(tile)))
    .sort(byServerThenId)
    .map(tileIdFor);
  const next = { ...slots };
  let filled = false;
  for (const cell of cells) {
    if (queue.length === 0) break;
    if (candidateIds.has(slots[cell.i])) continue;
    next[cell.i] = queue.shift()!;
    filled = true;
  }
  return filled ? next : slots;
}
