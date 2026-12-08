# Logs date and time range filter

Refs #627.

## What the user gets

The Logs page's App tab gets a date and time range next to the level and
component filters. App logs (zmNinjaNg's own, kept in memory) are filtered on
the page by each entry's timestamp. With no range set, the tab behaves as it
does now.

The ZM tab has no range. ZoneMinder's `/logs` API ignores filter segments
(checked on demo.zoneminder.com, 1.39.41: `TimeKey >=:`, `Component:` and
`Level:` all return every row) and returns the oldest rows first. Only `sort`,
`direction`, `limit` and `page` apply. So the ZM tab asks for
`sort=TimeKey&direction=desc`, shows the newest 100 rows, and a Load more
button at the end of the list fetches the next page while the server reports
`nextPage`. Pages count from the newest row, so rows written between clicks
shift the next page back over rows already listed; appended rows whose `Id` is
already shown are dropped.

## Range searches the log file

The memory buffer keeps the newest 1,000 entries and is empty after a reload,
so a range older than a few minutes found nothing. When a range is set and
`getLogFile().capabilities.available`, the App tab filters the file's entries
instead: `useLogRangeSource` flushes the store, reads the file, and re-reads
when the range changes or the memory buffer empties (Clear, or startup before
hydration). With no range, or on web, the page filters memory as before.

Desktop gets a file for this: `ElectronLogFileStore`, selected when the preload
bridge `window.electronLogFile` exists. The main process owns the file at the
fixed path `<userData>/zmninja-ng.log` (IPC `logfile:append|read|truncate|path`),
validates that `append` gets an array of single-line strings, and rotates to the
newest 5,000 entries past 10,000. Entries are redacted by the logger before they
reach any store.

When a range matches nothing, the empty state says how far back the searched
entries go: "No entries in this range. The oldest entry is from {date}." The
date is the oldest entry in whichever source was searched.

## Controls

The same pieces the Events filter uses: `QuickDateRangeButtons` for the
common windows and two `DateTimeField`s for a custom start and end, plus a
clear control that removes the range. The range is page state, not a
setting. Labels go through the locale files in every language.

## Edge cases

- Start only, or end only: an open-ended range on that side.
- Start after end: nothing is shown, and the page says why.
- Ranges compare in the user's local time, as the pickers show it.

## Out of scope

A time range on the ZM tab, and saving the range between visits.

## Checks

- Unit: `ElectronLogFileStore` against a fake bridge; the main-process
  handlers (validation, fixed path, rotation); the page reads the file for a
  range and words the empty state; `getZMLogs` asks for newest first; the page filters app logs by
  range, hides the range on the ZM tab, appends the next ZM page, and drops
  overlapping rows.
- e2e: a Logs scenario that sets a range, and one that checks the ZM tab's
  order and Load more.
- User guide: `docs/user-guide/logs.md`.
