import { useLogStore } from '../../stores/logs';
import { LOGGING } from '../zmninja-ng-constants';
import { IndexedDbLogStore } from './indexeddb';
import { importLegacyLogFile } from './migrate';
import type { LogFileStore } from './types';

let instance: LogFileStore | null = null;

export function getLogFile(): LogFileStore {
  if (!instance) instance = new IndexedDbLogStore();
  return instance;
}

/** Test helper: resets the singleton. Do not call from production code. */
export function __resetLogFileForTests(replacement?: LogFileStore): void {
  instance = replacement ?? null;
}

export async function initializeLogFile(): Promise<void> {
  await getLogFile().initialize();
  await importLegacyLogFile(getLogFile());
}

/** Fills the memory buffer with the newest saved entries, so the Logs page
 *  lists the previous session's lines after a restart. */
export async function hydrateLogStoreFromFile(): Promise<void> {
  const store = getLogFile();
  await store.flush();
  const { entries } = await store.query({ limit: LOGGING.maxLogEntries });
  if (entries.length === 0) return;
  useLogStore.setState({ logs: entries });
}

export type { LogFileStore, LogCursor, LogPage, LogQuery } from './types';
