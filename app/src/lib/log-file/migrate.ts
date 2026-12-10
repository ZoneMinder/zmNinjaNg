/**
 * One-time import of the NDJSON log file the iOS and Android builds kept
 * before the IndexedDB store (refs #627). Desktop never shipped a file.
 *
 * The file is deleted only after the import transaction commits. If the read
 * or the write fails, the file stays and the import runs again next start.
 */
import { Platform } from '../platform';
import { LOG_STORE, STORAGE_KEYS } from '../zmninja-ng-constants';
import type { LogEntry } from '../../stores/logs';
import type { LogFileStore } from './types';

export async function importLegacyLogFile(store: LogFileStore): Promise<void> {
  if (!Platform.isNative || localStorage.getItem(STORAGE_KEYS.logFileImported)) return;
  const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
  const file = { path: LOG_STORE.legacyFileName, directory: Directory.Data };

  let text: string;
  try {
    const res = await Filesystem.readFile({ ...file, encoding: Encoding.UTF8 });
    text = typeof res.data === 'string' ? res.data : '';
  } catch {
    // No file (a fresh install), or unreadable this time: try again next start.
    return;
  }

  const entries: LogEntry[] = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    try {
      entries.push(JSON.parse(line) as LogEntry);
    } catch {
      // Skip a malformed line (a write cut short).
    }
  }

  try {
    await store.importEntries(entries);
  } catch (err) {
    // Best-effort. Don't recurse through the logger.
    console.warn('[log-file] import failed, keeping the old file', err);
    return;
  }
  // Flagged before the delete: if the delete fails, the entries are already
  // saved, and importing the file again would save them twice.
  localStorage.setItem(STORAGE_KEYS.logFileImported, '1');
  try {
    await Filesystem.deleteFile(file);
  } catch {
    // Left on disk; nothing reads it any more.
  }
}
