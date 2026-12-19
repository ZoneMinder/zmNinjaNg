# Timeline & Heatmap

The Timeline view shows events over time and lets you jump to specific time periods.

## Timeline

```{figure} ../_static/img/screens/timeline/page.jpg
:align: right
:width: 240px
:alt: Timeline on a phone, with category chips, the toolbar and one row per monitor with event bars

The Timeline on a phone
```

Events are drawn as colored bars on a horizontal time axis. Each monitor gets its own row.

- **Zoom** in and out to view different time spans (hours, days, weeks)
- **Pan** left and right to move through time
- **Tap an event bar** to jump to that event's detail view

```{figure} ../_static/img/screens/timeline/toolbar.jpg
:align: center
:width: 348px
:alt: The timeline toolbar, with scroll pad, zoom in, zoom out, brush, alarm markers, live, center, go to now and help buttons

The timeline toolbar
```

The canvas owns touch gestures for panning and zooming, so a swipe over it moves
through time rather than scrolling the page, and it grows one row per monitor, so
on a tablet there can be nothing left to swipe. The up/down arrows in the toolbar
put a column of scroll buttons on the right edge: jump to the top, up one screen,
down one screen, and jump to the bottom. The choice is remembered for that
server.

The siren button turns alarm markers on and off. While it's on (the default),
each event bar gets a tick at every moment ZoneMinder scored a frame above 0,
and a higher score draws a stronger tick. That matters most with continuous
recording, where back-to-back events fill the whole row and the bars alone
don't show when motion happened. So while the markers are on, Continuous events
are drawn faded and their ticks in the monitor's colour, and only the alarms
stand out. Other events keep their colour and get dark ticks. On a busy server
the markers fill in over a few seconds, newest events first. Turn it off and the app stops asking
ZoneMinder for the alarm frames, which saves a request per refresh on a busy
server. The choice is remembered for that server.

The eye button at the start of each row hides that monitor. The row collapses
straight away and the rows below slide up. It's the same as unticking the
monitor in the **Monitors** filter below, which is where you bring it back.

In a {doc}`profiles` group, each monitor's row carries a chip naming its
server, and the rows run one server after another. The stacking button in the
header (the layers icon) names each server once, on its first row, with a rule
where the next server starts. The events stay on one shared time axis. The
button shares its on/off state with the one on Events and the Dashboard.

## Filtering

```{figure} ../_static/img/screens/timeline/filters.jpg
:align: center
:width: 360px
:alt: The Timeline Filters panel with start and end dates, a monitor picker, Event Cause, Only Detected Objects, quick ranges and a Clear button

The Timeline Filters panel
```

Open the **Filters** panel at the top of the page to narrow what the timeline shows. Filter selections are saved per profile. **Clear**, on the panel's header row next to **Filters**, turns every filter off and goes back to the last 24 hours. The **X** after the quick range buttons clears only the date range, and keeps your monitor and cause choices.

- **Date range** and **Monitors**: limit events to a time window and to specific cameras. **All** in the monitor picker means no monitor filter, and unticking it selects no monitors, as on Events.
- **Detected objects only**: show only events whose notes contain object-detection results.
- **Event Cause**: filter by why ZoneMinder recorded the event.
  - **All Causes**: no filtering (default).
  - **Motion Detected**: events with motion activity. On cameras set to continuous recording (Mocord/Record), every event has the cause "Continuous", but ZoneMinder writes `Motion: <zones>` into the event Notes whenever motion occurs. This option matches that note, so motion events still surface on continuous setups.
  - **Continuous**, **Signal**, **Forced**: match the ZoneMinder event cause directly.

When an Event Cause is selected, the timeline fetches each monitor separately so one busy camera does not use up the whole result budget.

## Heatmap

The heatmap shows event density over time as a colored grid. Darker colors indicate more events during that period, useful for spotting busy hours, quiet periods, and recurring activity.

## Live Mode

Tap the **Live** button (radio icon) in the toolbar to enable live mode. When active:

- New events appear on the timeline as they happen, without waiting for a full refresh
- The view auto-scrolls to keep the current time visible
- Newly arrived events pulse with a yellow halo for 5 seconds so you can spot them instantly

Live mode uses WebSocket notifications when enabled, or falls back to polling.

## Refresh

The Timeline does not reload on its own by default. To have it reload while it is open, set **Auto-refresh** in Settings > Events and Playback (see {doc}`settings`). It is 0 (off) by default.

Live mode keeps the view at now. With notifications on, new events arrive over the notification connection. With notifications off, live mode polls the server instead:

- **Normal bandwidth**: Every 60 seconds
- **Low bandwidth**: Every 120 seconds

You can also pull to refresh manually on mobile.
