import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Filesystem } from '@capacitor/filesystem';
import { useLogStore, type LogEntry } from '../../stores/logs';
import { hydrateLogStoreFromFile, initializeLogFile, getLogFile, __resetLogFileForTests } from '../log-file';
import { LOGGING } from '../zmninja-ng-constants';

const platform = vi.hoisted(() => ({ isNative: false }));
vi.mock('../platform', () => ({ Platform: { get isNative() { return platform.isNative; } } }));

const entry = (id: string, rawTimestamp: number): LogEntry => ({
  id, timestamp: new Date(rawTimestamp).toISOString(), rawTimestamp, level: 'INFO', message: id,
});

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
  localStorage.clear();
  platform.isNative = false;
  useLogStore.setState({ logs: [] });
  __resetLogFileForTests();
});

describe('hydrateLogStoreFromFile', () => {
  it('fills the memory buffer with saved entries, newest first, including ones still buffered', async () => {
    await initializeLogFile();
    await getLogFile().importEntries([entry('a', 1000), entry('b', 2000)]);
    getLogFile().append(entry('c', 3000));

    await hydrateLogStoreFromFile();

    expect(useLogStore.getState().logs.map((l) => l.id)).toEqual(['c', 'b', 'a']);
  });

  it('takes only the newest entries the memory buffer holds', async () => {
    await initializeLogFile();
    const many = Array.from({ length: LOGGING.maxLogEntries + 5 }, (_, i) => entry(`e${i}`, 1000 + i));
    await getLogFile().importEntries(many);

    await hydrateLogStoreFromFile();

    const logs = useLogStore.getState().logs;
    expect(logs).toHaveLength(LOGGING.maxLogEntries);
    expect(logs[0].id).toBe(`e${LOGGING.maxLogEntries + 4}`);
  });

  it('leaves the memory buffer alone when nothing is saved', async () => {
    useLogStore.setState({ logs: [entry('x', 1)] });
    await initializeLogFile();
    await hydrateLogStoreFromFile();
    expect(useLogStore.getState().logs.map((l) => l.id)).toEqual(['x']);
  });
});

describe('initializeLogFile', () => {
  it('imports the old mobile log file', async () => {
    platform.isNative = true;
    vi.mocked(Filesystem.readFile).mockResolvedValueOnce({ data: JSON.stringify(entry('old', 500)) + '\n' });

    await initializeLogFile();

    expect((await getLogFile().query({})).entries.map((e) => e.id)).toEqual(['old']);
  });
});
