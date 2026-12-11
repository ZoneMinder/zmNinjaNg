/**
 * The saved app log in IndexedDB (refs #627). One implementation for every
 * platform: Electron, iOS WKWebView, Android WebView, and web all have it.
 *
 * Entries are buffered and written one transaction per flush. After a flush
 * the oldest entries past the device cap (stores/logSettings.ts) are deleted,
 * walking the rawTimestamp index. If the database can't open (private
 * browsing, quota, an old webview), `available` stays false and appended
 * entries are dropped: the Logs page then lists only the memory buffer.
 */
import type { LogEntry } from '../../stores/logs';
import { useLogSettingsStore } from '../../stores/logSettings';
import { LOG_STORE } from '../zmninja-ng-constants';
import type { LogCursor, LogFileStore, LogPage, LogQuery } from './types';

const { storeName, timeIndex } = LOG_STORE;

const request = <T>(req: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

const committed = (tx: IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = tx.onabort = () => reject(tx.error ?? new Error('log transaction aborted'));
  });

/** Calls `step` for each record under the cursor until it returns false. */
const walk = (req: IDBRequest<IDBCursorWithValue | null>, step: (cursor: IDBCursorWithValue) => boolean) =>
  new Promise<void>((resolve, reject) => {
    req.onsuccess = () => {
      const cursor = req.result;
      if (cursor && step(cursor)) cursor.continue();
      else resolve();
    };
    req.onerror = () => reject(req.error);
  });

/** What gets stored: a JSON copy, as the old NDJSON file kept, so an arg
 *  IndexedDB can't clone (a function) can't fail the whole batch. */
function toRecord(entry: LogEntry): LogEntry {
  let record: LogEntry;
  try {
    record = JSON.parse(JSON.stringify(entry)) as LogEntry;
  } catch {
    const { id, timestamp, rawTimestamp, level, message } = entry;
    record = { id, timestamp, rawTimestamp, level, message };
  }
  // The time index skips a record without a numeric rawTimestamp.
  if (!Number.isFinite(record.rawTimestamp)) {
    const parsed = Date.parse(record.timestamp);
    record.rawTimestamp = Number.isFinite(parsed) ? parsed : Date.now();
  }
  return record;
}

const bound = (lo: number | undefined, hi: number | undefined) =>
  lo !== undefined && hi !== undefined
    ? IDBKeyRange.bound(lo, hi)
    : lo !== undefined
      ? IDBKeyRange.lowerBound(lo)
      : hi !== undefined
        ? IDBKeyRange.upperBound(hi)
        : null;

const finite = (n: number | undefined) => (n !== undefined && Number.isFinite(n) ? n : undefined);

export class IndexedDbLogStore implements LogFileStore {
  available = false;

  private db: Promise<IDBDatabase | null> | null = null;
  private buffer: LogEntry[] = [];
  private flushTimer: ReturnType<typeof setTimeout> | null = null;
  /** Saved entries as of the last write, so a flush only counts when near the cap. */
  private saved = 0;

  private open(): Promise<IDBDatabase | null> {
    this.db ??= new Promise<IDBDatabase | null>((resolve) => {
      try {
        const req = indexedDB.open(LOG_STORE.dbName, 1);
        req.onupgradeneeded = () => {
          req.result.createObjectStore(storeName, { autoIncrement: true }).createIndex(timeIndex, 'rawTimestamp');
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    }).then(async (db) => {
      if (!db) return null;
      try {
        this.saved = await request(db.transaction(storeName).objectStore(storeName).count());
      } catch {
        return null;
      }
      this.available = true;
      return db;
    });
    return this.db;
  }

  async initialize(): Promise<void> {
    await this.open();
  }

  append(entry: LogEntry): void {
    this.buffer.push(entry);
    if (this.flushTimer === null) {
      this.flushTimer = setTimeout(() => {
        this.flushTimer = null;
        void this.flush();
      }, LOG_STORE.flushIntervalMs);
    }
  }

  async flush(): Promise<void> {
    if (this.buffer.length === 0) return;
    const batch = this.buffer;
    this.buffer = [];
    const db = await this.open();
    if (!db) return;
    try {
      await this.write(db, batch);
      await this.prune(db);
    } catch (err) {
      // Best-effort. Don't recurse through the logger.
      console.warn('[log-file] write failed', err);
    }
  }

  private async write(db: IDBDatabase, entries: LogEntry[]): Promise<void> {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    for (const entry of entries) store.add(toRecord(entry));
    await committed(tx);
    this.saved += entries.length;
  }

  private async prune(db: IDBDatabase): Promise<void> {
    const cap = useLogSettingsStore.getState().maxEntries;
    if (this.saved <= cap) return;
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    // Requests chain from callbacks, not awaits, so the transaction stays
    // active on webviews that close it between microtasks.
    const counted = store.count();
    counted.onsuccess = () => {
      let excess = counted.result - cap;
      this.saved = Math.min(counted.result, cap);
      if (excess <= 0) return;
      void walk(store.index(timeIndex).openCursor(), (cursor) => {
        cursor.delete();
        return --excess > 0;
      });
    };
    await committed(tx);
  }

  async query({ startMs, endMs, before, limit = Infinity }: LogQuery): Promise<LogPage> {
    const db = await this.open();
    const lo = finite(startMs);
    let hi = finite(endMs);
    if (before) hi = hi === undefined ? before.time : Math.min(hi, before.time);
    if (!db || (lo !== undefined && hi !== undefined && lo > hi)) return { entries: [], next: null };

    const entries: LogEntry[] = [];
    let last: LogCursor | null = null;
    let more = false;
    const index = db.transaction(storeName).objectStore(storeName).index(timeIndex);
    // 'prev' walks newest first; entries sharing a time come in descending key
    // order, so the cursor's own time and key mark where the last page ended.
    await walk(index.openCursor(bound(lo, hi), 'prev'), (cursor) => {
      const time = cursor.key as number;
      const key = cursor.primaryKey as number;
      if (before && time === before.time && key >= before.key) return true;
      if (entries.length >= limit) {
        more = true;
        return false;
      }
      entries.push(cursor.value as LogEntry);
      last = { time, key };
      return true;
    });
    return { entries, next: more ? last : null };
  }

  async oldest(): Promise<LogEntry | undefined> {
    const db = await this.open();
    if (!db) return undefined;
    let found: LogEntry | undefined;
    await walk(db.transaction(storeName).objectStore(storeName).index(timeIndex).openCursor(), (cursor) => {
      found = cursor.value as LogEntry;
      return false;
    });
    return found;
  }

  async count(): Promise<number> {
    const db = await this.open();
    return db ? request(db.transaction(storeName).objectStore(storeName).count()) : 0;
  }

  async clear(): Promise<void> {
    this.buffer = [];
    if (this.flushTimer !== null) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    const db = await this.open();
    if (!db) return;
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).clear();
    await committed(tx);
    this.saved = 0;
  }

  async importEntries(entries: LogEntry[]): Promise<void> {
    const db = await this.open();
    if (!db) throw new Error('log database unavailable');
    await this.write(db, entries);
  }
}
