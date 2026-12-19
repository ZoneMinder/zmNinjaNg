# Montage

```{figure} ../_static/img/screens/montage/grid-desktop.jpg
:align: center
:width: 100%
:alt: The Montage on desktop: a toolbar with group filter, column count, Edit, fullscreen, refresh and more buttons above four live camera tiles in two columns

The Montage on desktop
```

The Montage view shows multiple camera feeds at once in a drag-and-drop grid.

On a computer, hovering a tile can open an enlarged live preview, the same one the monitor and event lists offer (long-press on mobile). It's off by default, since the tile is already streaming that camera and the preview opens a second connection for a bigger copy. Turn it on under Settings ▸ General ▸ Previews ▸ **Montage tiles**. Tiles don't preview while you're in Edit Mode.

## Toolbar

```{figure} ../_static/img/screens/montage/toolbar.jpg
:align: center
:width: 360px
:alt: The Montage toolbar on a phone: group filter, Layout, Edit Layout, Fullscreen, Refresh and the more menu

The Montage toolbar
```

The toolbar appears above the grid. You can hide or show it using the eye icon in the app header (desktop sidebar or mobile top bar). The toolbar contains:

- **Group filter**: narrow the grid to cameras in a specific ZoneMinder group
- **Layout**: set the number of columns (1 to 5, or **Custom**), apply or save a named layout, or start from a template (see [Templates](#templates))
- **Fit**: choose whether feeds crop to fill each cell (Cover) or scale to fit without cropping (Fit)
- **Refresh**: manually reload all feeds
- **Edit Layout**: enter edit mode to drag and resize cells
- **Fullscreen**: expand the grid to fill the entire screen
- **More (⋮) → Show monitors**: uncheck a camera to drop its tile from the grid, check it again to bring it back. Nothing changes on the server, and the choice survives a reload

```{figure} ../_static/img/screens/montage/menu.jpg
:align: right
:width: 162px
:alt: The Montage more menu with Fit whole image, Crop to fill, Analysis frames, Scroll buttons and Show monitors

The ⋮ menu
```

While aggregating, each entry in **Show monitors** names the server it comes
from, since two servers can have cameras with the same name. Hiding one
server's camera leaves the other server's camera of that name on screen.

While aggregating, the grid opens a limited number of tiles at once, since
each tile is a live connection and combining servers multiplies them. The
slots are shared out evenly between the servers in view, so every server is
represented rather than the first one filling the grid on its own. Past that
limit the remaining cameras collapse into an overflow notice above the grid
rather than opening more connections. Raise or lower the limit in
the group's performance section (for example **All Servers performance**) under Live Streaming in [Settings](settings.md#group-performance).

Every toolbar control works the same way while aggregating, including edit
mode, column presets and saved layouts. The arrangement is kept separately
from each profile's own, so rearranging the combined grid leaves each
server's single-profile layout alone. Tiles are tracked per server, so two
servers with a camera on the same ID keep separate cells.

## Templates

```{figure} ../_static/img/screens/montage/layout-menu.jpg
:align: right
:width: 240px
:alt: The Layout menu open on a phone: a Columns section with the column counts and Custom, Save layout, then a Templates section with a lock button and fourteen numbered template thumbnails

The Layout menu
```

The **Layout** menu ends with fourteen templates, each shown as a
numbered thumbnail of its shape: one or two large cells with smaller ones
around them. Picking one rearranges the grid in that shape, and from then on
it's an ordinary layout: you can drag, resize and swap tiles in [Edit
Mode](#edit-mode), keep it with **Save Layout**, or pick a column count or
another template later.

Cameras fill the cells in the order the grid already shows them, large cell
first. The template also sets the number of columns: template 1 is four
columns wide, and its large cell takes three of them. The cells keep the
template's shape, so a cell three rows tall is exactly as tall as three
one-row cells beside it, and the shape holds when you resize the window or
come back to the page later. A template row is as tall as a one-column tile
of the camera shape most common in your montage, so a camera of another shape
(or a big cell, which is rarely the shape of one camera) shows bars or is
cropped inside its cell, depending on the feed setting in the ⋮ menu.

After you pick a template, the **Layout** button shows its number, such as
**T6** for template 6, until you pick a column count or load a saved layout.

In a server group, a template is one shape across all the servers. While one
is applied, the Montage has no server sections, and the button that groups
the cameras by server (the layers icon) is hidden. If grouping was on, it
comes back when you pick a column count or load a saved layout.

A template shows only the cameras in its cells. Cameras past the last cell
are hidden, and so are cameras added later. To show a hidden camera as an
extra tile, turn on Edit Mode and press the **+** button (Add monitor) next
to **Edit**; it lists the hidden cameras, each with a small picture. The
menu stays open after you pick one, so you can add several in a row. With
fewer cameras than cells, the last cells stay empty and the tiles below move
up into the gap. Picking a column count or a saved layout shows every camera
again.

### Locking a template

The **Templates** section of the **Layout** menu has a lock button beside its
heading. Press it after you pick a template, or before: then the next
template you pick is locked as soon as it is applied. The button shows a
closed lock while it is on. A locked template keeps its cells
where they are, and a small lock shows over the **Layout** button's icon.
While it is locked:

- The template fills the window: its rows share the height of the screen
  below the toolbar. Each camera keeps its own shape inside its cell, with
  bars or cropping depending on the feed setting in the ⋮ menu.
- No tile can be dragged or resized, in Edit Mode too, and Edit Mode has no
  **Fill window** button.
- Only the cells' cameras show, extra tiles added with **+** are hidden too,
  and Edit Mode has no **+** button. The montage shows no pages, since the
  template is one screen.
- In a server group, every camera in a cell streams, even past the group's
  **Maximum live streams** setting. The largest template has 25 cells.
- If a camera in a cell goes away (deleted, disabled, offline with **Skip
  offline monitors** on, or out of the group), its cell stays empty until the
  camera comes back or you pick another one.
- When a cell is empty and some cameras are in no cell, the **Templates**
  section of the **Layout** menu has a **Fill empty cells** button. It puts
  those cameras into the empty cells in montage order. Hidden cameras are not
  used. A camera that was only offline then comes back hidden, since its cell
  now holds another camera.
- To change the camera in a cell, turn on Edit Mode and use the swap button
  on the tile. Its menu lists every camera, the hidden ones too, each with a
  small picture. A hidden camera you pick takes the cell, and the camera that
  was there is hidden. An empty cell has the same button outside Edit Mode.

Pressing the lock button again ends the lock. The tiles stay where they are
and the empty cells go away, but the hidden cameras stay hidden. The lock
stays on when you pick another template, a column count or a saved layout,
so the next template you pick is locked too.

## Edit Mode

```{figure} ../_static/img/screens/montage/edit.jpg
:align: right
:width: 240px
:alt: The Montage in edit mode on a phone: yellow handles on each tile corner, a pin on each tile and the scroll pad on the right edge

Edit mode
```

Tap **Edit Layout** to rearrange the grid:

- **Drag** a feed cell to move it
- **Resize** a cell by dragging its corner handles
- **Fill window**: stretch all cells to use the full grid width
- **Swap**: tap a cell's swap button and pick another monitor, and the two trade places (see below)
- **Pin**: pin a cell to prevent it from being moved accidentally
- **Save Layout**: save the current arrangement under a name so you can reload it later
- **Scroll pad**: buttons on the right edge of the screen that move the grid

The ⋮ menu also carries how a feed fills its tile (**Fit whole image** or
**Crop to fill**) and **Analysis frames**, settings you pick once rather than
reach for.

In edit mode a drag anywhere on a cell moves that cell, so on a touch screen
there is nothing left to swipe when the cells fill the display. The scroll pad
sits on the right edge for as long as you are editing, with four buttons: jump
to the top, up one screen, down one screen, and jump to the bottom. It goes
away when you tap **Done**.

Outside edit mode you can call it up yourself: **Scroll buttons** in the ⋮ menu
shows and hides it, and that choice is remembered for the server. It is worth
turning on for a tablet, where a swipe lands on a tile rather than the page.

To swap two cells, tap the swap button next to a cell's pin. It opens a
list of the other monitors on the grid; pick one and the two cells trade
places and sizes, so the layout keeps its shape. In All mode each entry also
names its server, and with servers grouped the list holds only that
server's monitors. A pinned cell has no swap button and isn't in the list.

Tap **Done** to leave edit mode.

## Fullscreen Mode

```{figure} ../_static/img/screens/montage/fullscreen.jpg
:align: right
:width: 240px
:alt: The Montage in fullscreen on a phone: a thin toolbar with refresh, lock and a red Exit button above the camera tiles

Fullscreen mode
```

Tap **Fullscreen** to expand the grid to fill the screen. In fullscreen mode:

- A thin translucent toolbar sits at the top with controls for refresh, monitor labels, kiosk lock, and exit
- Monitor name labels can be toggled on or off
- The exit button (red) returns to normal view

See {doc}`kiosk` to use the lock button in the fullscreen toolbar.

## Pinch to Zoom

On touch devices, pinch to zoom in or out on the grid. Zoom is disabled in fullscreen mode to avoid gesture conflicts.

## Streaming

Each tile honors the same streaming rules as elsewhere in the app:

- Monitors with Go2RTC enabled stream live video (WebRTC, MSE, or HLS).
- Monitors on MJPEG follow the global *Streaming Mode* setting, *Streaming* shows continuous MJPEG, *Snapshot* shows a periodic JPEG that refreshes on the configured interval. While aggregating, each tile follows its own server's setting unless you set the group's Streaming Mode in {doc}`settings`.

Go2RTC streams in the montage are muted by default. Tap the speaker icon on a tile to unmute it; the app remembers the choice per monitor, so that monitor starts unmuted next time until you mute it again. A tile's ⋮ menu also has **Monitor details**, the same capture-settings popover the Monitors page opens from its info button. The protocol label (MJPEG/MSE/WebRTC) visibility is controlled by the toolbar eye toggle. Monitors that cannot be reached display a VideoOff placeholder instead of a broken feed.

## Performance

On phones, tablets, and the web app, the webview holds only about 6 live connections open to one server, so a grid full of *Streaming* tiles stalls after the first few. Switch *Streaming Mode* to *Snapshot* in {doc}`settings` so each tile refreshes on an interval rather than holding an open stream. This trades motion smoothness for lower bandwidth and CPU. The desktop app lifts that limit for the servers you have saved, from the next time it starts, so it can stream many cameras from one server at once. Each streaming tile then runs its own streaming process on the server, and a large montage can use up the server's streaming slots, after which new tiles stay blank and the server answers 503. Go2RTC tiles continue to stream regardless and are unaffected by the setting.

For a per-platform breakdown of where the ~6-stream limit applies, see {ref}`Connection limits by platform <connection-limits-by-platform>`. On **iOS, Android, or the web**, to keep more than about 6 live tiles streaming at once, enable multi-port streaming on the ZoneMinder server by setting `ZM_MIN_STREAMING_PORT`.

:::{tip}
If you have many cameras, use **Low bandwidth mode** in Settings to reduce data usage. You can also filter to show only the cameras you need, or use saved layouts to switch between different subsets.
:::

### Paging a long list

With more than a handful of cameras the montage asks the server for every feed
at once, and a browser only opens six connections to one server. The rest queue
behind those six, so on a large montage most tiles sit empty and the ones you
are looking at fill slowly.

**Monitors per page** in {doc}`settings` splits the grid into pages instead:
set it to 12 and the montage shows twelve tiles with arrows in the toolbar to
step through the rest. The tiles on the other pages are not running in the
background, they are not built at all, so nothing competes with what is in
front of you. Twelve fill about as fast as twelve can.

It is off by default, and off means what it always did: one page with every
camera on it. The arrows appear only when there is a second page, so setting it
to 12 on a montage of nine changes nothing you can see. The same setting pages
the Monitors screen, and the page you are on is not remembered - both screens
open on the first page.

**Edit layout** shows the whole montage, however small the page is, and the
arrows disappear while you are editing. Arranging tiles is a job for the whole
wall, and it means a drag or a resize can never lose the positions you set for
cameras that happen to be on another page. Leaving edit mode puts you back on
the page you were on.

### While aggregating

Combining servers multiplies all of the above, so
the group's performance section (for example **All Servers performance**) under Live Streaming in [Settings](settings.md#group-performance) carries four switches that only apply to the combined
montage. None of them change any server's own settings, and none apply when
you are on a single server.

- **Stream tuning** set to *Reduced* asks every tile for 5 frames a second at
  quarter scale. A server already set below that keeps its own values.
- **Pause hidden streams** stops the tiles 30 seconds after the app goes to
  the background or the window is minimized, and closes the connections on
  each server rather than leaving them running. Coming back rebuilds them.
- **Pause off-screen tiles** does the same for one tile at a time: a camera
  scrolled a screen's worth past the edge of the grid closes its connection,
  and opens it again as you scroll back. A tile you scroll past keeps its
  connection for a second or two, so moving through a long grid does not
  reconnect everything you pass. This changes which cameras are streaming,
  never which tiles are in the grid: the stream limit still decides that, and
  scrolling does not bring an overflow camera in.
- **Idle timeout** drops the tiles to periodic snapshots after the minutes you
  set with no touch, click or keypress. Any interaction puts them back, and so
  does returning to the app from another tab or window. It works while **Keep
  screen awake** is on, which is the case it is for: a montage left up on a
  display nobody is watching.

Go2RTC tiles keep streaming through the frame rate, scale and idle settings,
the same way they ignore *Streaming Mode*. Only the two pause settings stop
them.

Where a tile is stopped for any of these reasons, it shows the same waiting
placeholder it does before a stream arrives, and picks up live again from
whatever the camera is showing when it comes back.

## Screen Size Warning

On very small screens, the montage view may show a warning if the screen is too narrow to display cameras usefully. Rotate to landscape, or use a larger device.
