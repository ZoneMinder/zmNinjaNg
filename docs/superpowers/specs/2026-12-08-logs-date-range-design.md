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

## Range searches the saved log

The memory buffer keeps the newest 1,000 entries and is empty after a reload,
so a range older than a few minutes found nothing. When a range is set and the
saved log is available, the App tab queries it instead, a page at a time. The
saved log is IndexedDB on every platform; see
`2026-12-08-logs-indexeddb-design.md`, which replaced the log files this
section first described.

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

- Unit: the page queries the saved log for a range and words the empty state; `getZMLogs` asks for newest first; the page filters app logs by
  range, hides the range on the ZM tab, appends the next ZM page, and drops
  overlapping rows.
- e2e: a Logs scenario that sets a range, and one that checks the ZM tab's
  order and Load more.
- User guide: `docs/user-guide/logs.md`.
