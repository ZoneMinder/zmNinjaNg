/**
 * Which entries the Logs page's App tab filters (refs #627).
 *
 * The in-memory store keeps the newest LOGGING.maxLogEntries and starts empty
 * on reload, so a range older than a few minutes finds nothing there. With a
 * range set and a log file available, the range searches the file instead (read
 * when the range changes). With no range, or on web, the memory buffer is used.
 */
import { useEffect, useState } from 'react';
import { getLogFile } from '../lib/log-file';
import type { LogEntry } from '../stores/logs';

export function entryTime(entry: LogEntry): number {
  return entry.rawTimestamp ?? Date.parse(entry.timestamp);
}

export function useLogRangeSource(memoryLogs: LogEntry[], rangeActive: boolean, range: string) {
  // The memory buffer emptying (Clear, or startup before hydration) also means
  // the file changed, so it re-reads too.
  const rangeKey = `${range}|${memoryLogs.length === 0}`;
  const fromFile = rangeActive && getLogFile().capabilities.available;
  const [loaded, setLoaded] = useState<{ key: string; entries: LogEntry[] } | null>(null);

  useEffect(() => {
    if (!fromFile) return;
    let cancelled = false;
    const file = getLogFile();
    (async () => {
      await file.flush();
      // The file is oldest-first; the page lists newest-first like the store.
      return (await file.readAll()).reverse();
    })()
      .catch(() => [] as LogEntry[])
      .then((entries) => { if (!cancelled) setLoaded({ key: rangeKey, entries }); });
    return () => { cancelled = true; };
  }, [fromFile, rangeKey]);

  const loading = fromFile && loaded?.key !== rangeKey;
  const logs = fromFile ? (loading ? [] : loaded!.entries) : memoryLogs;
  const oldestMs = logs.length > 0 ? logs.reduce((min, e) => Math.min(min, entryTime(e)), Infinity) : undefined;
  return { logs, oldestMs, loading };
}
