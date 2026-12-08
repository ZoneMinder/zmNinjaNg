# Logs date and time range filter

## What the user gets

The Logs page gets a date and time range next to the level and component
filters. It works on both log sources:

- App logs (zmNinjaNg's own, kept in memory) are filtered on the page by
  each entry's timestamp.
- Server logs (ZoneMinder's Logs table) are fetched for that window. The
  Server tab today fetches only the latest 100 rows, so filtering those on
  the page would show nothing for any window older than them. With a range
  set, `getZMLogs` sends it to the server as `TimeKey` filter segments, the
  same `/logs/index/<segment>/<segment>.json` form the component filter
  already uses, and still asks for at most 100 rows, newest first
  (`sort=TimeKey`, `direction=desc`).

Refs #627.

With no range set, both tabs behave as they do now.

## Controls

The same pieces the Events filter uses: `QuickDateRangeButtons` for the
common windows and two `DateTimeField`s for a custom start and end, plus a
clear control that removes the range. The range is page state, not a
setting, and it is shared by the two tabs. Labels go through the locale
files in every language.

## Edge cases

- Start only, or end only: an open-ended range on that side.
- Start after end: nothing is fetched or shown, and the fields say why.
- `TimeKey` is a decimal Unix time in seconds; app log entries carry a
  millisecond `rawTimestamp`. Both compare against the range in the user's
  local time, as the pickers show it.

## Out of scope

Paging past 100 server rows, and saving the range between visits.

## Checks

- Unit: `getZMLogs` builds the `TimeKey` segments (and combines them with a
  component filter); the page filters app logs by range.
- e2e: a Logs scenario that sets a range and sees only entries inside it.
- User guide: `docs/user-guide/logs.md` describes the range.
