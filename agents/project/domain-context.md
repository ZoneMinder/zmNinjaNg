# ZoneMinder domain context

Verified project intelligence for writing code: API quirks, platform
behavior, and approaches that already failed. Read before working on the
subsystem it covers. Feed new entries through the self-improvement protocol
(AGENTS.md M5) when a session learns a durable project fact the hard way.
Entries carry no personal data, hostnames, or addresses. If an entry stops
matching reality, fixing it is a protocol change like any rule edit.

## ZoneMinder API

- `/monitors/alarm/id:N/command:*` runs `zmu` on the host that gets the call, and `zmu` needs `/dev/shm/zm.mmap.N`, which only exists on monitor N's own server. On a multi-server cluster, send it to `getApiUrlForMonitor(ServerId, profileId)`; the wrong host logs `Can't connect to capture daemon` in ZM and returns `{status:"false",code:255}` with HTTP 200 (refs #585).
- Events index filters: `Id IN (...)` works; the `Id:csv` form does not.
  For tags use `TagId:1,2,3` (1.38.0+, the first release with tags): any of
  the listed tags, each event once, correct count. `Tags.Id` accepts a single
  value only. Neither combines with `Id IN`.
  Repeating `MonitorId` params ORs them. Filter URLs cap out near 8KB;
  batch long id lists.
- `/logs.json` and `/logs/index/<segments>.json` ignore filter segments
  (`TimeKey >=:`, `Component:`, `Level:` all return every row on 1.39.41)
  and return oldest first. Only `sort`, `direction`, `limit` and `page`
  apply, so the Logs page sends `sort=TimeKey&direction=desc` and pages
  back (refs #627).
- `monitors.json` returns the full monitor row to any account that can view
  the monitor: `Path`, `User`, `Pass`, `ONVIF_Password`, `Options`. There is
  no per-field ACL, so an unprivileged account reads every camera's
  credentials straight from the API. Nothing app-side can prevent that; the
  app's job is to not widen it by logging or displaying those values
  (refs #307).
- A camera password lives inside `Path` as URL userinfo
  (`rtsp://user:pass@host/stream`), and pre-1.38 servers have no other field
  for it. `lib/security/url-credentials.ts` is the only place that knows how
  to find it; both the log sanitizer and the monitor settings UI go through
  it.
- Alarm state (`monitors/alarm/id:{id}/command:status`) comes from the motion
  score alone, never from recording mode. A `Recording=Always` monitor with an
  open `cause: Continuous` event still reports `0` (IDLE), verified against
  1.39.18; it reports ALARM/ALERT on motion like any other monitor. `TAPE` (4)
  existed only before its removal in 1.37 dev, where a continuous recorder sat
  in it while quiet. So "always recording" never means "always alarming", and
  `isAlarmingState` covers the legacy case already.
- Event Server v7.0.22 and later always sends a real `eid` in pushes. The
  historical fake-eid bug (a `Date.now()` value where an event id belongs)
  was app-side tray handling, not the ES.
- A zone's `Coords` are pixels or percent of the frame and no field says
  which. The zone's `Units` column (`Pixels` / `Percent`) describes the
  analysis parameters (`MinAlarmPixels` and friends), not the coordinates, and
  its column default is now `Percent`, so a zone carried over from an older
  server reads `Units: Percent` over pixel coords. Trusting that field scales
  those coords by a hundred and throws the polygon off the frame. ZoneMinder's
  own renderer decides by magnitude, in `web/includes/Zone.php`'s
  `svg_polygon`: any point above 100 makes the whole zone pixels, everything
  at or below is percent. Match it, corner included (a pixel zone inside the
  top-left 100x100 reads as percent), so a zone looks the same here as in
  ZoneMinder's zone editor. 1.39.18 writes percent, so a full-frame zone reads
  `0,0 100,0 100,100 0,100`; percent values carry two decimals, so parse them
  as floats, and scale before rotation, which works in pixel space.
- `ajax/control.php` has no denial branch. A PTZ command the account may
  not send is answered with 200 and an empty body, so there is no refusal
  for the client to catch; PTZ is gated proactively on permissions or not
  at all (6161352f).
- Control definitions arrive with their axis flags coerced to strings, and
  a server may send a JSON boolean or an empty column, which lands as
  `'false'` or `''`. Gate capability on `=== '1'` rather than `!== '0'`,
  and treat only an absent field as capable (343bd334, 26054e6f).
- A server that prunes deletes events underneath an open list, so a card
  can outlive the row it describes and a PUT to that id answers 404. Treat
  that as the event being gone and refresh the list, not as a failed write
  (8002b74c). `isNotFound` lives beside `createHttpError`.
- `Frames` has an index on `EventId` and none on `TimeStamp`, so a time filter
  scans the whole table and times out on a server with months of events.
  Filter by event id range, in small blocks, two requests at a time: every
  request still reads all frame rows of its events (e30137bc9, 42d236b93).
- `DiskUsedSpace` is total minus available, so it counts the blocks ext4
  reserves for root. Show free space, which matches `df`. `getDiskPercent`
  measures the disk that holds `ZM_DIR_EVENTS`, not the storage areas
  (2bff0009e).
- `POST /notifications.json` is not an upsert: the token is unique, and a
  second POST answers 500. Register a token once and PUT after that. FCM
  registration is native-only; off native, direct mode is the event poller.
  Four fixes on one badge came from showing the toggle instead of the
  registration or poller state (0bf1caf77, 9e00f0ee1, 1a4ceadb9, 6b890bbe1).

## Streaming and media

- A live connkey belongs to one profile, host and token. When any of them
  changes, mint a new key and remount the player: a second request on the old
  key waits for seconds to minutes. An `<img>` removed from the page keeps its
  MJPEG request open, and Chromium holds the next request for that URL for
  about 20s, so clear its `src` on detach (9038e70b4, 5eb2346b2, 1b3cd76f5,
  47a5b0cff). Event playback is the opposite: a token refresh must keep the
  stream and position (42933938e, 422a9f921).

- Multipart MJPEG renders fine inside `<img>` on WKWebView (iOS and macOS)
  and Chromium. The data-URL rendering workaround exists only for
  WebKitGTK on Linux (Tauri), where streaming leaks NetworkProcess memory
  and `ImageDecoder` is absent. Do not extend the workaround to other
  platforms.
- Stream teardown sends `CMD_QUIT` for the previous connkey before starting
  a new stream, on every path: unmount, profile switch, manual retry, and
  tab-visibility resume. Missing one path leaves stale ZMS processes on the
  server (ee8a7c9d, bef8c42d, e261e539).
- `zms` exits mid-event when it cannot serve a frame, after painting the
  reason ("Failed getting frame") into the MJPEG stream as its last frame.
  The `<img>` shows no error for that: it keeps the frame forever. The only
  client-side signal is the status query, which a connkey with no process
  behind it answers without `progress`/`duration`. Monitors that store video
  without JPEGs hit this most, since `zms` then has to decode the video.
- `zms` serves `mode=single` out of shared memory without calling
  `setLastViewed()`, so `zmc` sees no viewer. A monitor whose `Decoding` is
  `Ondemand` stops decoding ten seconds later, and every later snapshot
  repeats the same frozen frame (#383). `mode=jpeg&frames=1` runs one pass
  of the streaming loop, which does mark the monitor viewed, so snapshot
  polling uses it for `Ondemand` only. It is the expensive request: a zms
  streaming pass and a decoder wake per poll, and on a server with 74
  `Ondemand` cameras it is what made the montage crawl (forcing
  `mode=single` on a device filled it markedly faster, #507). `Always`,
  `KeyFrames` and `KeyFrames+Ondemand` keep a recent picture decoded with
  nobody watching and stay on `mode=single`; keyframe tiles advance a
  keyframe at a time. Do not add a user switch that sends `mode=single` to
  `Ondemand`: it fills fast and then freezes (#509, reverted in #510).
  A missing `Decoding` field means a server older than the field, which is
  also older than `frames=`: unknown parameters are only logged, so such a
  request would stream forever. `frames=` reached `zms` during 1.37.61
  development (January 2024), after `Decoding` did, hence the version floor
  as well. Snapshot requests carry no connkey: nothing commands them, and a
  connkey makes a `frames=1` request open a socket per poll.
- ZM answers a CMD_QUIT with HTTP 200 and puts the fault in the body, so a
  discarded response hides a plain-language diagnosis. "Socket
  /run/zm/zms-<connkey>s.sock does not exist ... either zms did not run, or zms
  exited early" means no `zms` process stood behind that connkey. All three
  quit paths route through `quitAndReport` and log it at WARN; never log the
  control URL, which carries the access token. #507.
- An event stream with `replay=single` loops back to frame one at the end
  instead of exiting (use `replay=none` to play once: zms pauses on the last
  frame and CMD_QUERY reports `paused: 1`, progress == duration), and the
  last CMD_QUERY before the loop can read under 0.99 of `duration`
  (31.23/31.71 at 2x with a 2s poll). Detect the end by
  progress going backwards too. A sub-second event (0.83s, 44 frames) never
  opens its control socket: every CMD_QUERY gets the "Socket ... does not
  exist" body while the stream keeps sending bytes (392MB in 40s). Only a run
  of stateless answers ends it. With `replay=none` the same event opens its
  socket and pauses at the end. `useZmsEventProgress`, #534.
- `zms` answers 503 once its streaming daemon is saturated, and a profile
  switch is when that happens: the outgoing profile's quits are awaited but
  their replies time out at 3s (`cmdQuitTimeoutSeconds`), so the incoming
  profile opens a screenful of streams while the old processes still hold
  slots. They free within seconds, so a young stream retries on a flat quick
  interval that does not spend its give-up budget
  (`lib/monitor/reconnect-backoff.ts`); climbing the ordinary exponential
  curve through that window left a wall of tiles blank for ~20s.
- Electron background/occlusion process switches do not fix MJPEG going
  blank on occluded windows; tried and reverted (69990402). The fix is
  stream-level reconnect on focus or visibility return (f7a8292e).
- Hiding the `<img>` until it loads (#352) is what keeps WebKit's broken-image
  glyph off screen, so never reveal a half-loaded element to show progress.
  Change the placeholder behind it instead: a tile waiting on a picture renders
  a skeleton, and only a tile that has errored renders the VideoOff icon. The
  two were the same icon until #507, which made a montage that was merely slow
  (six connections per host, ~76 tiles) indistinguishable from a broken one.
  `derivePlayerViewState` carries this as `awaiting-frame` vs `no-video`.
- A minted connkey is not a frame. Gate an `<img>`'s visibility on a `load`
  for the src it currently holds, never on the URL existing: the element
  keeps a dead stream's last frame (which may be half written) with no error
  event, and on a mobile resume WebKit re-fetches images it evicted while
  backgrounded against connkeys that are now dead, painting its broken-image
  glyph before any error event lands. Alt text on a stream image is what the
  browser draws beside that glyph, so keep it empty (#352).
- A browser allows six concurrent connections per host over HTTP/1.1, and
  `ZM_MIN_STREAMING_PORT` is the only thing that spreads streams across more
  than one pool. Measured identically in WKWebView and Chromium: of 74 `<img>`
  pointed at one host, exactly 6 reached the server and the other 68 sat in the
  queue with neither a `load` nor an `error`. Snapshot mode is not immune,
  because reassigning a pending `<img src>` cancels that load silently - no
  `error` fires - so a refresh tick that reruns every tile cancels and requeues
  work that was about to finish. With 74 tiles, a 3s interval and a 1.2s server,
  12 tiles painted in 14 seconds and nothing was reported; the same test against
  a 300ms server painted 112. A snapshot tile therefore skips its tick while its
  own request is in flight (`snapshotInFlightCeilingMs` bounds the wait). #507.
- The bound on how many tiles compete for those six connections is a page
  (`monitorsPerPage`, `lib/monitor/paging.ts`), not anything derived from where
  a tile sits. Position-based gating
  was built and removed; `out-of-scope.md` says why (#507, #512-#515).
- `visibilitychange` alone is not a reliable resume signal on native: the
  WebView suspends with the app and is not obliged to report an app state
  change as a visibility change. Pair it with Capacitor `appStateChange`.
  Notifications learned this in #274 and streams re-learned it in #352.
- Tauri snapshot thumbnails fetch as blob URLs, or WebKitGTK leaks sockets;
  same constraint as the MJPEG workaround, separate code path (7e121140).
- iOS video.js fullscreen: CSS overrides cannot reliably intercept the
  video.js toggle; native iOS fullscreen is the working approach, and the
  `capacitor://` status banner is the accepted tradeoff (efda381a).
- Do not skip HLS on Tauri for CORS: the CORS failure is a dev-mode origin
  artifact; let video.js try HLS and fall back to ZMS (b4299c59).
- `videojs-markers` is called as a plugin method (`player.markers(...)`)
  and initialized once per player instance; per-render re-init breaks
  markers (d0b251f7). Player `CMD_QUIT` teardown also guards React
  StrictMode double-invoked effects (fe042a14).

## Montage layout

- `react-grid-layout` keeps `compactType: 'vertical'` and
  `preventCollision: false`; the other values silently break resize
  handles, tried and reverted same-day (582b3a85, 1685ff90).
- Responsive drag/resize montage editing (phone reorder, tablet targets)
  was built and reverted for a "use a larger screen" toast; montage editing
  stays desktop-only by design (90a7e1da). Do not re-attempt without a
  materially different approach.
- Compact/density-mode CSS overrides scope to the compact-mode container,
  never bare element or utility selectors; global overrides bled into
  unrelated views three times (86e7c984, 7e69c0d7, 17613d3e).
- `react-grid-layout` clones every child with `ref: this.elementRef`, which
  REPLACES a ref put on that element. Anything needing a tile's DOM node
  (IntersectionObserver, measurement) puts its ref one level in, and any
  test mock of the grid clones with a ref too, or it calls refs the real
  grid swallows (c8d0d833).
- A ref-callback cache keyed by id must outlive a detach. Deleting the
  entry when React calls the ref with null hands the next render a
  different callback, which React treats as a new ref: detach, delete,
  re-attach, forever. StrictMode's own attach/detach/attach on mount
  starts it (c8d0d833).
- Four fixes came from using the rendered tiles as the montage's monitors.
  That list is cut by the page, the stream cap, the applied template and the
  server section. Fill from the visible monitors, and merge a section's drag
  into the stored layout (df52d8e0d, f663e484b, b155ef687, 45cc8a6fd).
- Outside fullscreen the montage scroller is as tall as its content. A height
  read from it grows without end, or stays 0 when the grid loads empty.
  Measure from its top to the window bottom, and again when a banner above it
  appears (2c7761817, 297ce98c8, ff9aa18a7).

## Auth and tokens

- A refused login carries status 401; a login that never reached the server
  carries no status. 401 is never retried and reads "Authentication required",
  so one swallowed network error leaves the page stuck (dede0ba6f, e0f74fd69).

- Dedupe, no-credentials-in-URLs, and secure-storage rules live in the
  Auth tokens contract. Incidents behind them: independent refresh
  triggers double-POSTed and the second 401ed the rotated token,
  force-logging the user out (26b9e6a9, 19fb60e1); a refresh token in
  `?token=` leaked into server logs (e1393724); plaintext fallback on
  secure-store failure became drop-and-re-auth (a2cc647d). Web at-rest
  crypto is obfuscation, not confidentiality.
- ZoneMinder streams carry the access token in the query string, not a
  header: `img`/`video` elements cannot set one. `lib/zm/url-builder.ts`,
  `api/events.ts`, and `services/discovery.ts` append it by design and
  `sanitizeLogMessage` redacts it on the way to a log. Do not "fix" it out
  of stream or playback URLs; every feed and event replay breaks. The
  Auth tokens contract forbids refresh tokens there, not access tokens.
- `login.json` hashes the password server-side: ~0.6s a call against the
  test server, twenty times any other endpoint. Never log in twice for one
  action. Discovery returns the login it performed as `loginResponse`, and
  the add-server form installs it with `setTokens` (#416); the edit-profile
  path still relies on discovery's own login for its `cgiUrl`.
- A ZoneMinder server with auth disabled returns login success with no
  tokens: track `requiresAuth` explicitly instead of deriving freshness
  from token presence, or no-auth servers refresh-loop forever (cf0d3b8f).
- A profile with no stored credentials never logs in, and login is where
  the server version arrives. `bootstrapAuth` fetches
  `/host/getVersion.json` for that path; without it every version-gated
  branch (the `frames=1` snapshot shape, run-state detection, the Server
  page) silently took its legacy arm on public servers (#461).

## Platform quirks

- iOS WKWebView can stop updating `env(safe-area-inset-*)` after rotation;
  `main.tsx` recomputes them manually. Do not remove that workaround.
- Separately: do not add JS `orientationchange` handlers on iOS (video
  resume, viewport-meta toggling). They interfere with WKWebView's layout
  pass and desync safe-area insets; tried and reverted (d1112e17,
  54af0cfe). CSS-only rotation fixes are the supported path; HTML5 video
  pausing on rotation is accepted behavior.
- iPhone in landscape sends one small `touchmove` with most taps. Radix
  modals' `react-remove-scroll` cancels any `touchmove` over content that
  cannot scroll, and WebKit then drops the click: dialog buttons ignored
  most landscape taps. Fixed by `lib/tap-jitter-guard.ts` (iOS only, stops
  in-slop moves at window capture). Diagnose dropped taps by logging
  `touchmove` count and `defaultPrevented` per tap, not by position (#534).
- The iOS build also runs on Apple Silicon Macs ("Designed for iPad"), and
  iPads take trackpads: `Capacitor.isNativePlatform()` and
  `'ontouchstart' in window` are true while input is a mouse. Mouse
  clicks there send no touch events, so a touch-only path must never be
  the only way a click lands. `@use-gesture` with
  `pointer: { touch: true }` plus `filterTaps` ate every click in the
  container (#582); `filterTaps` stays off when touch events exist
  (`Platform.hasTouchEvents`). Reproduce from Xcode with the "My Mac
  (Designed for iPad)" destination; Safari Web Inspector attaches to
  debug builds. Gate: `app/src/hooks/__tests__/gesture-click-through.test.tsx`.
- On-device WebLLM crashes iOS WKWebView (about 2GB jetsam limit). It is
  gated off on iOS; remote Ollama is the supported path there.
- Google Play's native debug-symbols warning for Android builds is inherent
  to stripped Google dependencies and cannot be cleared.
- Capacitor 8's core `SystemBars` plugin owns the Android window chrome and
  re-asserts it on every configuration change: it re-applies the bar style
  it is tracking, and its `setStyle` finishes by repainting the decor view
  with the theme's `windowBackground`, which follows OS night mode rather
  than the app theme. Anything written directly to the insets controller
  or the window background is overwritten on the next rotation. Drive icon
  style through `SystemBars.setStyle` from the web layer so the tracked
  style is the one it re-applies; restore the window colour after a
  configuration change, posted so it queues behind the plugin's handler;
  order any direct window write after `setStyle`. Five fixes on one plugin
  before this was understood (68eab240, 2672c108, 7d3d8fb4, e1f55af0,
  aaf4dbfd).
- On the Android WebView `env(safe-area-inset-*)` is unreliable: 0 below
  WebView 140, 0 under enforced edge-to-edge on Android 16. Capacitor
  injects `--safe-area-inset-*` inline on `documentElement`, so `--sai-*`
  resolves through that first and `env()` second (aaf4dbfd). The md layout
  shields the top inset with a sticky opaque strip, not padding: padding
  scrolls with the content and pages rendered behind the status bar
  (34cb62d7, 4c6f2ecd).
- Android's `HttpURLConnection` error text reaches the user verbatim
  through Capacitor, leading slash from `InetSocketAddress.toString()`
  included. Detect "unreachable" structurally, an `HttpError` with no
  `status` never received a response, and take the host from the request
  URL, never from the message; matching wording would encode four
  platforms' prose (65f7a963).
- On touch, WebKit counts a tap that reveals content as a hover and drops its
  click. The sidebar handle was `opacity-0` until hover, and the first tap on
  any menu item only highlighted it (78b336892).
- Native HTTP accepts any certificate once self-signed trust is on; the
  WebView refuses one that is not pinned. A stream check over native HTTP
  passed while every tile was blank, so check with an image load (c94fe3c23).
- In landscape an iPhone reports side insets, and taps under the island reach
  no element. Anything fixed to a screen edge subtracts `--sai-left` and
  `--sai-right` (b975ef8f8, 290c5d76d). Android reports none there, so corner
  buttons need their own padding (4c02bfb17).
- `@capacitor-firebase/messaging` drops the delivery time of tray
  notifications. The app's `DeliveredNotifications` plugin reads it
  (dd6f3f2ae).

## Libraries and state

- A changed query key arrives pending with no rows. If the page then returns
  its skeleton, open popovers and focused fields unmount. `useQueries` builds
  an observer per key, so `keepPreviousData` has nothing to keep; hold the
  last page yourself, as `useScopedEvents` does. Typed values stay local until
  Apply (71aa8e3a3, 1876a0bc4, 00b3bcdfc).
- A quick range means "until now". Store the range's hours beside its dates
  and pass a restored filter through `withFreshQuickRange`, or new events fall
  past the saved end (84c7fa45f, 3628ca21d, 8c2911497).

- React Query v5: disabled queries report `isLoading: false`. Gate
  self-heal and reset effects on `isSuccess`, never on `isLoading`.
- List virtualization of EventListView and Logs with
  `@tanstack/react-virtual` failed twice (blank rows, stale text). Do not
  re-attempt without a materially different approach.
- The React Compiler lint reports at most one violation per function and
  only file-scoped `eslint-disable` comments silence it; fixing one
  violation can reveal the next on the same function.
- `MonitorDetail` and `EventDetail` stay mounted across a route param
  change: the route elements carry no `key`, so stepping between ids keeps
  every piece of per-visit state (the zoom, the MP4-to-ZMS fallback flag,
  anything in `useState`). Per-visit state resets from an effect on the id
  or it leaks onto the next entity (4e447581, 200d805d, ec43a4dd). Keying
  the route instead would remount the player and mint a fresh connkey on
  every step.
- use-gesture carries a gesture's `offset` over from its last run, and
  nothing outside the gesture updates it. When state that the gesture drives
  can also change elsewhere (a reset, zoom buttons), the config needs
  `from` reading that state, or the next pinch starts at the old scale
  (#489).
- The scroll pad's automatic trigger was wrong twice, a free-pixel threshold
  the player's `100svh-7rem` cap could never satisfy and then a coverage
  ratio, and became a remembered per-profile setting (524d45a5, 500cae59,
  1a0b5139, 7a6e72c5). Do not re-attempt auto-measurement. The underlying
  problem was `touch-action: none` at every zoom level; it now follows the
  zoom (`pan-y` unzoomed, `none` zoomed), which is what let a finger scroll
  from over the feed (e3e11b4f, 4956078f).
- Compact mode rewrites Tailwind utility classes, not arbitrary values, so
  a `pt-[2rem]` beside a compacted `h-8` opens a gap. Toolbar clearance
  reads `--fullscreen-toolbar-h`, overridden in the compact block beside
  the rule it tracks (6882898c). Fullscreen montage tile math excludes the
  overlay header, which takes no flow space (267d8453).

## Hardware and CI limits

- Every monitor on the CI test server has `Controllable: 0`, so PTZ is
  untestable in CI; PTZ verification is manual.
- PTZ `HoldButton` must stop the command on unmount, or a held camera
  keeps panning.

## Assistant and LLM backends

Model choice, backends, reasoning switches, measured behavior patterns,
and the eval harness live in `agents/project/llm-models.md`; tool-loop
conduct (grounding, error feedback) lives in the Assistant tool loop
contract. Remaining code-path facts:

- Tool-call markup the parser does not recognize (Hermes XML, bare
  name/arguments JSON) is a parse failure that triggers self-repair retry;
  it never renders verbatim as the chat answer (2e28e5fc).
- Regex "call a tool" nudges are English-only by construction; gate them on
  `ToolContext.locale` and give other locales a language-neutral reminder
  (e74bcb84).
- Time windows use copy-interpret-compute (refs #265): the model copies
  the user's phrase verbatim, `window-interpreter.ts` maps it to fields,
  `resolveWindow` does arithmetic. Never regress to direct fills or
  app-side phrase regexes (deleted twice); the measured why lives in
  `llm-models.md`.
- Counts computed from a truncated page are not facts, and the model drops
  qualifiers such as "(listed rows)". A truncated result either fetches the
  real totals (`pagination.totalCount`, one count query per monitor,
  capped) or omits the field so there is nothing to misquote. A `when`
  phrase that resolves to no window is a corrective error, never a silent
  unfiltered query (e657f33e, 17b83354, 7c36ff0f).

## All-profiles facts (refs #337)

- ZoneMinder's alarm-status endpoint is single-monitor only (no batch
  form): live alarm views fan one query per monitor, so aggregate
  surfaces must cap and stagger the watched set (see the Aggregation
  contract and `LIVE_ACTIVITY.allModeMaxWatched`).
- Monitor and event ids collide across servers as a matter of course;
  any aggregate-keyed state needs `monitorCacheKey` composites. Six
  separate defects came from bare ids before this was standard.
- ES notification payloads carry a profile NAME only when the
  registration set one; ZM direct-mode payloads never carry one. All-mode
  tap handling must tolerate profile-less payloads (falls back to the
  ES-connected profile).
- Multi-server ZM installs route streams at Servers-table hosts that can
  differ from the profile's own URLs; per-profile server maps populate at
  bootstrap and fall back to profile base URLs when empty. A blank `Port` is
  normal on these installs and reaches `buildServerMap` as 0 (`z.coerce`
  turns null into 0); ZoneMinder itself then uses the request's port (refs
  #585). This is also
  why native TLS trust is deliberately global once any profile enables
  self-signed (maintainer decision recorded in the all-profiles spec).
- i18next reserves `{{count}}` for pluralization; interpolating a
  non-plural number under that name works only by fallback and breaks
  silently if a locale later adds `_other` forms. A blanket sed over
  locale files once broke 15 pluralized strings - edit locale keys
  individually.
- The shared live ZM demo server degrades under repeated same-day
  parallel e2e runs (filter-popover timeouts, drifting counts). Five
  events-filter scenarios are bisect-proven pre-existing failures
  tracked in #342; treat new failures against that baseline, not zero.
- An unparented read of the current profile inside a group resolves to the
  aggregate id, which is no profile: `useFreshAccessToken()` answers with
  the empty auth slice and a stream never starts; `useProfileScope().settings`
  reads a bucket nothing writes server-scoped keys into. Every multi-server
  read takes the owning `profileId` as a required prop with no default
  (c4a68a72, 93b56b7b, 9be0f2ef, c64533359, 92de277cd). The last two came
  through an optional argument in `server-resolver.ts`; it is now required, so
  `tsc` finds the next one.
