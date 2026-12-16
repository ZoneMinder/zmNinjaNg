# Monitors

The Monitors screen lists all cameras configured on your ZoneMinder server. Each monitor is shown as a card with a live snapshot and status.

## Monitor Cards

```{figure} ../_static/img/screens/monitors/list.jpg
:align: right
:width: 240px
:alt: The Monitors screen on a phone: a Groups selector and toolbar above a list of four monitor cards, each with a live thumbnail, name, status dot, frame rate and Events, Settings and download buttons

The Monitors screen
```

Each card shows:

- **Live snapshot** - A periodically refreshed image from the camera
- **Monitor name** - The name configured in ZoneMinder
- **Function** - The current monitoring mode (Monitor, Modect, Record, etc.)
- **Status** - Whether the monitor is online, in alarm, or offline
- **Event count** - Number of recent events

```{figure} ../_static/img/screens/monitors/card.jpg
:align: center
:width: 360px
:alt: One monitor card with its thumbnail, name, ID chip, frame rate, resolution and the Events, Settings and download buttons

A monitor card
```

Tap a card to open the [Monitor Detail](#monitor-detail) view.

On desktop, hovering a monitor card for a moment opens a larger live preview next to the card, sized to about 70% of the window. The preview uses its own streaming connection that is opened when the preview appears and closed the moment your cursor leaves. The underlying card remains clickable while the preview is visible.

```{figure} ../_static/img/screens/monitors/hover-preview.jpg
:align: center
:width: 100%
:alt: The Monitors screen on desktop with a large live preview of Monitor-45 open over its card

The live preview that opens when you hover a card on desktop
```

### Paging a long list

A browser opens only six connections to one server, so on a long list most
cards queue behind the six at the top and stay blank while they wait.
**Monitors per page** in {doc}`settings` shows a fixed number of monitors at a
time, with arrows in the toolbar to step through the rest; the cards on other
pages are not built, so nothing competes with the ones in front of you. It
applies to both the list and the grid layout, and to the {doc}`montage` as
well.

It is off by default, which means one page holding every monitor. The arrows
appear only when there is a second page, and the count beside the screen's
title always describes every camera in view of the current filter, not just the
page you are on.

## Filtering Monitors

Use the **Groups** selector at the top of the screen to filter by ZoneMinder monitor group. The selection persists across navigation within the same session.

To remove a monitor from this list (and from the Events and Timeline views) for the current profile, hide it from the **Hidden Monitors** section in {doc}`settings`.

## Monitor Detail

```{figure} ../_static/img/screens/monitors/detail.jpg
:align: right
:width: 240px
:alt: The Monitor Detail screen on a phone: back arrow, previous and next arrows around the monitor name, a live view with zoom buttons, a download and zones button below it, then recent events and monitor controls

Monitor Detail
```

The detail view for a single monitor includes:

### Live View

A continuous live stream from the camera. The Monitor Detail page always streams, the global *Streaming Mode* setting (Streaming/Snapshot) does not apply here. The connection is closed (`CMD_QUIT` sent to ZoneMinder) when you leave the page.

The actual transport depends on your server:

- **Go2RTC streaming**: used when Go2RTC is configured on your server and enabled for the monitor. The app tries WebRTC, MSE, and HLS in parallel and uses whichever produces video first.
  - WebRTC (lowest latency)
  - MSE (Media Source Extensions)
  - HLS (HTTP Live Streaming)
- **MJPEG streaming**: used when Go2RTC is disabled, unsupported, or fails. Continuous Motion JPEG via ZoneMinder's ZMS.

If Go2RTC connects but no video frames appear within 8 seconds, the app automatically falls back to MJPEG. Monitors that fail Go2RTC are cached for 5 minutes before the app retries Go2RTC on them.

```{figure} ../_static/img/screens/monitors/info-popover.jpg
:align: right
:width: 256px
:alt: The monitor info popover listing Capturing, Analysing, Recording, Decoding, Resolution and Max FPS for Monitor-45

The info popover for a monitor
```

The small info button next to each monitor's name, on the Monitors page and at the top of Monitor Detail, opens the monitor's capture settings with their names: Capturing, Analysing, Recording and Decoding on ZoneMinder 1.38 and later, or Function on older servers, plus the resolution and frame-rate cap. Hover it with a mouse or tap it on a phone. In the Montage the same popover is under **Monitor details** in a tile's ⋮ menu. The Decoding value is also listed read-only on the Capture tab of the monitor's Settings dialog; what On demand decoding means for snapshot tiles is under Streaming Mode in {doc}`settings`.

How a feed fills its tile (**Fit whole image** or **Crop to fill**) and **Analysis frames** live in the ⋮ menu at the end of the toolbar, on both the Monitors and Monitor Detail screens. The protocol label (enabled in {doc}`settings`) shows which streaming protocol is active on each feed. The Monitor Detail page also shows native video controls (play, pause, volume) for Go2RTC streams.

The maximize button on the Monitor Detail toolbar fills the screen with the feed and hides everything else except the monitor's name and a translucent close button (X) in the top corner, which brings the page back. Both buttons change only the monitor you are looking at, until you leave the page.

```{figure} ../_static/img/screens/monitors/fullscreen.jpg
:align: right
:width: 240px
:alt: A monitor in fullscreen on a phone: the monitor name in the top left corner, and the exit fullscreen and close buttons in the top right corner

A monitor opened in fullscreen by a setting
```

To have one monitor open maximized every time, turn on **Open in fullscreen** in its Settings dialog (Video tab). To open every monitor maximized, turn on **Open live view in fullscreen** in {doc}`settings` instead. When one of these settings opened the fullscreen view, the close button goes back to the page you opened the monitor from, such as the Montage. The button with two inward arrows beside it leaves fullscreen and shows the Monitor Detail page, with its PTZ controls, recent events and monitor controls.

On a phone or tablet, turning the device to landscape also fills the screen for as long as it stays landscape, unless **Fullscreen when turned sideways** is off in {doc}`settings`. Leaving fullscreen while landscape keeps the normal view until the next rotation.

Go2RTC feeds in the Monitors list start muted. The speaker icon next to a monitor's name unmutes it, and the app remembers that choice per monitor until you mute it again. The Monitor Detail page's volume control shares the same memory, so unmuting there carries to the card and the montage tile and back.

On Monitor Detail, the arrows beside the monitor name, a sideways swipe, and the left and right arrow keys (when the view is not zoomed in) step to the previous or next monitor. In TV mode the arrow keys keep moving focus, so use the arrows beside the name. Stepping follows the group picked on the Monitors page and passes over monitors that are not capturing when **Skip offline monitors** is on. Stepping past the last monitor goes to the first, and stepping back from the first goes to the last. A short message in the middle of the video says when that happens.

For tile views (Monitors list, Montage, Dashboard widgets), the *Streaming Mode* setting does apply, see {doc}`settings` for details.

### Camera PTZ Controls

When ZoneMinder provides a PTZ control profile for the camera, its controls
appear below the live view. Wake, Sleep, Reset, and Reboot are shown only when
that profile advertises the corresponding capability. Reboot asks you to
confirm first. These commands operate the camera; Reset is different from the digital zoom reset described below.

#### Scroll Pad

The live view is a zoom and pan surface, so a swipe over it zooms or pans rather
than scrolling the page. On a tablet that leaves little to drag, with the status,
zones, and recent events below the fold.

The up/down arrows in the header put four buttons on the right edge: jump to the
top, up one screen, down one screen, and jump to the bottom. They are the same
buttons montage edit mode uses.

The choice is remembered for that server, and applies wherever the pad can
appear, so a tablet needs telling once rather than on every visit.

#### Digital Zoom and Pan

The zoom controls in the corner of the live view zoom into the streamed image (this is digital zoom in the app, not camera PTZ). You can also zoom with the mouse:

- **Scroll wheel**: scroll up over the image to zoom in around the cursor, scroll down to zoom out (desktop).

Once zoomed in, you can pan the view in several ways:

- **On-screen arrows**: the directional buttons that appear next to the zoom controls when zoomed.
- **Keyboard arrow keys**: pan the zoomed view (desktop). Arrow keys only pan while zoomed in. At normal zoom, left and right step to the previous or next monitor.
- **Mouse drag**: click and drag the image to move it. The pointer shows a grab cursor when the view is zoomed.
- **Touch**: pinch to zoom, then drag with one finger to pan. Until you zoom
  in, dragging up and down over the image scrolls the page instead, so a phone
  or tablet does not need a clear strip beside the video to scroll from.

Press the reset button to return to the full, unzoomed image.

Zoom has no upper limit, and the live view fetches the detail to go with it.
MJPEG streams are normally scaled down before they leave ZoneMinder (**Stream
scale** under Live Streaming in {doc}`settings`, 50% by default). As soon as
you zoom in, the app asks for the monitor's full-size frames instead, and goes
back to your usual scale when you reset the zoom. The last frame stays on
screen while the new stream connects, so the switch is invisible unless the
replacement takes more than a few seconds, at which point the tile says it is
connecting rather than keep showing an old picture.

Cameras streaming through Go2RTC already arrive at their own resolution, so
nothing changes there. Recorded video is unscaled too, so zooming into an event
needs no such switch.

#### Per-Monitor Override

You can force MJPEG for individual monitors via the monitor's Settings dialog (Video tab). When Go2RTC is enabled for a monitor, a toggle appears to turn it off for that monitor only. See {doc}`settings` for details.

#### Always Use ZMS For Events

Some cameras record events in a video container the app cannot play. Opening one of those events loads the video, fails, shows an error, and only then switches to ZMS playback, every time.

The **Always use ZMS for events** toggle at the top of the Video tab in the monitor's Settings dialog skips that. Every event for the monitor plays through ZMS straight away, with no failed load and no error message. The toggle applies as soon as you flip it; you do not need to press Save. It is stored in the app for the current profile and changes nothing on the ZoneMinder server.

#### Show Zones

```{figure} ../_static/img/screens/monitors/detail-zones.jpg
:align: right
:width: 240px
:alt: Monitor-45 with the zone overlay on: green semi-transparent polygons over the water and the bridge, and an Active label in the corner

Zones drawn over the live view
```

The Layers button in the live view toolbar toggles the zone overlay. When active, each detection zone is drawn as a semi-transparent polygon colored by its type: Active (green), Inclusive (blue), Exclusive (red), Preclusive (amber), Inactive (gray), Privacy (purple). A legend in the bottom-left of the player lists the types present on that monitor. Hovering a zone shows its name and type. Inactive zones appear gray.

#### Analysis Frames

The scan button in the toolbar switches the live feed from the captured image to ZoneMinder's analysis image, which draws the motion overlay the analysis daemon produces: the changed pixels it scored and the zones that fired. It is the quickest way to see whether a monitor's zones and sensitivity are set the way you meant.

The same button sits on Montage, the Monitors page, and Live Activity, and all four share one setting, so turning it on in one view turns it on in the others. The app remembers it per profile and applies it again to each stream it opens, including after a reconnect.

Three things to expect. It works on MJPEG streams only, so a monitor served over Go2RTC keeps showing the normal picture. It needs Streaming Mode set to Live; in snapshot mode the button is disabled, because ZoneMinder serves single images straight from the capture buffer and never draws the overlay on them. And a monitor whose Analysing setting is None, or one watching a still scene, looks no different, since the overlay only exists on frames where something actually moved.

### PTZ Controls

If the monitor has PTZ (Pan-Tilt-Zoom) configured in ZoneMinder, directional controls appear below the live view. Use these to pan, tilt, and zoom the camera.

The pad shows only the directions the camera's control definition claims. A mount that pans but cannot tilt gets the left and right arrows without up and down, and the diagonals need both axes, so the arrows you see are the ones the camera will act on.

### Recent Events

```{figure} ../_static/img/screens/monitors/detail-recent.jpg
:align: center
:width: 360px
:alt: The Recent Events list on Monitor Detail, three events with thumbnails, times, durations and delete buttons

Recent Events on Monitor Detail
```

A list of recent events for this specific monitor, with thumbnails and timestamps. You can select and delete multiple events from this list the same way as on the main Events screen, see {doc}`events`.

### Monitor Info

Technical details about the monitor configuration (resolution, source type, function, etc.).

### Camera Credentials

The monitor's Settings dialog (Video tab) shows the camera's source path, and on ZoneMinder 1.38+ a separate username and password. On older servers the password has nowhere else to live, so it sits inside the source path itself as `rtsp://user:password@camera/stream`.

While **Disable log redaction** is off (the default), the app hides those passwords: the source path renders with the password segment replaced by dots, and the password field has no reveal button. The hostname, port, and stream path stay readable so you can still tell which camera you are looking at.

Both fields remain editable. Changing the camera's hostname while the password is masked keeps the stored password: the app puts the real value back when it saves, as long as you leave the dots alone. Type over the dots and what you typed becomes the new password.

To read a stored password, turn on **Disable Log Redaction** in Settings > General, then turn it off again when you are done. Note that ZoneMinder's API returns these credentials to any account that can view the monitor, so hiding them in the app is not a substitute for restricting who has an account on your server.

The dialog only offers these fields to an account with the System: Edit permission. Anything less opens a read-only panel instead, with the app's own per-monitor settings and a few read-only facts, and no camera address or credentials at all. See [What your account can do](server.md#what-your-account-can-do).

## Monitor Status Indicators

| Status | Meaning |
|--------|---------|
| Green | Monitor is online and functioning |
| Red | Monitor is in alarm state |
| Gray | Monitor is disabled or offline |
| Orange | Monitor is in an error state |

## Refresh Rate

Monitor snapshots refresh automatically. The interval depends on your bandwidth setting:

- **Normal mode**: Status every 20 seconds, snapshot image every 3 seconds
- **Low bandwidth mode**: Status every 40 seconds, snapshot image every 10 seconds

See {doc}`settings` to configure bandwidth mode.
