# Server

The Server page shows the health and configuration of your ZoneMinder server, or of every server in a multi-server cluster. Open it from the sidebar. The refresh button at the top reloads all metrics at once. Only the running status refreshes by itself, every 30 seconds, or every 60 in low [Bandwidth Mode](settings.md#bandwidth-mode); the other metrics stay as loaded until you press refresh or reopen the page.

## Version information

```{figure} ../_static/img/screens/server/page.jpg
:align: right
:width: 240px
:alt: The Server page on a phone, showing version information, load, CPU, storage and swap cards

The Server page
```

- **ZoneMinder version**: the server's ZM release.
- **API version**: the version of the ZoneMinder API the app is talking to.
- **Timezone**: the server's configured timezone, used to align event times correctly.

## Server stats

```{figure} ../_static/img/screens/server/stats.jpg
:align: center
:width: 360px
:alt: Load average, CPU load, storage, swap and server status cards

The stats cards on the Server page
```

The cards under the version information show the same figures as the stats bar at the top of ZoneMinder's web console, calculated the same way. The console describes the server it runs on. The app uses the server in the Servers list whose hostname matches the profile's API URL, or the single server when the install has only one.

- **Load average**: the server's CPU load average. Sustained high load can cause dropped frames or slow event recording.
- **CPU load**: the share of CPU time in use.
- **Storage**: shown when the install has one enabled storage area. It gives the percentage of the area's disk in use, used and total space, the number of events stored there with the space they take, and the area's path. The percentage turns orange above 95% and red above 98%. With several areas, the page lists them under [Storage areas](#storage-areas) instead.
- **Swap**: the percentage of swap in use, with used and total space. It turns orange above 90% and red above 95%. The card is hidden when the server has no swap.
- **Free/Total Memory**: on a single-server install, free memory, then total, from the server's row in Options then Servers. Red when less than a tenth is free.

ZoneMinder's `zmstats` process records the load, CPU and swap figures about once a minute. When that server has no recent record, or no server's hostname matches the profile, the page shows the live load average of the server answering the API and hides CPU load and swap. An account without System view permission sees no load average, as in the console. The console's database connection figure is not available through the API, so the page leaves it out. Neither is its memory figure, so the memory card reads the Servers row instead, and is missing when the install has none.

## Status

Shows whether the ZoneMinder capture daemon is running or stopped. When the install has one row in Options then Servers, the card also shows that server's hostname and which of `zmstats`, `zmaudit`, `zmtrigger` and `zmeventnotificationNg` it runs, each highlighted when on. In a multi-server cluster this card is hidden and the Servers list below shows each server instead.

## Servers

Shown only in a multi-server cluster. It lists every server with its status, the services above, and the same per-server figures as Options then Servers in ZoneMinder's console:

- **CPU load**: the load average, in red above 5.
- **Free/total memory**: free memory, then total. Red when less than a tenth is free.
- **Free/total swap**: free swap, then total. Red when less than a tenth is free.

ZoneMinder updates these figures only while the server's `zmstats` runs, so a server marked NotRunning may show old values.

## Storage areas

Shown when the install has more than one enabled storage area. With one, the Storage card under [Server stats](#server-stats) shows that area instead.

Each enabled storage area is listed the way ZoneMinder's Options then Storage table shows it:

- Its name and filesystem path
- Disk usage as a percentage, then used and total space, for example `70% 69.38 GB of 97.87 GB`. Used space counts what the filesystem reserves for root (5% on ext4 by default), so a disk that holds few events can still show a few percent used. The percentage is rounded down, as in that table, so it can read one lower than the console's header bar, which rounds to the nearest.
- The number of events stored there and the space ZoneMinder says they take, for example `132 using 1.45 GB`. ZoneMinder keeps that space as a running total rather than measuring it each time, so it can drift, even below zero. The page shows a negative total too, in MB or GB where ZoneMinder prints the raw byte count. Running `zmaudit.pl`, or turning on `ZM_RUN_AUDIT` in ZoneMinder's options, resets it to the real sum.
- The server it belongs to (in multi-server setups)

The usage line turns orange above 95% and red above 98%, as the console's header bar does.

## Account permissions

```{figure} ../_static/img/screens/server/permissions.jpg
:align: center
:width: 360px
:alt: Account permissions card listing System, Monitors, Stream, Events, Control and Groups levels

The Account permissions card
```

Lists what the ZoneMinder account this profile signs in as is allowed to do: its System, Monitors, Stream, Events, Control and Groups levels. These come from the account's own ZoneMinder user record, and only an administrator can change them, in Options then Users in the ZoneMinder web console.

Where a level reads "Not determined", the app could not read it. ZoneMinder only lets an account read its own permissions when it has at least System View, so an account below that is told what is known about it, which is that it has no system access.

These levels explain what the rest of the app does or does not offer you. See [What your account can do](#what-your-account-can-do) below.

## ZoneMinder control

```{figure} ../_static/img/screens/server/zm-control.jpg
:align: center
:width: 360px
:alt: ZoneMinder Control card with the current state, a state picker and an Apply button

The ZoneMinder Control card
```

Shows the current ZoneMinder run state and lets you apply a different one. Changing the run state takes effect on the server, so you can switch between configured states (for example a "Home" or "Away" state) without opening the ZoneMinder web console.

Applying a state needs System: Edit. Without it the Apply button is greyed; tap or hover it and it says which permission is missing. Below System: View the whole card is hidden, because ZoneMinder will not list the states at all.

## What your account can do

A restricted ZoneMinder account can use the app, and the app tries to say so rather than appearing broken. What changes:

- **Camera settings**: without System: Edit, the gear on a monitor opens a read-only panel. The app's own per-monitor settings stay usable there, including "Always use ZMS" and the Go2RTC override, along with resolution, colours and linked monitors. The camera's source address, username and password are not shown.
- **Live video**: Stream is a separate permission from Monitors. An account that can list a camera but not stream it sees a message in place of the video instead of a picture that never loads.
- **PTZ**: the pan, tilt and zoom pad needs the Control permission. Without it the pad is not shown, even for a camera that supports it.
- **Events**: archiving and deleting need Events: Edit. Those buttons stay visible but greyed, and say what is missing when you tap, hover or hold them.
- **Logs**: the Logs page needs System: View. Without it the entry is not in the sidebar.
- **Groups**: the group filter needs the Groups permission, which is separate from monitor access.

If a camera or event list is empty, check the matching permission here before assuming the server has nothing to show.

## Multi-server clusters

zmNinjaNg detects multi-server setups automatically through the `/servers.json` endpoint; single-server setups are unaffected. Each monitor is mapped to its own server for streaming, daemon checks, and event images, and every request routes to the correct server. See [Multi-Server](settings.md#multi-server) in Settings for how streaming URLs are routed across servers.
