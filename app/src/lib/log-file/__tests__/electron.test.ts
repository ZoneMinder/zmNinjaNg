import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ElectronLogFileStore } from '../electron';
import type { LogEntry } from '../../../stores/logs';
import { LOG_FILE_FLUSH_INTERVAL_MS } from '../types';

const entry = (id: string, message = 'hi'): LogEntry => ({
  id,
  timestamp: '2026-05-03 07:00:00',
  rawTimestamp: 1714747200000,
  level: 'INFO',
  message,
});

// The preload bridge (electron/preload.cjs) as the renderer sees it. The main
// process owns the file, its path, and rotation.
const bridge = {
  append: vi.fn(),
  read: vi.fn(),
  truncate: vi.fn(),
  getPath: vi.fn(),
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  bridge.append.mockResolvedValue(undefined);
  bridge.read.mockResolvedValue('');
  bridge.truncate.mockResolvedValue(undefined);
  bridge.getPath.mockResolvedValue('/home/u/.config/zmNinjaNg/zmninja-ng.log');
  (window as unknown as { electronLogFile: typeof bridge }).electronLogFile = bridge;
});

afterEach(() => {
  vi.useRealTimers();
  delete (window as unknown as { electronLogFile?: unknown }).electronLogFile;
});

describe('ElectronLogFileStore', () => {
  it('declares availability without share', () => {
    expect(new ElectronLogFileStore().capabilities).toEqual({ share: false, available: true });
  });

  it('flush sends one batch of NDJSON lines through the bridge', async () => {
    const store = new ElectronLogFileStore();
    store.append(entry('1', 'first'));
    store.append(entry('2', 'second'));
    await store.flush();

    expect(bridge.append).toHaveBeenCalledTimes(1);
    const lines: string[] = bridge.append.mock.calls[0][0];
    expect(lines.map((l) => JSON.parse(l))).toEqual([
      expect.objectContaining({ id: '1', message: 'first' }),
      expect.objectContaining({ id: '2', message: 'second' }),
    ]);
  });

  it('flushes on the timer after LOG_FILE_FLUSH_INTERVAL_MS', async () => {
    const store = new ElectronLogFileStore();
    store.append(entry('1'));
    expect(bridge.append).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(LOG_FILE_FLUSH_INTERVAL_MS);
    expect(bridge.append).toHaveBeenCalledTimes(1);
  });

  it('flush with nothing buffered does not call the bridge', async () => {
    await new ElectronLogFileStore().flush();
    expect(bridge.append).not.toHaveBeenCalled();
  });

  it('a failed append does not throw out of flush', async () => {
    bridge.append.mockRejectedValueOnce(new Error('disk full'));
    const store = new ElectronLogFileStore();
    store.append(entry('1'));
    await expect(store.flush()).resolves.toBeUndefined();
  });

  it('readAll parses NDJSON and skips a malformed line', async () => {
    bridge.read.mockResolvedValueOnce(
      [JSON.stringify(entry('1', 'a')), '{ broken json', JSON.stringify(entry('2', 'b')), ''].join('\n'),
    );
    const got = await new ElectronLogFileStore().readAll();
    expect(got.map((e) => e.id)).toEqual(['1', '2']);
  });

  it('readAll returns [] when the bridge fails', async () => {
    bridge.read.mockRejectedValueOnce(new Error('nope'));
    expect(await new ElectronLogFileStore().readAll()).toEqual([]);
  });

  it('truncate drops buffered entries and empties the file', async () => {
    const store = new ElectronLogFileStore();
    store.append(entry('1'));
    await store.truncate();
    await vi.advanceTimersByTimeAsync(LOG_FILE_FLUSH_INTERVAL_MS);

    expect(bridge.truncate).toHaveBeenCalledTimes(1);
    expect(bridge.append).not.toHaveBeenCalled();
  });

  it('getDisplayPath returns the path the main process reports', async () => {
    expect(await new ElectronLogFileStore().getDisplayPath()).toBe('/home/u/.config/zmNinjaNg/zmninja-ng.log');
  });

  it('getFileUri is null (no share sheet on desktop)', async () => {
    expect(await new ElectronLogFileStore().getFileUri()).toBeNull();
  });
});
