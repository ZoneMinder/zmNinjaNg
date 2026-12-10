/**
 * How many app log entries this device keeps (refs #627).
 *
 * A device setting, not a profile one: one log database is shared by every
 * profile on the device. Persisted to localStorage like the developer notice
 * store, and read by the log store (lib/log-file) when it prunes.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { LOG_STORE, STORAGE_KEYS } from '../lib/zmninja-ng-constants';

/** Any input to a whole number of entries within the allowed range. */
export function clampLogCap(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return LOG_STORE.defaultEntries;
  return Math.min(LOG_STORE.maxEntries, Math.max(LOG_STORE.minEntries, Math.round(value)));
}

interface LogSettingsState {
  maxEntries: number;
  setMaxEntries: (value: number) => void;
}

export const useLogSettingsStore = create<LogSettingsState>()(
  persist(
    (set) => ({
      maxEntries: LOG_STORE.defaultEntries,
      setMaxEntries: (value) => set({ maxEntries: clampLogCap(value) }),
    }),
    {
      name: STORAGE_KEYS.logSettingsStore,
      // Stored values are clamped on the way back in, like what is set.
      merge: (persisted, current) => ({
        ...current,
        maxEntries: clampLogCap((persisted as Partial<LogSettingsState> | undefined)?.maxEntries),
      }),
    },
  ),
);
