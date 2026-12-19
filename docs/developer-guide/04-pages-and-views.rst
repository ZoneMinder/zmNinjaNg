Pages and Views
===============

A tour of the screens and the routing that connects them. A page here is
an ordinary function that returns markup for the current data; the router
decides which one runs.

Routing
-------

``src/App.tsx`` is the only file in the codebase that renders a ``<Route>``.
Routes are declared in the ``AppRoutes`` component using React Router v7
(``react-router-dom``).

The router is a ``HashRouter``, so the route lives after a ``#``
(``#/monitors/3``). The Capacitor and Electron builds load ``index.html``
off the filesystem, where a path-based router would send the OS looking for
a file named ``/monitors/3``.

::

   /                       redirect to the profile's start screen (``resolveStartRoute``:
                           the ``startScreen`` setting, else ``lastRoute``, else /monitors),
                           or /profiles, or /profiles/new
   /profiles/new           ProfileForm            (renders outside AppLayout)
   /setup                  redirect to /profiles/new

   -- inside AppLayout --
   dashboard               Dashboard
   monitors                Monitors
   /monitors/:id           MonitorDetail
   /montage                Montage
   /live-activity          LiveActivity
   /events                 Events
   /events/:id             EventDetail
   /event-montage          redirect to /events?view=montage
   /timeline               Timeline
   /profiles               Profiles
   /notifications          NotificationSettings
   /notifications/history  NotificationHistory
   /settings               Settings
   /server                 Server
   /logs                   Logs
   /developer-notice       DeveloperNotice

``dashboard`` and ``monitors`` are written without a leading slash. As
children of a pathless layout route they resolve against ``/`` and land in
the same place as their slash-prefixed siblings.

``resolveStartRoute`` (``src/lib/navigation.ts``) decides where ``/`` sends
someone, from the profile's ``startScreen`` setting: a path from ``START_SCREENS`` opens that screen, and
the default ``last-used`` reopens ``lastRoute``, which AppLayout has been
writing on every navigation. Last-used keeps deep routes, so a session that
ended on monitor 3 reopens monitor 3, while a picked screen is always a
section view. A stored screen the picker no longer offers falls back to
last-used rather than opening a route that renders nothing. The setting lives
in the profile's own settings bucket, so each server and each aggregate (a virtual
profile that fans out over several profiles) starts where its own user left off.

Layout routes and the Outlet
~~~~~~~~~~~~~~~~~~~~~~~~~~~~

One ``<Route>`` in the table has no ``path`` of its own:

.. code:: tsx

   // src/App.tsx
   <Route element={<AppLayout />}>
     <Route path="dashboard" element={<Dashboard />} />
     <Route path="monitors" element={<Monitors />} />
     {/* ... */}
   </Route>

A route with an ``element`` but no ``path`` never matches a URL by itself.
It wraps its children. React Router renders ``AppLayout``, and wherever
``AppLayout`` renders ``<Outlet />`` (``src/components/layout/AppLayout.tsx``),
the matched child page appears. That single ``<Outlet />`` is how every page
in the table above gets the sidebar, the mobile header, and the
``OfflineBanner``, without a page importing any of them.

``/profiles/new`` sits outside the layout route on purpose: during first-run
setup there is no profile, so there is nothing for a sidebar to navigate to.

Code splitting with lazy and Suspense
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Every page component is imported through ``lazy``:

.. code:: tsx

   // src/App.tsx
   const Monitors = lazy(() => import('./pages/Monitors'));

   <Suspense fallback={<RouteLoadingFallback />}>
     <Routes>{/* ... */}</Routes>
   </Suspense>

``import()`` returns a promise, which tells the bundler to emit that page as
a separate JavaScript chunk that downloads the first time the user navigates
to it. Until the chunk arrives, a ``lazy`` component suspends, and the
nearest ``<Suspense>`` ancestor renders its ``fallback`` instead.
``RouteLoadingFallback`` (defined in ``App.tsx``) is a spinner over
``t('common.loading')``. A cold start therefore ships only the app shell, not
all fifteen routed pages.

Crash isolation
~~~~~~~~~~~~~~~

Each page element is wrapped in a ``RouteErrorBoundary`` carrying the route
it guards:

.. code:: tsx

   <Route
     path="/timeline"
     element={
       <RouteErrorBoundary routePath="/timeline">
         <Timeline />
       </RouteErrorBoundary>
     }
   />

An exception thrown while one page renders is caught there. The sidebar and
every other route stay usable.

Programmatic navigation
~~~~~~~~~~~~~~~~~~~~~~~

``useNavigate`` returns a function you call with a path, or with a number to
move through history:

.. code:: tsx

   const navigate = useNavigate();
   navigate(`/monitors/${monitorId}`);            // forward
   navigate(-1);                                  // back
   navigate('/profiles', { replace: true });      // no new history entry

Reading route parameters
~~~~~~~~~~~~~~~~~~~~~~~~

``useParams`` hands back the dynamic segments of whichever route matched.
``MonitorDetail`` is reached through ``/monitors/:id``, so ``id`` is
whatever text filled that segment:

.. code:: tsx

   // src/pages/MonitorDetail.tsx
   const { id } = useParams<{ id: string }>();

Values are always strings, and always possibly ``undefined``, which is why
the queries below guard on ``!!id`` before they run.

Page structure
--------------

Pages live in ``src/pages/``:

::

   src/pages/
   ├── Dashboard.tsx             # Widget grid
   ├── DeveloperNotice.tsx       # Notices fetched from a feed
   ├── EventDetail.tsx           # Event playback
   ├── Events.tsx                # Event list / montage
   ├── LiveActivity.tsx          # Currently-alarming monitors only
   ├── Logs.tsx                  # App and ZM server logs
   ├── MonitorDetail.tsx         # Single monitor + live stream
   ├── Monitors.tsx              # Monitor list / grid
   ├── Montage.tsx               # Multi-monitor grid
   ├── NotificationHistory.tsx   # Past notifications
   ├── NotificationSettings.tsx  # Notification configuration
   ├── ProfileForm.tsx           # Create a profile
   ├── Profiles.tsx              # Select, edit, delete profiles
   ├── Server.tsx                # Server health and run state
   ├── Settings.tsx              # App settings
   └── Timeline.tsx              # Canvas timeline of events

The ``/event-montage`` route redirects to ``/events?view=montage``, which the
``Events`` page serves with the ``EventMontageView`` component in
``src/components/events/``.

Pages are built from Tailwind classes and the shadcn/ui primitives in
``src/components/ui/`` (``Button``, ``Card``, ``Input``, ``Select``). Most
wrap their content in ``PageContainer``
(``src/components/common/PageContainer.tsx``) for consistent padding. Toasts
come from ``toast`` in ``sonner``.

Dashboard
---------

**Location**: ``src/pages/Dashboard.tsx``

The user sees a header with a refresh button, an Edit toggle, and a config
button that adds widgets. Below it is a grid of widgets: a monitor feed, a
recent-events list, a timeline, or an event heatmap. With Edit on, widgets
can be dragged and resized; with it off they are static. A new profile
starts with no widgets and gets an empty-state prompt instead of a grid.

The page component is thin. It reads edit state and the widget list from
``useDashboardStore`` and renders ``<DashboardLayout />``:

.. code:: tsx

   // src/pages/Dashboard.tsx
   const isEditing = useDashboardStore((state) => state.isEditing);
   const currentProfile = useProfileStore(
       useShallow((state) => {
           const { profiles, currentProfileId } = state;
           return profiles.find((p) => p.id === currentProfileId) || null;
       })
   );
   const profileId = currentProfile?.id || 'default';
   const widgets = useDashboardStore(
       useShallow((state) => state.widgets[profileId] ?? [])
   );

Both selectors need ``useShallow``. A Zustand selector re-renders
the component whenever its return value changes identity, and both of these
selectors build a fresh value on every call: ``find()`` produces a result and
``?? []`` produces a new empty array. Without ``useShallow`` the dashboard
would re-render on every unrelated store write. See
:doc:`03-state-management-zustand`.

Everything else the dashboard does belongs to ``DashboardLayout``
(``src/components/dashboard/DashboardLayout.tsx``), which owns the
``react-grid-layout`` grid and keeps the grid's own layout state and the
dashboard store from writing to each other forever. That sync is documented
in :doc:`05-component-architecture`.

The two files write the no-profile fallback differently.
``src/pages/Dashboard.tsx`` writes it as a bare ``'default'`` because it only uses it to index ``state.widgets``, a
``Record<string, ...>``, while ``DashboardLayout`` hands the same fallback to
``DashboardWidget``'s ``profileId`` prop, typed ``ProfileId``, so it has to
brand it with ``asProfileId('default')``.

Montage
-------

**Location**: ``src/pages/Montage.tsx``

An edge-to-edge grid of every monitor in the current group, each tile a live
feed. A toolbar above it picks the group, the column count, the fit mode, and
toggles fullscreen and edit mode. In edit mode tiles are dragged and resized,
and an arrangement can be saved by name and reloaded later.

The page uses ``react-grid-layout`` with an internal grid sized to
``displayColumns * COL_SUBDIVISION`` units, so N display columns always
render exactly N. Each default tile is one column wide
(``COL_SUBDIVISION`` units) and can be resized down to a single unit.

Layout logic lives in hooks under ``src/components/montage/``:

- **useMontageGrid**: layout state, column math, aspect-ratio-aware height,
  saved-layout persistence, migration from older formats.
- **useContainerResize**: ``ResizeObserver`` wrapper with debounced width
  tracking.
- **useFullscreenMode**: Fullscreen API toggle.

.. code:: tsx

   // src/pages/Montage.tsx, trimmed to the grid path
   import { useMontageGrid, useContainerResize } from '../components/montage';
   import { internalColsForCols } from '../components/montage/hooks/useMontageGrid';

   const { groupKey, bucket } = useMontageGroupState();

   const {
     layout, gridCols, currentWidthRef,
     handleLayoutChange, handleResizeStop, handleWidthChange,
   } = useMontageGrid({ monitors, currentProfile, settings, isEditMode, groupKey });

   const { containerRef } = useContainerResize({
     onWidthChange: handleWidthChange,
     currentWidthRef,
   });

   return (
     <div ref={containerRef}>
       <WrappedGridLayout
         cols={internalColsForCols(gridCols)}   // gridCols * COL_SUBDIVISION
         layout={layout}
         rowHeight={GRID_LAYOUT.montageRowHeight}
         margin={[0, 0]}
         containerPadding={[0, 0]}
         onLayoutChange={handleLayoutChange}
         onResizeStop={handleResizeStop}
       >
         {layout.map(item => (
           <MontageMonitor key={item.i} monitor={/* ... */} />
         ))}
       </WrappedGridLayout>
     </div>
   );

Proportional internal grid
~~~~~~~~~~~~~~~~~~~~~~~~~~

``COL_SUBDIVISION`` is 12 (``MONTAGE_GRID.colSubdivision``), the number of
internal units per display column. ``internalColsForCols(displayCols)``
returns the total grid width, ``displayCols * COL_SUBDIVISION``. Default item
width is one column, so the number of tiles per row equals the display column
count exactly, for every column count. Vertical compaction reflows items
automatically.

Watching the container: ResizeObserver and the callback ref
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Tile heights depend on pixel width, so the grid has to know how wide its
container is. ``useContainerResize``
(``src/components/montage/hooks/useContainerResize.ts``) attaches a
``ResizeObserver``:

.. code:: tsx

   const containerRef = useCallback(
     (element: HTMLDivElement | null) => {
       if (resizeObserverRef.current) {
         resizeObserverRef.current.disconnect();
         resizeObserverRef.current = null;
       }
       if (!element) return;

       const observer = new ResizeObserver((entries) => { /* ... */ });
       observer.observe(element);
       resizeObserverRef.current = observer;
     },
     [onWidthChange, currentWidthRef]
   );

``containerRef`` is a **callback ref**: when you pass a function to a DOM
node's ``ref`` prop, React calls it with the element on mount and with
``null`` on unmount. This is a different feature from the ``useRef`` box
described in :doc:`02-react-fundamentals`, which only holds a value and is
never called. Do not read ``useCallback`` semantics off this example either.
``useCallback`` is here because React re-invokes a callback ref
whenever the function's identity changes, so an inline arrow function would
disconnect and rebuild the ``ResizeObserver`` on every render.

Inside the observer, the first non-zero measurement calls ``onWidthChange``
immediately so the initial layout can be built. Later changes update
``currentWidthRef.current`` right away but debounce the callback by
``GRID_LAYOUT.resizeDebounceMs`` (500 ms), so the layout is re-fitted once the
user stops dragging the window edge rather than on every intermediate frame.
``useMontageGrid`` keeps a second ref, ``fittedWidthRef``, for the width the
layout in state is sized for, and only ``handleWidthChange`` moves it. Every
builder (a column preset, a template, a saved layout, a resize, Fill window)
sizes from ``fittedWidthRef`` rather than ``currentWidthRef``, so a layout
built inside the debounce is stamped with the width it was built at, and the
pending callback scales it from that width.

That callback reads store values and writes back to them, which can loop. To
prevent that, ``useMontageGrid`` mirrors every unstable value it needs into a ref,
updating each one in its own effect:

.. code:: tsx

   // src/components/montage/hooks/useMontageGrid.ts, trimmed
   const currentProfileRef = useRef(currentProfile);
   const settingsRef = useRef(settings);
   const displayColsRef = useRef(bucketGridCols);

   useEffect(() => { currentProfileRef.current = currentProfile; }, [currentProfile]);
   useEffect(() => { settingsRef.current = settings; }, [settings]);
   useEffect(() => { displayColsRef.current = displayCols; }, [displayCols]);

The refs let ``handleWidthChange`` keep an empty dependency array. If
``currentProfile`` and ``settings`` were dependencies instead,
``handleWidthChange`` would take a new identity whenever the settings store
wrote, ``containerRef`` would take a new identity with it, React would
re-invoke the callback ref, the fresh ``ResizeObserver`` would fire
immediately with the current width, and its callback would write settings
again. Reach for this pattern whenever a callback owned by an external
observer (``ResizeObserver``, timers, event listeners) reads store values and
writes back to them.

Aspect-ratio height
~~~~~~~~~~~~~~~~~~~

``calculateHeightUnits`` in ``src/components/montage/hooks/tileHeights.ts``
converts a tile's pixel width into grid row units, so a 16:9 camera gets a
16:9 tile:

.. code:: typescript

   const columnWidth = (gridWidth - margin * (internalCols - 1)) / internalCols;
   const itemWidth = columnWidth * widthUnits + margin * (widthUnits - 1);
   const videoPx = itemWidth * aspectRatio;
   const heightPx = videoPx + MONTAGE_GRID.cardHeaderHeightPx;   // 32, the h-8 header bar
   const unit = (heightPx + margin) / (GRID_LAYOUT.montageRowHeight + margin);

   return Math.max(2, Math.ceil(unit));

``GRID_LAYOUT.montageRowHeight`` is 1 pixel. A row unit that small is what
lets the arithmetic land on an exact pixel height instead of quantizing to a
row and leaving black bars.

The paths that build a layout use this: a column preset
(``buildDefaultLayout``), a newly added monitor's tile, a tile the user
resizes (``handleResizeStop``), Fill window, and a stored layout with no
recorded size. A window resize or a header change (fullscreen hides the
header bar) does not rebuild heights. ``rescaleLayout`` in the same file
re-fits the layout from the width and header it was last sized for
(``fittedWidthRef`` and ``tileHeaderPxRef``): a tile whose height is its monitor's height at the old size gets
its monitor's height at the new one, which keeps the column grid exactly as a
rebuild would, and any other tile scales by the template row unit (see
`Templates`_ below). Every tile's ``y`` scales by the same factor, so
the order compaction works from is kept.

Every layout the hook writes carries ``sizedAt``, the ``{ width, headerPx }``
its heights were made for. The restore effect and ``handleLoadSavedLayout``
pass a stored layout through ``fitStoredLayout``, which re-fits it from
``sizedAt`` with ``rescaleLayout``, or rebuilds it from its monitors when
``sizedAt`` is missing (layouts stored before it existed) or malformed.

Saved layouts
~~~~~~~~~~~~~

Each saved layout stores the ``Layout[]`` array and the ``displayCols`` in
effect when it was saved. Saved layouts are scoped per monitor group:
``useMontageGroupState()`` (``src/hooks/useMontageGroupState.ts``) resolves the
active ``groupKey`` and hands back that group's ``bucket``.

- **Save**: ``handleSaveLayout(name)`` in ``Montage.tsx`` appends to
  ``bucket.savedLayouts`` through the settings store action
  ``updateMontageGroupLayout(profileId, groupKey, patch)``, with the hook's
  ``layoutSize()`` as the entry's ``sizedAt``.
- **Load**: ``handleLoadLayout(saved)`` calls the hook's
  ``handleLoadSavedLayout(layout, displayCols, sizedAt)``.
- **Delete**: ``handleDeleteLayout(index)``.
- **Active name**: ``bucket.activeLayoutName`` tracks the currently loaded
  saved layout or applied template, cleared when the user switches to
  a preset column count. It holds translated text, so a template's name stays
  in the language it was applied in.

See :doc:`12-shared-services-and-components` for the group-scoped settings
shape.

Layout migration
~~~~~~~~~~~~~~~~

``isLegacyLayout(stored, displayCols)`` in ``useMontageGrid`` detects layouts
saved on the old fixed 12-column grid, which rendered the wrong count for
column values that do not divide 12 (5 rendered 6, 9 rendered 12; see issue
#220). On the proportional grid a layout of
two or more columns has a rightmost edge beyond one ``COL_SUBDIVISION``
block, so a stored layout whose rightmost edge fits inside one block is
legacy. Single-column layouts are left alone, because the legacy and
proportional coordinate spaces coincide there.

Legacy layouts can encode the wrong column count, so the restore effect
rebuilds the default layout for the stored ``gridCols`` and persists it,
replacing the stale coordinates. The column-count setting is kept; a custom
tile arrangement is rebuilt once.

Templates
~~~~~~~~~

A template (refs #631) is a starting layout for the grid above, not a
mode. ``TEMPLATES`` in ``src/components/montage/templates.ts`` lists each
one's ``cols``, ``rows`` and ``cells`` in template units, big cells first,
and ``TemplateIcon`` draws the same cells as the Layout menu's thumbnails.

Picking one in ``GridLayoutControls`` calls ``applyTemplate(config)`` on
``useMontageGrid``, through ``handleApplyTemplate`` in ``Montage.tsx``, which
also sets ``activeLayoutName`` to the template's short name ("T6"). The hook
gives the grid ``config.cols`` display columns, so a template unit is
``COL_SUBDIVISION`` grid columns wide. ``templateItems`` places the first
monitors in the cells, in montage order, with ``y`` and ``h`` in whole row
units. The row unit comes from ``templateRowUnits`` in ``tileHeights.ts``: the
height of a one-column tile of the aspect most common among the montage's
monitors, the first monitor's on a tie. A three-row cell is therefore exactly
three one-row tiles tall, and a video of another shape letterboxes or crops
by the Fit setting. Heights are not taken from the monitors, because a big
cell is a box (6x3 is 2:1) that no single monitor matches, and the column
beside it would end at a different height.

Monitors past the last cell come from ``buildDefaultLayout``, shifted below
the template's bottom row. The hook persists ``gridCols`` and
``workingLayout`` through ``commitLayout``, the step ``handleApplyGridLayout``
and ``handleLoadSavedLayout`` also end with. It tells the restore effect to
skip only when the column count changes, because the effect runs only then;
a skip left pending would swallow the next group's stored layout. From then on the
layout is like any other; it keeps its shape through a resize because
``rescaleLayout`` scales a tile that isn't at its monitor's height by the
ratio of the new row unit to the old one, which keeps every cell a whole
number of row units. The row unit is taken over all the montage's monitors,
not only the placed ones, so a resize can work it out again without knowing
which tiles came from the template.

Edit mode's swap button is ``TileSwapMenu``
(`src/components/montage/TileSwapMenu.tsx
<https://github.com/ZoneMinder/zmNinjaNg/blob/main/app/src/components/montage/TileSwapMenu.tsx>`__),
which ``MontageGridSections`` renders on every unpinned tile outside
fullscreen. Its menu lists the other unpinned tiles in ``cappedMonitors``,
with the server name when an aggregate is current. With servers grouped,
each section is its own grid, so the menu keeps to the tile's own server. A
pick calls
``swapTiles(aId, bId)`` on the hook. The button carries ``no-drag``, the grid's ``draggableCancel``
class, because in edit mode react-grid-layout starts a drag on any other
press on a tile. The menu renders in a portal, but React bubbles its events
through the component tree rather than the DOM, so its clicks still reach the
tile's ``onClick``; the menu content stops them. ``swapTiles`` swaps the
whole ``x``, ``y``, ``w`` and ``h`` and persists like a drag, so a swap keeps
any layout's shape. It refuses pinned tiles. Because a press on a tile is a
drag even when nothing moves, ``handleDragStop`` returns early when the tile
ends where it started; otherwise every press would write the grid's
compacted layout over the stored one.

A template can be locked. ``handleApplyTemplate`` in ``Montage.tsx`` also
stores ``templateKey``, ``templateSlots`` (the tile id in each cell, ``''``
for an empty one), ``templateExtras: []`` and ``templateLocked`` in the
group's bucket. ``templateLocked`` carries over from before the pick, and a
column preset or a saved layout clears the other three but leaves it: the
lock button in ``GridLayoutControls`` is always there, and pressed with no
template applied it only sets ``templateLocked``, so the next template
applies locked (``templateLock`` is ``'armed'``). Every pick fills the
cells from ``visibleMonitors`` in order, not from the grid, which the current
template, a page or the stream limit has already cut down. A swap
updates ``templateSlots`` and ``templateExtras`` through ``swapInSlots``.
``readTemplate`` in ``template-lock.ts`` reads them back and drops malformed
values, since they are stored settings.

A template's cells span every server in a group. Cut into server sections,
each server's tiles would keep their columns and leave holes, so
``Montage.tsx`` passes no ``groupedSections`` and hides the grouping button
while a template is applied. ``monitorsGroupByServer`` keeps its value,
because Monitors and Live Activity read it too.

While a template is applied, ``useTemplateLock`` gives the page ``shown``:
the monitors the template shows and the hidden rest. Unlocked, those are the
monitors in ``templateSlots`` and ``templateExtras``; the page pages over
them only, and in edit mode a ``TileSwapMenu`` with a plus icon adds a
hidden one to ``templateExtras``. Its ``keepOpen`` prop stops a pick from
closing the menu, so several can be added in a row. Locked, ``shown`` is ``locked``, which
holds the cells' monitors and also the tile id in each cell: ``cellTileIds``
turns a cell whose monitor is not on screen into ``empty-slot-<n>``. The
page does not use the hook's layout then. It shows ``lockedLayout``
instead: one grid row per template row, none draggable or resizable, and
``MontageGridSections`` sets the grid's ``rowHeight`` to ``useFillHeight``
divided by the template's rows, in whole pixels, so the template fills the
window with no scrolling, like the original CSS grid did. ``useFillHeight``
measures from the scroller's content top to the window's bottom, less the
bottom padding of the app's ``<main>`` (the safe area). It never reads the
scroller's own bottom: outside fullscreen the scroller is only as tall as its
content, so an empty grid after a reload measured 0, and a full one fed back
(taller rows made a taller scroller). It also watches the scroller's parent,
since a banner shown above the scroller (a stream error) moves the scroller
down without resizing it. Nothing writes ``workingLayout`` while the template is locked, and
the fill button is hidden. ``MontageGridSections`` renders an empty cell with
a picker and gives every swap menu the visible monitors, each with a
``MonitorThumbnail`` (one ``mode=single`` image, no connkey) from
``thumbnailTargets``. A pick updates ``templateSlots`` through
``placeInCell``. **Fill empty cells** in ``GridLayoutControls`` shows only
while a cell is empty and ``locked.hidden`` (visible monitors in no cell) is
not; it writes ``templateSlots`` through ``fillEmptyCells``, which gives each
empty cell the next of those monitors in montage order. Unlock passes ``unlockedLayout`` (the monitor cells sized in
``templateRowUnits`` rows at the hook's ``gridWidth``, as ``applyTemplate`` sizes them, no
empty ones) to ``handleLoadSavedLayout`` at the template's column count; the
hidden monitors stay hidden.

Keeping aggregation affordable
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

One montage across four servers has all four servers encoding streams while
one client decodes every tile, so the page carries five guardrails that only
apply while aggregating (refs #337). All five read the current aggregate's
settings bucket (its own settings object in the settings store), which
``useCurrentProfile`` returns while an aggregate is current, and all five are computed inside an ``isAllMode`` branch: a single
profile carries the same keys and must never be throttled by them.

They compose in a fixed order. The stream budget runs first and decides which tiles exist at all. Everything
after it decides what those tiles do: viewport gating and the hidden pause
both stop a tile outright, the idle downgrade drops it to snapshots, and
reduced tuning only changes what a still-streaming tile asks for. Stopping
wins over downgrading, because ``paused`` disables the stream hooks before
``forceViewMode`` can reach them, so a tile that is both idle and out of view
holds no connection rather than polling snapshots nobody can see. A gated
tile still occupies its budget slot: scrolling changes which tiles stream,
never which monitors are on the page.

Each tile is rendered by ``MontageMonitor``, which forwards the page's
decisions to ``LiveMonitorPlayer``. Live Activity renders the same ``MontageMonitor`` and passes none of them, so
it is unaffected.

**The stream budget.** ``settings.allModeMaxStreams`` caps how many tiles
open at once. ``allocateStreamBudget`` (``src/lib/monitor/stream-budget.ts``)
decides whose tiles those are. The scoped monitor list arrives clustered by
profile, so slicing the first N would give the whole budget to whichever
server sorts first and leave later servers with nothing on screen. The slots
are dealt round-robin in profile order instead, and a server with fewer monitors
than its even share drops out of later passes so its unused slots go to
servers that can fill them. The total is unchanged, which is why the overflow
count above the grid still describes exactly the tiles that were dropped. A
locked template skips the budget: its cells are monitors the user picked, the
largest template has 25, and a dropped cell would render as a blank square
with no picker.

**Reduced stream tuning.** ``settings.allModeStreamTuning`` set to
``'reduced'`` runs each tile's stream options through ``tunedStreamOptions``
(``src/lib/monitor/stream-tuning.ts``), which holds ``maxfps`` and ``scale``
down to ``MONTAGE_GRID.reducedMaxFps`` and ``MONTAGE_GRID.reducedScale``.
A profile the user has already throttled below them keeps its own values,
because the constants only cap. Both are ZMS query parameters, so
this reaches the MJPEG path only; a go2rtc tile is served from an existing
RTSP stream that neither parameter touches.

**Pause while hidden.** ``settings.allModePauseHidden`` turns on
``useHiddenPause`` (``src/hooks/useHiddenPause.ts``), one page-level watch on
``visibilitychange``, seeded from the page's current state so a montage
opened in a background tab pauses too. After
``MONTAGE_GRID.pauseHiddenGraceMs`` out of sight it reports paused, and the
player disables both stream hooks: the MJPEG
lifecycle sends ``CMD_QUIT`` (ZoneMinder's stop-stream command) for its
connkey, the id ZoneMinder uses to address one ``nph-zms`` streaming process,
so that process is not orphaned, and ``useGo2RTCStream`` closes its own connection. The
grace period is the debounce, because a teardown and reconnect of every tile
costs more than the half minute of streaming it saves. Window blur is
deliberately not a pause signal, unlike in ``useVisibilityResume``: on
Electron a fully visible window on a second display fires it.

**Viewport gating.** ``settings.allModeViewportGating`` turns on
``useViewportGating`` (``src/hooks/useViewportGating.ts``), one
IntersectionObserver for the whole grid rather than one per tile. Tiles hand
an element to ``registerTile``, whose ref callback is memoized per tile id and
kept for the life of the page. That map is also how an entry finds the
composite tile id it belongs to, since raw monitor ids collide across servers.

The observed element is inside the grid item rather than being the item itself,
because ``react-grid-layout`` clones every child with ``ref:
this.elementRef``, which replaces any ref on that element: a ref on the tile
root is never called. And the callback cache must survive a detach. Dropping
the entry when React calls the ref with ``null`` hands the next render a
different callback for the same tile, React sees a new ref and detaches
again, and the tile is observed, dropped and re-observed on every render;
React's own StrictMode attach/detach/attach on mount is enough to start it.
Either bug leaves every tile gated with nothing streaming, and the unit suite
passed through both, because a mocked grid calls refs a real one ignores.

The observer is rooted on the montage's scroll container, not the viewport.
``rootMargin`` only expands the root, while an intermediate scroller clips
without it, so a viewport-rooted observer would collapse
``MONTAGE_GRID.viewportGatingRootMargin`` to nothing and tiles would connect
only as they appeared. There is no scroll listener and nothing re-observes on
layout change: react-grid-layout positions tiles with transforms, and the
observer measures the element's real box, so a tile dragged or resized into
view reports itself.

A tile nobody has measured yet counts as
gated, because assuming the opposite mints a connkey for every off-screen
tile on mount and quits it a frame later, which is the expensive half of a
teardown for no streaming at all. That includes the first render, before the
root exists: the root arrives from a ref, so waiting for it would render
every tile ungated once and pay exactly that cost on every cold start, which
is why gating is switched on by the setting alone and only the observer's
construction waits for the element. And entering view connects at once while
leaving it disconnects only after ``MONTAGE_GRID.viewportGatingLingerMs``, so
scrolling down a tall montage does not quit and remint a key for every tile
it passes. The gated tile takes the same ``paused`` prop the hidden pause
uses, so the teardown path, the fresh key on return and the waiting
placeholder are all the ones that already existed.

**Idle downgrade.** ``settings.allModeIdleMinutes`` turns on
``useIdleAfter`` (``src/hooks/useIdleAfter.ts``), one passive document
listener for pointer, key and touch activity (plus a return to the page,
which counts as looking at it, while leaving does not), throttled by
``MONTAGE_GRID.idleActivityThrottleMs`` because a dragged pointer fires
hundreds of events a second and each one would otherwise rebuild the timer.
Going idle passes ``forceViewMode='snapshot'`` down to the player, which is
the same override the single-monitor page uses, so tiles land on the existing
periodic-snapshot path rather than a new render branch. Leaving streaming is a
teardown, so each tile's live connkey is quit as it goes; that closure lives in
``useStreamLifecycle`` rather than here, because the Streaming Mode setting
reaches the same transition (see
:doc:`12-shared-services-and-components`). It is independent of
the ``insomnia`` setting (keep the screen awake) on purpose, because a montage
left up on a display that setting keeps awake is the case it exists for.

Monitors
--------

**Location**: ``src/pages/Monitors.tsx``

The user sees every enabled monitor for the current profile, as a vertical
list of wide cards or as a column grid. A card carries the live feed, a
status dot, the monitor's id, its frame rate and resolution, its capture,
analysis, and recording states, and buttons for that monitor's events, its
settings, and a snapshot download. The events button wears a badge counting
what the monitor recorded since the user last looked at it.

Above the cards, the toolbar carries a group filter, a list/grid toggle, a
column-count control that appears in grid mode only, a Fit/Crop selector, and
refresh. Tapping a card opens ``MonitorDetail``.

.. code:: tsx

   // src/pages/Monitors.tsx, trimmed
   const { monitors: scopedMonitors, errors: profileErrors, isLoading: scopedLoading, refetchProfile } =
     useScopedMonitors();

   const monitorIds = useMemo(() => allMonitors.map(({ Monitor }) => Monitor.Id), [allMonitors]);
   const { counts: newEventCounts, newest: newestEventAt } = useMonitorNewEvents(monitorIds);

``useScopedMonitors`` (``src/hooks/useScopedMonitors.ts``) runs one
monitor-list query per profile in scope: one in single mode, every enabled
profile in a group. Each query calls
``getMonitors(getSession(p.id).client, p.id)``, and none waits on
``isAuthenticated``. The API client logs in by itself when a request finds no
token, so a gate there only kept a profile nobody had opened yet out of the
group with no data and no error. A failed profile becomes one entry in
``errors`` while the others keep rendering.

``useMonitorNewEvents`` runs one count query per monitor and seeds an unseen
monitor from its first response so a fresh install shows no backlog. The badge
and the timestamp it stamps on open both come from the one response.
:doc:`call-flows` Flow 18 traces the whole path.

Query keys always come from the ``queryKeys`` factory in
``src/lib/query/query-keys.ts``, never as an inline array. An inline key
drifts out of step with whatever code invalidates it, and a key without the
profile id leaks one server's cache into another. Refetch intervals always
come from ``useBandwidthSettings()``, never a hardcoded number. See
:doc:`07-api-and-data-fetching`.

The render path has two gates:

.. code:: tsx

   const stillWaiting = scopedLoading && profileErrors.length === 0;
   if (stillWaiting || (!isAllMode && !isFilterReady)) {
     return /* skeleton */;
   }

   const allFailed =
     profileErrors.length > 0 && profileErrors.length === totalScopeProfiles && renderItems.length === 0;
   const visibleErrors = profileErrors.filter(
     (err) => (monitorCountByProfile.get(err.profileId) ?? 0) === 0,
   );

The first gate waits for the lists and, in single mode, for ``isFilterReady``
from ``useGroupFilter()``. ``scopedLoading`` stays true until some profile has
data, so on a total outage it never clears; checking
``profileErrors.length`` lets a failed scope fall through instead of showing a
skeleton forever. A mounted ``MonitorCard`` starts its stream, so rendering every
monitor for a single frame before the group filter narrows the list would
open every camera's stream and then immediately close most of them.

The second gate replaces the old ``error && !data`` wall with one error strip
per profile that produced no monitors. A background refetch that fails
while cached monitors are on screen shows no strip, and
``AppLayout``'s ``OfflineBanner`` explains the state without throwing the
user's cameras away. ``allFailed`` tells "every server failed" apart from "no
cameras configured". Each strip renders an ``ErrorBanner``, and
``resolveQueryError`` folds a 401 into the localized
auth prompt and everything else into the fallback key; ``ErrorBanner`` renders
it. Never render ``error.message`` directly.

Column count in grid mode comes from ``useEventMontageGrid``
(``src/hooks/useEventMontageGrid.ts``), shared with the events montage. It
listens on ``window``'s ``resize`` event rather than observing the container,
and clamps the user's choice against what fits:

.. code:: typescript

   // src/lib/event/event-utils.ts
   export const getMaxColsForWidth = (width: number, minWidth: number, gap: number): number => {
     if (width <= 0) return 1;
     const maxCols = Math.floor((width + gap) / (minWidth + gap));
     return Math.max(1, maxCols);
   };

Called with ``EVENT_GRID_CONSTANTS.MIN_CARD_WIDTH`` (50) and
``EVENT_GRID_CONSTANTS.GAP`` (16). Asking for more columns than fit raises a
``eventMontage.screen_too_small`` toast and leaves the count unchanged.

MonitorDetail
-------------

**Location**: ``src/pages/MonitorDetail.tsx``

One monitor, filling the screen, always streaming (the global Snapshot
setting does not apply here). PTZ controls appear if the camera is
controllable, zone overlays if the user asks for them, plus pinch-zoom,
snapshot download, and swipe navigation to the next monitor.

Three queries, each gated on what it needs:

.. code:: tsx

   const { id } = useParams<{ id: string }>();

   const { data: monitor, isLoading, error } = useQuery({
     queryKey: queryKeys.monitor(ownerProfile?.id, id),
     queryFn: () => getMonitor(resolveClient(routeProfileId), id!),
     enabled: dataEnabled,
   });

   const { data: controlData } = useQuery({
     queryKey: queryKeys.control(ownerProfile?.id, monitor?.Monitor.ControlId),
     queryFn: () => getControl(resolveClient(routeProfileId), monitor!.Monitor.ControlId!),
     enabled: dataEnabled && !!monitor?.Monitor.ControlId && monitor.Monitor.Controllable === '1',
   });

   const { data: zones = [] } = useQuery({
     queryKey: queryKeys.zones(ownerProfile?.id, id),
     queryFn: () => getZones(resolveClient(routeProfileId), id!),
     enabled: dataEnabled && showZones,
   });

``routeProfileId`` comes from the route, so the page asks the monitor's own
server even when a group is selected. ``resolveClient`` returns that
profile's ``getSession(...).client``, and ``dataEnabled`` is
``!!id && !!ownerProfile``.

``enabled: false`` keeps a query from running at all, which is how the
control query avoids asking ZoneMinder about PTZ for a camera that has none,
and how the zones query stays idle until the user turns the overlay on. The
non-null assertions inside each ``queryFn`` are safe because the
matching ``enabled`` condition already proved the value exists.

Loading and error states use the shared pieces: ``DetailPageSkeleton`` and
``ErrorBanner``, both from ``src/components/ui/query-state.tsx``.

Stream URLs are built by helpers in ``src/lib/zm/url-builder.ts``
(``getMonitorStreamUrl``, ``getMonitorControlUrl``, ``getEventZmsUrl``,
``getEventVideoUrl``, ``getGo2RTCWebSocketUrl``, and others). They handle
``connkey`` generation, token attachment, and protocol selection. Never
hand-build a ZoneMinder stream URL in a page or component.

Event thumbnails go through ``src/lib/event/thumbnail-chain.ts``, which
chooses among ``zms``, cached, or API sources. Non-stream HTTP traffic uses
``httpGet`` / ``httpPost`` / ``httpPut`` / ``httpDelete`` from
``src/lib/http.ts``, never raw ``fetch()`` or ``axios``.

Live Activity
-------------

**Location**: ``src/pages/LiveActivity.tsx``

Only the monitors ZoneMinder currently reports as alarming, as live tiles. The
page itself is a small state pipeline (poll, parse, reduce, render) sitting on
top of the same tile Montage uses; almost none of the rendering logic
belongs to this page.

The pipeline, in the order it runs:

- ``useAlarmStates`` (``src/hooks/useAlarmStates.ts``) fans out one query per
  watched monitor, keyed by ``queryKeys.monitorAlarmStatus``. Each poll goes to
  the API host of the monitor's ``ServerId`` (``getApiUrlForMonitor``), because
  ZoneMinder answers it by running ``zmu`` on the host that received it and the
  monitor's memory map only exists on its own server. It polls at an
  interval from ``resolvePollIntervalMs(bandwidthMode,
  settings.liveActivityPollSeconds, 'alarmStatusInterval')``, the per-page poll
  setting folded against the bandwidth-mode floor.
- Each raw response is parsed into a ``MonitorAlarmState`` by
  ``parseAlarmState`` (``src/lib/monitor/alarm-state.ts``), inside the
  ``combine`` option of ``useQueries`` rather than in a downstream
  ``useMemo``. Without
  ``combine``, ``useQueries`` re-maps its results array on every render, so a
  ``useMemo`` listing it never hits and the state map gets a new identity per
  render. Since the effect below stamps ``Date.now()`` into the list, a new
  identity per render causes a render loop. TanStack
  applies ``replaceEqualDeep`` to whatever ``combine`` returns, so an
  unchanged poll yields the same object.
- A push notification received inside the current dwell window overlays an
  early ``'alarm'`` onto that monitor's state through ``applyLiveAlarmHints``,
  so a push promotes a tile before the next poll confirms it.
- ``reduceActiveMonitors`` (``src/lib/monitor/live-activity.ts``) turns the
  state map into the ordered list actually rendered: a monitor joins on
  ``alarm``/``alert``, stays resident (cooling) until
  ``liveActivityDwellSeconds`` after its last alarm, and only then drops.
  Order is ``episodeStartedAt`` descending, tiebroken by monitor id, so the
  camera that just went off is the first tile and the tile cap keeps the
  freshest activity. ``capActiveMonitors`` then slices the result to
  ``liveActivityMaxTiles`` and reports the remainder as an overflow count.
- The sort key is when the alarm episode *began*, not when the monitor was
  last alarming. ZoneMinder walks a
  winding-down event through ``alarm`` to ``alert`` to ``tape`` or ``idle``
  and back, and only ``alarm`` and ``alert`` count as alarming, so across one
  event's tail a monitor leaves and rejoins the alarming set every second or
  two. Sorting on ``lastAlarmingAt``, which is restamped from the clock on
  every alarming pass, turns that into a reorder per tick: driving the real
  reducer once a second over a realistic two-monitor tail produces 13
  reorders in 66 seconds, 11 of them inside a 13-second window. Each one
  starts a view transition, and while a transition runs the captured elements
  are not painted, so the grid would spend a large fraction of an event's tail
  showing pseudo-elements instead of live video. ``episodeStartedAt`` is not
  restamped while a monitor keeps alarming, and a monitor that stops alarming
  has to stay quiet for ``LIVE_ACTIVITY.episodeGraceSeconds`` before its next
  alarm counts as a new episode and moves it back to the top. Sorting on it,
  the same input produces 2 reorders, both of them real dwell expiries.
  ``lastAlarmingAt`` is still restamped every pass, because the dwell window
  runs from it, but it does not decide position.

.. code:: tsx

   // src/pages/LiveActivity.tsx, trimmed
   const { states } = useAlarmStates(watchedMonitors, { enabled: true, pollIntervalMs });
   const hintedStates = useMemo(
     () => applyLiveAlarmHints(states, hintedMonitorIds),
     [states, hintedMonitorIds]
   );

   // Identity-stable, because the one-second cooling interval below lists it
   // as a dependency and would otherwise be rearmed before it ever fires.
   const applyStates = useCallback((statesNow, dwell) => {
     const prev = activeRef.current;              // a ref, so `active` stays out of the deps
     const next = reduceActiveMonitors(prev, statesNow, Date.now(), dwell);
     if (next === prev) return;                   // unchanged poll: no render at all
     activeRef.current = next;
     if (sameMonitorOrder(prev, next)) { setActive(next); return; }
     runViewTransition(() => setActive(next));    // tiles moved: animate the reorder
   }, []);

   useEffect(() => { applyStates(hintedStates, dwellMs); }, [hintedStates, dwellMs, applyStates]);

   const { visible, overflowCount } = capActiveMonitors(active, settings.liveActivityMaxTiles);

A tile enters with ``animate-in fade-in-0 zoom-in-95`` over 200ms
(tailwindcss-animate, the same utilities the dialogs use), and that is the
only visual effect the tile carries. A cooling tile is rendered identically to
an alarming one; the sole signal that a monitor is winding down is its state
icon dropping out of the tile header.

The tile has to stay that plain because it is the element carrying
``view-transition-name``, so it is the element the browser
snapshots, and a captured image is generated with the element's own visual
effects already applied while ``::view-transition-new`` is the live element.
The user-agent stylesheet composites that pair with ``mix-blend-mode:
plus-lighter``, which only cross-fades correctly when both halves are the
same image. A tile that animates its own ``opacity`` or ``filter`` therefore
hands the browser two halves that do not match, and renders wrong for the
whole transition. Fading a cooling tile toward ``opacity-60 saturate-50`` over
700ms breaks the cross-fade this way, and a grid reordering roughly once a
second while ZoneMinder flaps a winding-down monitor between ``alert``
(alarming) and ``tape`` (not alarming) would repeat the mis-composite for the
length of an event's tail, which is the window right before a tile dwells out.
The ``episodeStartedAt`` sort above removes that repetition, but nothing may
animate opacity or filter on this element either way. A test asserts a
cooling tile's resolved class list is byte-identical to an alarming one's.

The 200ms is written as ``[animation-duration:200ms]`` rather than
``duration-200`` because ``cn()`` is
``twMerge(clsx(...))``, and tailwindcss-animate maps ``duration-*`` onto
``animationDuration`` as well as core Tailwind's ``transitionDuration``. A
transition duration landing on the same element would read as one conflict
group with the animation duration and twMerge would keep only the last, so the
enter animation would run at the transition's duration. The arbitrary-value form keeps that from happening again if a
transition is ever reintroduced here. Reordering
goes through ``runViewTransition`` (``src/lib/view-transition.ts``), which
wraps the state update in ``document.startViewTransition`` when the browser
has it and applies it directly when it does not, since Electron's Chromium
and some Capacitor webviews do not. Each tile carries a
``view-transition-name`` so the browser can pair its old and new positions,
and ``::view-transition-old(root)`` is pinned to ``animation: none`` in
``index.css`` so only the tiles animate rather than the whole page
cross-fading over live video. A tile leaving is animated by the same
mechanism where the API exists; React alone cannot animate an unmounting
child, and no animation library was added for it. Everything here is skipped
outright under ``prefers-reduced-motion``: the CSS transitions through the
global rule in ``index.css``, and the view transition because
``runViewTransition`` checks the media query before starting one.

The global rule does not reach scripted scrolling: a ``behavior: 'smooth'``
passed to ``scrollBy`` or ``scrollIntoView`` wins over the CSS. Pass
``scrollBehavior()`` from ``lib/view-transition.ts`` instead, which gives
``'auto'`` under reduced motion. The scroll pad, the more-below cue and the
event replay grid do, and the timeline's ``animateToRange`` jumps straight
to the new range.

Each visible entry renders a ``MontageMonitor``, the tile Montage documents
above, so mounting one mints a ZMS connection key and unmounting it sends
CMD_QUIT. A reducer that let a monitor flicker in and out of the list would
mint and quit a fresh ``nph-zms`` process on almost every poll. The dwell
window prevents that, and it also smooths the display. :doc:`call-flows` Flow 20 traces one
poll tick through this whole pipeline, from the fetch to that CMD_QUIT.

A tile is ``LiveActivityTile`` (``src/components/live-activity/``): the
wrapper element described above, a ``MontageMonitor``, and two overlays. The
overlays are siblings of the tile rather than props of it, because
``MontageMonitor`` is ``memo``-wrapped with the default comparator, so any prop that changes every second re-renders every live video
tile on screen at once. The elapsed counter, formatted by
``formatElapsedShort`` (``src/lib/format-date-time.ts``) from
``episodeStartedAt`` and the page's one-second clock, therefore never touches
the component's props, and the state icon is memoized on ``entry.state`` for
the same reason: a JSX element built inline is a new object per render and
defeats the same comparison. There is one clock, advanced by the cooling
interval the page already runs, not a second timer.

The second overlay is the cause, when there is one. Only the notification
stream reports what triggered an alarm, so it is present-when-known: the
page's notification selector collects ``Cause`` per monitor in the same pass
that builds the push hints, and ``reduceActiveMonitors`` records it on the
entry when an episode begins. Storing it on the episode rather than looking
it up at render time is deliberate, since those notification events expire on
their own schedule and a tile that lost its label halfway through would be
worse than one that never had it.

Tile height comes from the camera, not from the grid. The page lays tiles out
in a plain CSS grid, which fixes their width and says nothing about their
height, so without a ratio every tile would be the same box and a 4:3 camera,
a 16:9 camera and a rotated portrait camera would all be cropped or
letterboxed into it.
``LiveActivityTile`` reads ``getMonitorAspectRatio(Width, Height,
Orientation)`` (``src/lib/monitor/monitor-rotation.ts``, which swaps the axes
for a 90 or 270 degree rotation) and passes the result to ``MontageMonitor``
as ``mediaAspectRatio``. The tile then puts that ratio on its video area and
drops the ``flex-1`` that area otherwise carries, so the card's height is the
``h-8`` header plus the video, which is the same
``videoPx + MONTAGE_GRID.cardHeaderHeightPx`` sum ``useMontageGrid`` computes
for a Montage tile. The ratio goes on the video
area rather than on the card or the wrapper, because on either of those the
header would be counted inside the camera's shape and the picture would crop
by the header's height. And ``flex-1`` has to go, since it sets a zero flex
basis, which collapses a ratio box whose flex container has no height of its
own. Montage passes no ratio at all and keeps sizing its tiles through
react-grid-layout. ``getMonitorAspectRatio`` returns ``undefined`` for
dimensions it cannot use, and the tile falls back to
``MONITOR_UI.fallbackAspectRatio`` rather than rendering a camera with no
height. The grid then packs those tiles by row span rather than laying them into
shared rows. A CSS grid row is as tall as the tallest item in it, so a 16:9
camera beside a portrait fisheye would leave a hole under the short tile the
height of its neighbour, and the next row would start below the tall one;
``items-start`` only stops the short tile stretching, it never shortens
the row. The grid therefore gets a one pixel row unit
(``LIVE_ACTIVITY.rowUnitPx``) and each tile a ``grid-row-end: span N`` from
``getLiveActivityRowSpan`` (``src/lib/monitor/live-activity-layout.ts``),
which computes the same header-plus-video sum again in pixels, from the
measured grid width, the column count and the camera's ratio, and rounds it
up so a tile can never overflow the rows it claims. Tiles do not share a row,
so auto-placement drops each one into the first free slot and leaves no holes.
CSS multi-column masonry would also close them, and is not used: it flows
content down column one before column two, which would reverse the most-recent-first reading order the tile sort exists to produce.

That needs the grid measured, which is ``useMeasuredWidth``
(``src/hooks/useMeasuredWidth.ts``). It wraps montage's
``useContainerResize``, so the first measurement lands immediately and every
one after it is debounced by ``GRID_LAYOUT.resizeDebounceMs``, and it rounds
the width into state on top of that: a drag reports sub-pixel widths, and an
unrounded value would re-render every tile on the page for a change no tile
can render. Its callback ref also mirrors the element into the ref
``useEventMontageGrid`` reads, so one element serves both hooks and the
observer is not rebuilt on the page's one-second render. Before the first
measurement there are no spans to honour, so the row unit stays off and tiles
keep their natural heights for that frame; the loading skeleton carries the
same ref, so in practice the width is already known when the first tiles
arrive. ``items-start`` stays, for the rounding: a span is rounded up, so a
stretched tile would gain up to a pixel of dead space under the picture,
which is what the ratio on the video area was there to avoid.

Dismissal (the cross on a tile) is a reducer input, not a render-time filter.
``reduceActiveMonitors`` skips a dismissed monitor both as a resident and as
a new arrival, so the tile really unmounts and its stream is quit, and the
reducer does not readmit it on the next poll while the monitor is still
alarming, which it usually is.
``releaseDismissed`` drops a dismissal once its monitor has stopped
alarming, and the page calls it after the reduce rather than before, or a
tile dismissed while already cooling would survive its own dismissal. The set
lives in a page-local ref: it is not a preference, nothing renders it, and
every read happens inside ``applyStates``.

Fullscreen uses ``useFullscreenMode`` (``src/hooks/useFullscreenMode.ts``),
shared with Montage. The hook takes the settings key it writes rather than
hardcoding ``montageIsFullscreen``, so the two pages keep separate flags and
entering fullscreen here does not put Montage in fullscreen. Montage's ``FullscreenControls`` bar is not reused, because it carries
the kiosk lock and the tile-label toggle and would pull the kiosk store and
the PIN pad onto a page that offers neither; ``LiveActivityChrome`` holds
this page's own heading row and its thin fullscreen bar.

The page's settings (poll interval, dwell window, tile cap, and a per-page
monitor ignore list) live in ``LiveActivitySettingsDialog``
(``src/components/live-activity/``), writing through the same
``updateProfileSettings`` every other page uses. Its ignore list is
deliberately separate from the profile-wide hidden-monitors setting in
Settings: turning a monitor off here only removes it from this page, not from
Monitors, Montage, or Events.

Events
------

**Location**: ``src/pages/Events.tsx``

Recorded events, newest first, as a list of rows with thumbnails or as a
montage of thumbnail tiles. Above them sit a heatmap, quick date-range
buttons, a group filter, and a filter popover for monitors, tags, dates,
favorites, archived, and detected-objects-only. The bottom of the list has a
Load More button.

.. code:: tsx

   // src/pages/Events.tsx, trimmed
   const { eventLimit, batchSize, isLoadingMore, loadNextPage } = useEventPagination({
     defaultLimit: settings.defaultEventLimit || 100,
     persistKey: paginationKey,
   });

   const { events: scopedEvents, errors: profileErrors, isLoading, isFetching, refetchAll } =
     useScopedEvents({
       filters,
       limit: eventLimit,
       monitorId: effectiveMonitorId,
       isGroupFilterActive,
       favoritesOnly,
       tagIdsByProfile,
     });

``useScopedEvents`` (``src/hooks/useScopedEvents.ts``) runs one
``getEvents(getSession(p.id).client, p.id, { ...filters, limit })`` query per
profile in scope and merges the pages by time. Like the monitor list, it has
no ``isAuthenticated`` gate, and a failed profile becomes one entry in
``profileErrors``. The page branches on ``profileErrors.length`` rather than
on one query's ``error``.

These are plain queries, not ``useInfiniteQuery``. Pagination is a
growing ``limit``: Load More adds ``batchSize`` to ``eventLimit``, which
changes the query key, which fetches a longer list from the top. Each query's
``placeholderData`` keeps that profile's previous page on screen while the
longer one is in flight, so the page does not blank out and scroll to the top
between pages.

``useEventPagination`` takes a ``persistKey`` built from the query key with
the limit zeroed out. Opening an event unmounts the Events page, so a
component-local count would collapse back to the first page on the way back
(refs #197). The key identifies the result set, so changing a filter still
resets to page one.

Filter state lives in ``useEventFilters()`` (``src/hooks/useEventFilters.ts``),
which returns both the filter values and their setters. Rendering is
``EventListView`` or ``EventMontageView`` from ``src/components/events/``.

``EventListView`` maps over the events and renders them all. It is
deliberately not virtualized. Virtualization with ``@tanstack/react-virtual``
was attempted twice and produced blank rows and stale text in the recycled
row components both times. Do not re-attempt it without a plan for those two
failures.

Timeline
--------

**Location**: ``src/pages/Timeline.tsx``

Events drawn on a hand-rolled HTML5 ``<canvas>`` (``TimelineCanvas.tsx``).
Rows group by monitor and take their color from ``getMonitorColor(rowIdx)``
in ``timeline-layout.ts``, so the color tracks a monitor's row position, not
its id. Zoom, pan, quick-range buttons, and an interactive scrubber sit on
top. The renderer
(``timeline-renderer.ts``), viewport (``useTimelineViewport.ts``), gestures
(``useTimelineGestures.ts``), and hit-testing (``timeline-hit-test.ts``) are
separate modules so each can be tested without a canvas.

The page itself is composition. ``src/hooks/useTimelineData.ts`` owns the
events query (with per-monitor fan-out when a cause filter is active), the
live-mode notification subscription that injects synthetic events, and the
debounced refetch that follows one (``TIMELINE.liveRefetchDebounceMs``,
2000 ms, long enough for ZoneMinder to index the event). Detection category
state and filtering live in
``src/components/timeline/useDetectionCategories.ts``. The filter card
(``TimelineFiltersPanel.tsx``), control row (``TimelineToolbar.tsx``), and
statistics row (``TimelineStats.tsx``) are separate components.

Alarm markers come from ``src/hooks/useTimelineAlarmFrames.ts``. On a
monitor set to Record or Mocord, back-to-back 5-10 minute events cover the
whole day, so the bars alone don't show when motion happened. For the loaded events whose ``AlarmFrames`` is above
0, the hook requests frames with ``Score >:0`` (``getAlarmFrames`` in
``api/frames.ts``) one block of event ids at a time
(``TIMELINE.alarmFramesBucketSize``, 50 ids), newest block first, and pins
each frame to its event at the event start plus the frame's ``Delta``. Each
request scans every frame row of its events, since only ``EventId`` is
indexed, so a shared ``createLimiter`` (``lib/async-pool.ts``) lets at most
``TIMELINE.alarmFramesConcurrency`` (2) run at once and a failed block is not
retried. Ten 200-id blocks sent together all timed out on a server with about
1000 events a day. A block's query never
goes stale and sits outside the ``timeline-events`` key prefix, so the page's
auto-refresh doesn't refetch it. Its key carries the block's count of alarmed
events and their total ``AlarmFrames``, which only changes while an event in
it is still in progress, so only that block fetches again. The request filters on ``EventId`` rather than
``TimeStamp`` because the Frames table is keyed ``(EventId, FrameId)`` with
no index on ``TimeStamp``, so a time filter scans the whole table and timed
out on a server with months of frames. Delta is relative to the event, so
this needs no timezone conversion. The renderer turns those into dark ticks
inside the bar through ``alarmTicks`` (``alarm-ticks.ts``), merging frames
that land on one pixel and scaling the tick's strength with score up to
``TIMELINE.alarmScoreCap``. While the switch is on, the hook marks
Continuous events ``subdued``: the renderer draws their bar at
``TIMELINE.subduedBarAlpha`` and their ticks in the monitor's colour, so on a
continuous-recording row only the alarms stand out. Other bars keep their
colour and get black ticks. The toolbar's siren button flips the
``timelineAlarmMarkers`` profile setting (on by default). While it is off the
frames query is disabled, so nothing is fetched.

Each row's eye button calls ``toggleMonitorSelection`` on the Timeline's
monitor filter. The page applies the selection to the events it already has
before the refetch lands, so the row goes at once, and ``useRowCollapse``
(``row-collapse.ts``) keeps a leaving row in place while its height shrinks
over ``TIMELINE.rowCollapseMs`` (200 ms), so the rows below slide up. The
renderer, the hit test and the label sidebar all lay rows out from the same
per-row heights (``rowGeometry`` in ``timeline-layout.ts``). The animation
is skipped under ``prefers-reduced-motion``.

Toolbar buttons and TV d-pad commands reach the canvas through a single
``ViewportAction`` prop shaped ``{ type, seq }``. The canvas runs the named
action (reset, zoomIn, zoomOut, goToNow, panLeft, panRight, followNow) once
per ``seq`` change. Passing the action as a plain prop rather than calling a
method on the canvas keeps the parent free of a ref into the child, and the
counter is what makes two identical actions in a row distinguishable.

ProfileForm
-----------

**Location**: ``src/pages/ProfileForm.tsx``

Creates a ZoneMinder server profile: name, portal URL, credentials, optional
manual API/CGI URLs, optional go2rtc URL, and self-signed certificate trust.
A QR scanner can fill the fields from another device. The first profile the
app has ever seen is pre-filled with the ZoneMinder demo server.

This page only creates. It has no ``:id`` parameter and no update path.
Editing an existing profile happens in a dialog on ``Profiles.tsx``, which
calls ``updateProfile`` from the profile store. When the save changes the
portal, API or streaming URL, ``updateProfile`` also calls
``resetProfileQueries`` (``stores/query-cache.ts``), so no data cached from the
old address stands in for the new server. ``ProfileForm`` reads
``useSearchParams`` rather than ``useParams``, and uses it for one thing:

.. code:: tsx

   const [searchParams] = useSearchParams();
   const returnTo = searchParams.get('returnTo') || '/monitors';

Testing the connection is a separate action from saving.
``handleTestConnection`` runs discovery against the portal URL behind an
``AbortController``, applies the self-signed-certificate trust setting before
any network call, and reports through ``toast``. Only after that does
``addProfile`` run, which is ``async`` and returns the new profile's id, so
that per-profile settings (the accepted certificate fingerprint, for one)
can be written against it before ``navigate(returnTo)``.

Secondary views
---------------

**Logs** (``src/pages/Logs.tsx``) shows zmNinjaNg's own in-memory logs or the
ZoneMinder server's, switched by a ``LogSource`` of ``'zmng' | 'server'``, and
filtered by level and component. Both can be exported or shared to a file.

**NotificationSettings** (``src/pages/NotificationSettings.tsx``) configures
push: Event Server mode over a WebSocket, or Direct mode polling the ZM
Notifications API, plus per-monitor filters.
**NotificationHistory** (``src/pages/NotificationHistory.tsx``) lists past
notifications with read status and thumbnails, and navigates to the event on
tap.

**Server** (``src/pages/Server.tsx``) reports every server in the cluster:
version, load, storage areas, daemon status, and the ZM run-state controls.

**Profiles** (``src/pages/Profiles.tsx``) switches, edits, and deletes server
profiles.

**Settings** (``src/pages/Settings.tsx``) renders six sections, each a
component under ``src/components/settings/``: ``GeneralSection``,
``LiveStreamingSection``, ``EventsPlaybackSection``, ``NetworkSection``,
``AssistantSection``, and ``MoreSettingsSection`` (one link, to the
Notifications page). The page follows the two
setting scopes described in :doc:`03-state-management-zustand`. Rows at the
top of a section are selection-scoped and save through the page's
``update``, which writes the aggregate's bucket when an aggregate is
selected and the current profile's otherwise. Server-scoped rows sit in a
``SettingsSubCard`` and save to that one profile, through ``updateServerScoped`` or ``updateSettings(serverProfile.id,
...)``. With an aggregate selected, a ``ProfilePicker`` above the first
section (marked ``data-settings-search-keep``) chooses that profile,
defaulting to the first one in scope. With one profile selected it is the
current profile. The
aggregate-only rows (``AllServersStreamingSection`` and
``AllServersPerformanceSection``, a disclosure row) sit in a second sub-card
in ``LiveStreamingSection``. A section puts its server sub-card as the last
child of its ``SettingsCard``. With one profile selected the sub-card is a
``data-settings-rows`` group inside that card, so its rows continue the card
with the usual divider; search filters the group's rows the way it filters a
card's. While aggregating, ``SettingsAggregateContext`` (``settings-search.ts``,
provided by the page) makes the card lift the sub-card out below itself, where
it draws a quiet "For <name>" divider, naming the picked profile or the
aggregate, above its rows in a card of their own. A sub-card outside any card,
such as Ninjii's, draws its own card. Only the six sections use ``CollapsibleSection`` headers; anything
folding inside a section is a disclosure row. The Settings page
test checks that every server-scoped row renders inside a server sub-card
and no selection-scoped row does.

The search field in the Settings header filters the rendered page, not a list
of setting names (``filterSettings`` in
``src/components/settings/settings-search.ts``). It shows each direct child of
a ``SettingsCard`` whose text contains the query, and hides the rest, along
with cards and sections left empty. A new setting is searchable without any
registration if it follows two rules:

- Put the whole setting, label and any note under it, in one direct child of a
  ``SettingsCard``. Text outside a card row or a section label is never hidden.
  Content that should stay visible during a search, such as the aggregate
  server picker, carries ``data-settings-search-keep``.
- Anything that folds must open while searching, because collapsed content is
  unmounted and has no text to match. Call ``useSettingsSearching()`` and OR it
  into the open state, and set ``aria-expanded`` on the toggle.
  ``CollapsibleSection`` already does both.

``src/pages/__tests__/Settings.test.tsx`` and ``Settings.allmode.test.tsx``
check both rules over the whole page with a search active, and
``src/components/settings/__tests__/settings-search.test.tsx`` fails when a
settings file renders a ``Collapsible`` or ``aria-expanded`` without calling
``useSettingsSearching()``.

**DeveloperNotice** (``src/pages/DeveloperNotice.tsx``) lists notices fetched
from a feed, unread first.

Common page patterns
--------------------

Profile requirement
~~~~~~~~~~~~~~~~~~~

Most pages need a selected profile. Read it through ``useCurrentProfile()``
(``src/hooks/useCurrentProfile.ts``), which returns
``{ currentProfile, settings, hasProfile }``. The Zustand store holds only
``currentProfileId: string | null`` plus the profile list; there is no
``currentProfile`` field on the store to select.

.. code:: tsx

   const { currentProfile, settings } = useCurrentProfile();

If you only need the id, select it directly rather than deriving the whole
profile:

.. code:: tsx

   const currentProfileId = useProfileStore((state) => state.currentProfileId);

Naming the active aggregate
~~~~~~~~~~~~~~~~~~~~~~~~~~~

A virtual profile is a stored group, so its label is the name the user gave
it. The localized ``profiles.all_servers`` label is the legacy fallback for
the retired All Servers sentinel, which has nothing stored behind it and is
migrated away on rehydrate (refs #337). Nothing should branch on that in a
component.

While a surface is describing the aggregate it is already in, take the name
off the scope:

.. code:: tsx

   const scope = useProfileScope();
   const aggregateName =
     (scope?.mode === 'all' ? scope.aggregateName : null) ?? t('profiles.all_servers');

``aggregateName`` is ``null`` only for the retired sentinel, which is why the
localized label is the fallback rather than a value the hook invents. Settings
uses this for its aggregate section headings.

When a surface names an aggregate it is *not* in, the scope cannot answer:
the profile switcher and the Profiles page both announce the aggregate they
are switching to, before the switch. Use ``useAggregateLabel``
(``src/hooks/useAggregateLabel.ts``), which resolves any aggregate id:

.. code:: tsx

   const aggregateLabel = useAggregateLabel();
   const name = aggregateLabel(profileId); // the group's name

An id with no group behind it (deleted in another tab, hand-edited storage)
falls back to ``profiles.select_profile`` rather than an aggregate label, matching
``useProfileScope``, which collapses that id to no scope at all.

Loading and error states
~~~~~~~~~~~~~~~~~~~~~~~~

.. code:: tsx

   if (isLoading) return <DetailPageSkeleton />;
   if (error && !data) return <ErrorBanner message={resolveQueryError(error, t)} />;
   if (!data) return <EmptyState icon={Video} title={t('monitors.no_cameras')} />;
   return <Content data={data} />;

``DetailPageSkeleton`` and ``ErrorBanner`` come from
``src/components/ui/query-state.tsx``, ``EmptyState`` from
``src/components/ui/empty-state.tsx``. The ``&& !data`` on the error branch is
the pattern from Monitors and Events: a failed background refetch should not
discard data the user is already looking at.
