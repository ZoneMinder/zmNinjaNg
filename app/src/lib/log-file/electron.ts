import type { LogEntry } from '../../stores/logs';
import type { LogFileStore, LogFileCapabilities } from './types';
import { LOG_FILE_FLUSH_INTERVAL_MS } from './types';

declare global {
  interface Window {
    /** Exposed by electron/preload.cjs. The main process owns the file, its
     *  fixed path under userData, and rotation; absent on web, Capacitor, and
     *  an Electron build still running an older preload. */
    electronLogFile?: {
      append(lines: string[]): Promise<boolean>;
      read(): Promise<string>;
      truncate(): Promise<boolean>;
      getPath(): Promise<string>;
    };
  }
}

/** Same buffered NDJSON semantics as CapacitorLogFileStore; the file itself
 *  is written (and rotated at LOG_FILE_MAX_ENTRIES) by electron/main.cjs. */
export class ElectronLogFileStore implements LogFileStore {
  capabilities: LogFileCapabilities = { share: false, available: true };

  private buffer: string[] = [];
  private flushTimer: ReturnType<typeof setTimeout> | null = null;

  async initialize(): Promise<void> {}

  append(entry: LogEntry): void {
    this.buffer.push(JSON.stringify(entry));
    if (this.flushTimer === null) {
      this.flushTimer = setTimeout(() => {
        this.flushTimer = null;
        void this.flush();
      }, LOG_FILE_FLUSH_INTERVAL_MS);
    }
  }

  async flush(): Promise<void> {
    if (this.buffer.length === 0) return;
    const lines = this.buffer;
    this.buffer = [];
    try {
      await window.electronLogFile?.append(lines);
    } catch (err) {
      // Best-effort. Don't recurse through the logger.
      console.warn('[log-file] append failed', err);
    }
  }

  async readAll(): Promise<LogEntry[]> {
    try {
      const text = (await window.electronLogFile?.read()) ?? '';
      const out: LogEntry[] = [];
      for (const line of text.split('\n')) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          out.push(JSON.parse(trimmed) as LogEntry);
        } catch {
          // Skip malformed line
        }
      }
      return out;
    } catch {
      return [];
    }
  }

  async truncate(): Promise<void> {
    this.buffer = [];
    if (this.flushTimer !== null) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    await window.electronLogFile?.truncate();
  }

  async getDisplayPath(): Promise<string | null> {
    try {
      return (await window.electronLogFile?.getPath()) ?? null;
    } catch {
      return null;
    }
  }

  async getFileUri(): Promise<string | null> {
    return null;
  }
}
