// app/src/lib/log-file/types.ts
import type { LogEntry } from '../../stores/logs';

/** Where a page stopped: the next page starts with the entry after this one.
 *  `time` is the entry's rawTimestamp, `key` its database key. */
export interface LogCursor {
  time: number;
  key: number;
}

export interface LogQuery {
  /** Epoch ms, inclusive. NaN or undefined leaves that end open. */
  startMs?: number;
  endMs?: number;
  /** Continue after this entry (the previous page's `next`). */
  before?: LogCursor;
  /** Entries per page. All matching entries when undefined. */
  limit?: number;
}

export interface LogPage {
  /** Newest first. */
  entries: LogEntry[];
  /** Cursor for the next page; null when this page holds the oldest match. */
  next: LogCursor | null;
}

/** The saved app log (refs #627). One IndexedDB database on every platform. */
export interface LogFileStore {
  /** True once the database is open. False before that, and for good when it
   *  can't open: then nothing is saved and the Logs page lists only the
   *  in-memory buffer. */
  readonly available: boolean;

  /** Opens the database. Resolves either way; check `available` after. */
  initialize(): Promise<void>;

  /** Fire-and-forget. Buffered; written on a timer or a lifecycle flush. */
  append(entry: LogEntry): void;

  /** Write buffered entries now, then prune to the cap. */
  flush(): Promise<void>;

  /** Newest-first page of saved entries, optionally inside a range. */
  query(query: LogQuery): Promise<LogPage>;

  /** The oldest saved entry. */
  oldest(): Promise<LogEntry | undefined>;

  count(): Promise<number>;

  /** Delete every saved entry and anything still buffered. */
  clear(): Promise<void>;

  /** Write entries in one transaction. Resolves only after it commits;
   *  rejects when the database is unavailable or the transaction fails. */
  importEntries(entries: LogEntry[]): Promise<void>;
}
