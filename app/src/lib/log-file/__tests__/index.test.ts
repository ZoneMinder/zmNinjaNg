import { describe, it, expect, beforeEach, vi } from 'vitest';

beforeEach(() => {
  vi.resetModules();
});

describe('log-file selector', () => {
  // One IndexedDB store on every platform (refs #627).
  it('returns the IndexedDB store', async () => {
    const { getLogFile } = await import('../index');
    const { IndexedDbLogStore } = await import('../indexeddb');
    expect(getLogFile()).toBeInstanceOf(IndexedDbLogStore);
  });

  it('returns the same singleton on repeat calls', async () => {
    const { getLogFile } = await import('../index');
    expect(getLogFile()).toBe(getLogFile());
  });
});
