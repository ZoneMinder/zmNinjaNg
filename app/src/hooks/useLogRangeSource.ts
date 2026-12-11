/**
 * Which entries the Logs page's App tab lists (refs #627).
 *
 * With no range, the in-memory buffer (the newest LOGGING.maxLogEntries), so
 * new lines appear as they're logged. With a range set, or once the user taps
 * Load more past the buffer, the saved log is queried newest first, one
 * LOG_STORE.pageSize page at a time, and Load more fetches the next page.
 * Changing the range, the tab, or clearing the logs starts over. When the
 * saved log is unavailable, the memory buffer is all there is.
 */
import { useEffect, useState } from 'react';
import { getLogFile, type LogCursor } from '../lib/log-file';
import { LOG_STORE, LOGGING } from '../lib/zmninja-ng-constants';
import type { LogEntry } from '../stores/logs';

export function entryTime(entry: LogEntry): number {
  return entry.rawTimestamp ?? Date.parse(entry.timestamp);
}

interface SavedPages {
  /** The range and state these pages were fetched for. */
  key: string;
  entries: LogEntry[];
  next: LogCursor | null;
  oldestMs: number | undefined;
}

export function useLogRangeSource(memoryLogs: LogEntry[], enabled: boolean, startMs: number, endMs: number) {
  const store = getLogFile();
  const rangeActive = !Number.isNaN(startMs) || !Number.isNaN(endMs);
  // The memory buffer emptying (Clear) means the saved log changed too.
  const key = `${enabled}|${startMs}|${endMs}|${memoryLogs.length === 0}`;
  const [saved, setSaved] = useState<SavedPages | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const current = saved?.key === key ? saved : null;
  const querying = enabled && store.available && (rangeActive || current !== null);

  const fetchPage = async (base: LogEntry[], before: LogCursor | undefined, limit: number): Promise<SavedPages> => {
    // Entries logged in the last second are still buffered.
    await store.flush();
    const [page, oldest] = await Promise.all([store.query({ startMs, endMs, before, limit }), store.oldest()]);
    return { key, entries: [...base, ...page.entries], next: page.next, oldestMs: oldest && entryTime(oldest) };
  };

  useEffect(() => {
    if (!enabled || !rangeActive || !store.available) return;
    let cancelled = false;
    fetchPage([], undefined, LOG_STORE.pageSize)
      .then((pages) => { if (!cancelled) setSaved(pages); })
      .catch(() => { if (!cancelled) setSaved({ key, entries: [], next: null, oldestMs: undefined }); });
    return () => { cancelled = true; };
    // fetchPage closes over exactly what `key` encodes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, store.available]);

  const loadMore = () => {
    setLoadingMore(true);
    // Leaving the live view: one query covers what the buffer showed plus a page.
    const pages = current
      ? fetchPage(current.entries, current.next ?? undefined, LOG_STORE.pageSize)
      : fetchPage([], undefined, memoryLogs.length + LOG_STORE.pageSize);
    // A response for a range that has since changed carries the old key and
    // is ignored by the `current` check above.
    pages.then(setSaved, () => undefined).finally(() => setLoadingMore(false));
  };

  const loading = querying && current === null;
  const logs = querying ? (current?.entries ?? []) : memoryLogs;
  const hasMore = querying
    ? current?.next != null
    : enabled && store.available && memoryLogs.length >= LOGGING.maxLogEntries;
  const oldestMs = querying
    ? current?.oldestMs
    : memoryLogs.length > 0 ? memoryLogs.reduce((min, e) => Math.min(min, entryTime(e)), Infinity) : undefined;

  /** Every saved entry in the range (all of them with no range), newest
   *  first, for Save and Share; null when nothing is saved on this device. */
  const allSaved = async (): Promise<LogEntry[] | null> => {
    if (!store.available) return null;
    await store.flush();
    return (await store.query({ startMs, endMs })).entries;
  };

  return { logs, oldestMs, loading, hasMore, loadMore, loadingMore, allSaved };
}
