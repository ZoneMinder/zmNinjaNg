import { describe, it, expect, beforeEach } from 'vitest';
import { clampLogCap, useLogSettingsStore } from '../logSettings';
import { LOG_STORE, STORAGE_KEYS } from '../../lib/zmninja-ng-constants';

beforeEach(() => {
  localStorage.clear();
  useLogSettingsStore.setState({ maxEntries: LOG_STORE.defaultEntries });
});

describe('clampLogCap', () => {
  it.each([
    [50_000, 50_000],
    [999, LOG_STORE.minEntries],
    [5_000_000, LOG_STORE.maxEntries],
    [2500.6, 2501],
    [Number.NaN, LOG_STORE.defaultEntries],
    ['lots', LOG_STORE.defaultEntries],
    [undefined, LOG_STORE.defaultEntries],
  ])('%s -> %s', (input, expected) => {
    expect(clampLogCap(input)).toBe(expected);
  });
});

describe('useLogSettingsStore', () => {
  it('defaults to 100,000 entries', () => {
    expect(useLogSettingsStore.getState().maxEntries).toBe(100_000);
  });

  it('clamps what is set', () => {
    useLogSettingsStore.getState().setMaxEntries(10);
    expect(useLogSettingsStore.getState().maxEntries).toBe(LOG_STORE.minEntries);
  });

  it('clamps a stored value it reads back', async () => {
    localStorage.setItem(STORAGE_KEYS.logSettingsStore, JSON.stringify({ state: { maxEntries: 'lots' }, version: 0 }));
    await useLogSettingsStore.persist.rehydrate();
    expect(useLogSettingsStore.getState().maxEntries).toBe(LOG_STORE.defaultEntries);

    localStorage.setItem(STORAGE_KEYS.logSettingsStore, JSON.stringify({ state: { maxEntries: 2_000_000 }, version: 0 }));
    await useLogSettingsStore.persist.rehydrate();
    expect(useLogSettingsStore.getState().maxEntries).toBe(LOG_STORE.maxEntries);
  });
});
