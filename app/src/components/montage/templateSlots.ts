/**
 * Pure helpers for the template slot map.
 *
 * Extracted from MontageGridSections so the interesting logic (swap, pick,
 * per-template blocking) can be unit-tested without rendering a grid, and
 * so the component stays a thin renderer.
 */

import { monitorCacheKey } from '../../stores/monitors';
import type { MonitorRef } from '../../stores/dashboard';

/** Swap the cameras in two slots. Absent slots stay absent. */
export function swapSlots(
  slots: Record<string, string>,
  fromSlotId: string,
  toSlotId: string,
): Record<string, string> {
  const fromKey = slots[fromSlotId];
  const toKey = slots[toSlotId];
  const next = { ...slots };
  if (toKey) {
    next[fromSlotId] = toKey;
  } else {
    delete next[fromSlotId];
  }
  if (fromKey) {
    next[toSlotId] = fromKey;
  } else {
    delete next[toSlotId];
  }
  return next;
}

/** Pick a camera into a slot, or clear the slot when `pick` is null. */
export function pickSlot(
  slots: Record<string, string>,
  slotId: string,
  pick: MonitorRef | null,
): Record<string, string> {
  const next = { ...slots };
  if (pick) {
    next[slotId] = monitorCacheKey(pick.profileId, pick.monitorId);
  } else {
    delete next[slotId];
  }
  return next;
}

/**
 * The picks the picker must disable: everything except the slot being edited,
 * limited to the slots of the active template (so a pick in another template
 * does not block the same camera here), and with hidden monitors removed.
 */
export function otherPicksForSlot(
  slots: Record<string, string>,
  slotId: string,
  currentSlotIds: Set<string>,
  hiddenMonitorIds: string[],
  scopeId: string | null,
): MonitorRef[] {
  return Object.entries(slots)
    .filter(([id]) => id !== slotId)
    .filter(([id]) => currentSlotIds.has(id))
    .map(([, cacheKey]) => {
      const idx = cacheKey.indexOf(':');
      return idx === -1
        ? { profileId: (scopeId ?? '') as MonitorRef['profileId'], monitorId: cacheKey }
        : {
            profileId: cacheKey.slice(0, idx) as MonitorRef['profileId'],
            monitorId: cacheKey.slice(idx + 1),
          };
    })
    .filter((ref) => !hiddenMonitorIds.includes(ref.monitorId));
}
