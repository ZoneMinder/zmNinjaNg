import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

beforeEach(() => {
  vi.resetModules();
  // Default test env: no __TAURI_INTERNALS__, Capacitor mock returns isNativePlatform=false
});

describe('log-file selector', () => {
  it('returns NoopLogFileStore on web', async () => {
    const { getLogFile } = await import('../index');
    const { NoopLogFileStore } = await import('../noop');
    const store = getLogFile();
    expect(store).toBeInstanceOf(NoopLogFileStore);
  });

  it('returns the same singleton on repeat calls', async () => {
    const { getLogFile } = await import('../index');
    expect(getLogFile()).toBe(getLogFile());
  });
});

describe('log-file selector on Electron', () => {
  const setElectron = (bridge: boolean) => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 Electron/33.0.0 Chrome/130');
    if (bridge) (window as unknown as { electronLogFile: object }).electronLogFile = {};
  };
  afterEach(() => {
    vi.restoreAllMocks();
    delete (window as unknown as { electronLogFile?: unknown }).electronLogFile;
  });

  it('returns ElectronLogFileStore when the preload bridge exists', async () => {
    setElectron(true);
    const { getLogFile } = await import('../index');
    const { ElectronLogFileStore } = await import('../electron');
    expect(getLogFile()).toBeInstanceOf(ElectronLogFileStore);
  });

  it('falls back to Noop on an Electron shell with an old preload', async () => {
    setElectron(false);
    const { getLogFile } = await import('../index');
    const { NoopLogFileStore } = await import('../noop');
    expect(getLogFile()).toBeInstanceOf(NoopLogFileStore);
  });
});
