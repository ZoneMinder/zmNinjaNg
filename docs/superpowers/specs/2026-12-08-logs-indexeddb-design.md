# App logs in IndexedDB

Refs #627. Replaces the NDJSON log files in the same PR (#628).

## Why

The App tab's date range needs to reach back further than the 1,000-entry
memory buffer. The mobile NDJSON file holds 10,000 entries, desktop had no
file until #628, and the page reads a whole file to filter one range. The
maintainer wants one store on every platform and a user-set cap that
defaults to 100,000 entries.

## Store

One IndexedDB database, `zmninja-ng-logs`, in the renderer. IndexedDB runs
in every webview the app ships (Electron, iOS WKWebView, Android WebView,
and web), so there is one implementation and no native module.

- Object store `entries`, auto-increment key, holding the `LogEntry` the
  logger already builds (redacted before it reaches any store). An index on
  `rawTimestamp` serves range queries and pruning.
- Writes are buffered and written in one transaction per flush, on the
  existing `LOG_FILE_FLUSH_INTERVAL_MS` timer and on `beforeunload` /
  `visibilitychange`, as the file stores do today.
- After a flush pushes the count past the cap, the oldest entries are
  deleted down to the cap, walking the `rawTimestamp` index.
- If IndexedDB can't open (private browsing, quota, an old webview), the
  store falls back to memory only and says so in the Logs status line. No
  error reaches the user otherwise.
- It replaces `CapacitorLogFileStore` and the Electron `logfile:*` IPC added
  earlier on this branch. The `LogFileStore` interface changes to what the
  page needs: append, flush, a newest-first page query with an optional
  range and a "before this key" cursor, the oldest entry, count, and clear.
- Plain IndexedDB with a small promise wrapper. `idb` is only a transitive
  dependency and is not added. `fake-indexeddb` is added as a dev
  dependency so tests run against a real IndexedDB implementation.

## Migration

On first start with the new store, on iOS and Android, the app reads the old
`zmninja-ng.log` NDJSON file from `Directory.Data`, writes its entries into
the database in one transaction, and deletes the file only after that
transaction commits. A malformed line is skipped. If the import fails, the
file stays and the import runs again on the next start. A flag in
`localStorage` (under `STORAGE_KEYS`) records a finished import. The
Electron file never shipped (it exists only on this branch), so desktop has
nothing to migrate.

## The cap setting

"Saved log entries" in Settings > General, next to the log level, component
levels, and redaction rows. Default 100,000, clamped to 1,000 - 1,000,000.
It is a device setting, not a profile one, because one log database is
shared by every profile on the device. It follows the "Show developer
notices" row: its own small persisted store in `localStorage` under
`STORAGE_KEYS`, read by the log store. Lowering it prunes on the next flush.
All locales updated.

## Logs page

- The live view with no range set keeps reading the in-memory buffer
  (1,000 newest entries), so new lines still appear as they're logged.
- With a range set, or when the user taps "Load more" past the buffer, the
  App tab queries the database newest first, 500 entries a page, with a
  "Load more" button for the next page, the same pattern as the ZM tab.
  The list is not virtualized: two earlier attempts with
  `@tanstack/react-virtual` failed (domain-context.md), and paging keeps the
  DOM small instead.
- Level and component filters apply to the fetched page. The empty state
  for a range with no matches names the oldest saved entry.
- Save (desktop, web) and Share (mobile) export the entries in the current
  range, or all saved entries with no range, as text. Share writes that text
  to a temporary file in `Directory.Cache` first.
- Clear empties the database and the memory buffer.

## Out of scope

Searching message text, and syncing logs between devices.

## Checks

- Store tests against `fake-indexeddb`: buffered flush, pruning to the cap,
  range and cursor queries, oldest entry, clear, memory fallback when open
  fails.
- Migration tests: imports then deletes the file, keeps the file when the
  write fails, skips malformed lines, runs once.
- Settings test for the new row and its clamp.
- Logs page tests: range query, Load more paging, empty state, Clear.
- e2e on web: a range and Load more on the App tab.
- User guide (`logs.md`, `settings.md`) and the developer guide section on
  log storage.
