import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Filesystem } from '@capacitor/filesystem';
import { importLegacyLogFile } from '../migrate';
import { IndexedDbLogStore } from '../indexeddb';
import { LOG_STORE, STORAGE_KEYS } from '../../zmninja-ng-constants';
import type { LogEntry } from '../../../stores/logs';

const platform = vi.hoisted(() => ({ isNative: true }));
vi.mock('../../platform', () => ({ Platform: { get isNative() { return platform.isNative; } } }));

const entry = (id: string, rawTimestamp: number): LogEntry => ({
  id, timestamp: new Date(rawTimestamp).toISOString(), rawTimestamp, level: 'INFO', message: id,
});

// The old file as CapacitorLogFileStore wrote it, with a line cut short.
const legacyFile = [JSON.stringify(entry('a', 1000)), '{ "id": "half', JSON.stringify(entry('b', 2000)), ''].join('\n');

const readFile = vi.mocked(Filesystem.readFile);
const deleteFile = vi.mocked(Filesystem.deleteFile);

let store: IndexedDbLogStore;

beforeEach(async () => {
  vi.clearAllMocks();
  localStorage.clear();
  platform.isNative = true;
  globalThis.indexedDB = new IDBFactory();
  store = new IndexedDbLogStore();
  await store.initialize();
  readFile.mockResolvedValue({ data: legacyFile });
});

describe('importLegacyLogFile', () => {
  it('imports the entries, skipping a malformed line, and deletes the file only after they are saved', async () => {
    let savedWhenDeleted = -1;
    deleteFile.mockImplementation(async () => { savedWhenDeleted = await store.count(); });

    await importLegacyLogFile(store);

    expect((await store.query({})).entries.map((e) => e.id)).toEqual(['b', 'a']);
    expect(deleteFile).toHaveBeenCalledWith(expect.objectContaining({ path: LOG_STORE.legacyFileName, directory: 'DATA' }));
    expect(savedWhenDeleted).toBe(2);
    expect(localStorage.getItem(STORAGE_KEYS.logFileImported)).toBe('1');
  });

  it('keeps the file when the write fails, and tries again next start', async () => {
    vi.spyOn(store, 'importEntries').mockRejectedValueOnce(new Error('QuotaExceededError'));

    await importLegacyLogFile(store);
    expect(deleteFile).not.toHaveBeenCalled();
    expect(localStorage.getItem(STORAGE_KEYS.logFileImported)).toBeNull();

    await importLegacyLogFile(store);
    expect(await store.count()).toBe(2);
    expect(deleteFile).toHaveBeenCalledTimes(1);
  });

  it('runs once', async () => {
    await importLegacyLogFile(store);
    await importLegacyLogFile(store);

    expect(readFile).toHaveBeenCalledTimes(1);
    expect(await store.count()).toBe(2);
  });

  it('does nothing off mobile', async () => {
    platform.isNative = false;
    await importLegacyLogFile(store);

    expect(readFile).not.toHaveBeenCalled();
    expect(await store.count()).toBe(0);
  });
});
