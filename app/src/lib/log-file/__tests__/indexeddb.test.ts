import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { IndexedDbLogStore } from '../indexeddb';
import { useLogSettingsStore } from '../../../stores/logSettings';
import { LOG_STORE } from '../../zmninja-ng-constants';
import type { LogEntry } from '../../../stores/logs';

const entry = (id: string, rawTimestamp: number, extra: Partial<LogEntry> = {}): LogEntry => ({
  id,
  timestamp: new Date(rawTimestamp).toISOString(),
  rawTimestamp,
  level: 'INFO',
  message: `message ${id}`,
  ...extra,
});

const ids = (entries: LogEntry[]) => entries.map((e) => e.id);

async function storeWith(entries: LogEntry[]): Promise<IndexedDbLogStore> {
  const store = new IndexedDbLogStore();
  await store.initialize();
  entries.forEach((e) => store.append(e));
  await store.flush();
  return store;
}

beforeEach(() => {
  // A fresh, empty database for every test.
  globalThis.indexedDB = new IDBFactory();
  useLogSettingsStore.setState({ maxEntries: LOG_STORE.defaultEntries });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('IndexedDbLogStore', () => {
  it('is available once the database opens', async () => {
    const store = new IndexedDbLogStore();
    await store.initialize();
    expect(store.available).toBe(true);
  });

  it('saves nothing until a flush, then everything buffered', async () => {
    const store = new IndexedDbLogStore();
    await store.initialize();
    store.append(entry('a', 1000));
    store.append(entry('b', 2000));
    expect(await store.count()).toBe(0);

    await store.flush();
    expect(await store.count()).toBe(2);
    expect(ids((await store.query({})).entries)).toEqual(['b', 'a']);
  });

  it('flushes on its own after the flush interval', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const store = new IndexedDbLogStore();
    await store.initialize();
    store.append(entry('a', 1000));

    vi.advanceTimersByTime(LOG_STORE.flushIntervalMs);
    vi.useRealTimers();
    await vi.waitFor(async () => expect(await store.count()).toBe(1));
  });

  it('keeps a saved entry intact, args and context included', async () => {
    const store = await storeWith([entry('a', 1000, { context: { component: 'Auth' }, args: [{ n: 1 }] })]);
    expect((await store.query({})).entries[0]).toEqual(entry('a', 1000, { context: { component: 'Auth' }, args: [{ n: 1 }] }));
  });

  it('saves an entry whose args cannot be cloned', async () => {
    const store = await storeWith([entry('a', 1000, { args: [() => 1] }), entry('b', 2000)]);
    expect(ids((await store.query({})).entries)).toEqual(['b', 'a']);
  });

  it('lists newest first by time, not by the order entries were written', async () => {
    const store = await storeWith([entry('mid', 2000), entry('old', 1000), entry('new', 3000)]);
    expect(ids((await store.query({})).entries)).toEqual(['new', 'mid', 'old']);
  });

  it('limits a query to its range, both ends inclusive', async () => {
    const store = await storeWith([1000, 2000, 3000, 4000].map((t) => entry(`t${t}`, t)));
    expect(ids((await store.query({ startMs: 2000, endMs: 3000 })).entries)).toEqual(['t3000', 't2000']);
    expect(ids((await store.query({ startMs: 3000 })).entries)).toEqual(['t4000', 't3000']);
    expect(ids((await store.query({ endMs: 1000, startMs: NaN })).entries)).toEqual(['t1000']);
  });

  it('pages with a cursor, without skipping or repeating entries that share a time', async () => {
    const store = await storeWith([
      entry('a', 1000), entry('b', 2000), entry('c', 2000), entry('d', 2000), entry('e', 3000),
    ]);
    const first = await store.query({ limit: 2 });
    const second = await store.query({ limit: 2, before: first.next! });
    const third = await store.query({ limit: 2, before: second.next! });

    expect([...ids(first.entries), ...ids(second.entries), ...ids(third.entries)].sort()).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(ids(first.entries)[0]).toBe('e');
    expect(ids(third.entries).at(-1)).toBe('a');
    expect(third.next).toBeNull();
  });

  it('pages inside a range', async () => {
    const store = await storeWith([1000, 2000, 3000, 4000, 5000].map((t) => entry(`t${t}`, t)));
    const first = await store.query({ startMs: 2000, endMs: 4000, limit: 2 });
    const second = await store.query({ startMs: 2000, endMs: 4000, limit: 2, before: first.next! });

    expect(ids(first.entries)).toEqual(['t4000', 't3000']);
    expect(ids(second.entries)).toEqual(['t2000']);
    expect(second.next).toBeNull();
  });

  it('returns the oldest saved entry', async () => {
    const store = await storeWith([entry('mid', 2000), entry('old', 1000), entry('new', 3000)]);
    expect((await store.oldest())?.id).toBe('old');
  });

  it('prunes the oldest entries down to the cap after a flush', async () => {
    useLogSettingsStore.setState({ maxEntries: 3 });
    const store = await storeWith([entry('t2', 2000), entry('t5', 5000), entry('t1', 1000), entry('t4', 4000), entry('t3', 3000)]);

    expect(await store.count()).toBe(3);
    expect(ids((await store.query({})).entries)).toEqual(['t5', 't4', 't3']);
  });

  it('prunes to a lowered cap on the next flush', async () => {
    const store = await storeWith([1000, 2000, 3000, 4000].map((t) => entry(`t${t}`, t)));
    useLogSettingsStore.setState({ maxEntries: 2 });
    store.append(entry('t5000', 5000));
    await store.flush();

    expect(ids((await store.query({})).entries)).toEqual(['t5000', 't4000']);
  });

  it('clear deletes saved and buffered entries', async () => {
    const store = await storeWith([entry('a', 1000)]);
    expect(await store.count()).toBe(1);
    store.append(entry('b', 2000));
    await store.clear();
    await store.flush();

    expect(await store.count()).toBe(0);
    expect(await store.oldest()).toBeUndefined();
  });

  it('imports entries in one transaction', async () => {
    const store = new IndexedDbLogStore();
    await store.initialize();
    await store.importEntries([entry('a', 1000), entry('b', 2000)]);
    expect(ids((await store.query({})).entries)).toEqual(['b', 'a']);
  });

  describe('when IndexedDB cannot open', () => {
    beforeEach(() => {
      const failing = new IDBFactory();
      vi.spyOn(failing, 'open').mockImplementation(() => {
        throw new Error('SecurityError');
      });
      globalThis.indexedDB = failing;
    });

    it('falls back to memory only without throwing', async () => {
      const store = new IndexedDbLogStore();
      await store.initialize();
      store.append(entry('a', 1000));
      await store.flush();

      expect(store.available).toBe(false);
      expect((await store.query({})).entries).toEqual([]);
      expect(await store.count()).toBe(0);
      await expect(store.importEntries([entry('a', 1000)])).rejects.toThrow();
    });
  });
});
