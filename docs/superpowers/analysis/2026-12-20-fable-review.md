# Fable review of the whole repository, 2026-12-20

Reviewer: Claude (Fable 5.2), orchestrating thirteen Fable pillar agents, each
read-only with a fresh context and a written brief. The orchestrator re-read
the cited source, or re-ran the cited query, for every MED finding below
before publishing it. LOW findings were read by the pillar agent that reported
them and spot-checked by the orchestrator. A finding that two pillars reported
is listed once, under the pillar named in "Where duplicates went".

Scope: the whole repository at `main`, commit `9c5340457`, the commit after
the 2.11.0 release. Measured with `git ls-files` and `wc -l`:

- `app/src`: 560 production files, 91,973 lines; 452 test files, 90,885 lines.
- `app/tests` (browser e2e features and steps): 67 files, 10,462 lines.
- Native shells: `app/ios` 45 files (2,303 lines of Swift and headers),
  `app/android` 95 files (1,798 lines of Java), `app/electron` 9 files
  (1,019 lines).
- `docs/user-guide`, `docs/developer-guide`, `docs/building`: 21,052 lines of
  `.rst` and `.md`. `docs/superpowers`: 46 files.
- `.github/workflows`: 14 workflows. `scripts` and `app/scripts`: 65 files.
- Instruction system: `AGENTS.md` 121 lines, `AGENTS.project.md` 196 lines,
  `agents/project` 1,053 lines in 8 files, `agents/generic` 165 lines.

Excluded: `site/` (the static landing page), `images/`, `notes/`,
`desktop_release_builds/` (one `.gitkeep`), locale file content beyond key
parity, and `docs/superpowers/` beyond its style rules. No pillar's Look-at
column names `site/`. It holds one hand-written `index.html` and media, no
application code, so no pillar was added for it.

Skipped by instruction: nothing. Pillar 12 (Security) was offered to the
maintainer and accepted for this run. It was not assessed in the three earlier
reviews.

Fact-check, same day: six read-only agents re-read the cited source for
every finding. Every finding names a real problem. The corrections are
applied in place: five fixes that would not have worked (P2-7, P6-6, P11-1,
P11-2, P12-2), two findings that were worse than written (P7-1, P8-3), the
P8-5 fix that missed 15 source uses, the dropped half of P13-7, and a set of
counts and lines. Severities and scores are unchanged.

Not run: browser e2e (it needs a ZoneMinder server), device e2e (manual-only
by project rule), any build of a native shell. Every native finding says
whether it needs a device pass.

Repository state at review time: branch `main`, clean working tree, HEAD
`9c5340457`. This report is an untracked file on `main` and was not committed.

## Scorecard

Scores follow the rubric in `.claude/skills/fable-review/SKILL.md`: start at
10, cap at 6.0 when a gate the pillar relies on is red or advisory-only, then
subtract 0.5 for each confirmed MED and 0.2 for each confirmed LOW. A finding
labeled theoretical is listed and carries no deduction. No finding in this
review is HIGH. Pillar 9 reads "red" to include a required check that fails
at startup and never reports (P9-12): it blocks a merge the same way a red
check does, but the rubric does not name that case.

| Pillar | Score | Verdict |
|---|---|---|
| 1. Code clarity | 8.1 | Comments give reasons and the player states are a named union; one pair of ternary ladders gives the sidebar notification dot the wrong label in the error state |
| 2. DRY and reuse | 8.3 | Shared error, empty-state and page components are used on most pages; the per-profile error strip is copied into four files and the Events copy has drifted |
| 3. Contract and rule adherence | 8.7 | The gated clauses of all 21 contracts hold at zero violations; six hardcoded English strings pass the Localization gate, and four gates decide a narrower pattern than their contract states |
| 4. Architecture and modularity | 8.7 | No runtime import cycle in 1,013 files and one query-key factory; the profile store persists its initialization flags, so a warm start skips the loading gate |
| 5. Test quality and automation trust | 7.0 | 5 of 5,103 unit tests lack an assertion; 27 e2e `Then` steps skip on a value read from the UI under test, and the gate meant to stop that sees one spelling of it |
| 6. Runtime performance | 7.9 | Stream teardown and canvas reuse are careful; two `memo` boundaries never hold and timeline pan sets state on every pointer event |
| 7. Native platform integration | 7.6 | Pinning, logging and launch paths are guarded; Android restores a permissive trust manager after the Activity is recreated, and the only native unit test runs in no gate |
| 8. Accessibility and UX robustness | 8.1 | `lint:a11y` is clean and text contrast passes AA in five themes; monitor run state is colour only, and switch tracks sit near 1.3:1 |
| 9. Build, CI, dependency health | 3.8 | Thirteen required checks and zero audit findings; the tamper workflow has failed at startup on its only run, and 14 direct pushes to `main` skipped four PR gates. The 6.0 cap sets most of this number |
| 10. Documentation and handover | 7.7 | 991 of 992 identifiers in `call-flows.rst` exist and 48 of 48 constants match; the installation page, the Tauri references and two auth samples describe an earlier state |
| 11. Error handling and trust boundaries | 8.4 | One validator covers 14 of 15 API modules and bulk delete handles partial failure; a failed web download is marked completed |
| 12. Security | 9.1 | Tokens, passwords and the log sanitizer hold up when read; the assistant API key outlives its profile and the credential mask stops at the first `@` |
| 13. Instruction system overhead | 8.6 | Contract prose is checked against the tree and the stop gate caches green runs; three ESLint passes decide what one decides |

Overall: 7.8, the mean of the thirteen scored pillars.

The newest earlier report, `2026-12-12-fable-review.md`, scored one branch
diff (overall 8.9), so its numbers describe 30 files and these describe the
repository. Two pillars sit more than 1.0 below it. Pillar 5 moved from 8.4 to
7.0 because the e2e step files were outside that diff: P5-1, P5-2 and P5-3 are
all in `app/tests/steps`. Pillar 6 moved from 9.4 to 7.9 because P6-1, P6-2
and P6-3 are in the timeline, the montage grid and the event list as wholes,
and that diff changed none of the three paths.

The last whole-repository review, `2026-08-29-fable-review.md`, scored 6.7
overall with the same rubric. Against it: pillar 5 rose from 4.2 to 7.0 (the
two HIGH conditional-pass chains on onboarding are gone), pillar 7 from 4.7 to
7.6 (the iOS cert-fetch hang is fixed and the native-logging rule is gated),
pillar 10 from 4.9 to 7.7 (the `applySSLTrustSetting` citations are gone from
the docs) and pillar 13 from 5.0 to 8.6 (Gate lines now name tests that check
them). Pillar 9 fell from 7.6 to 3.8, and that fall is P9-12 and P9-1 under the
cap: all nine pillar 9 findings from the 2026-12-17 review (#643) are closed
or declined.

## Gates

Run bare from `app/` at `9c5340457`, exit code 0:

```
> vitest run && npm run build && npm run lint:a11y && npm run lint:correctness && npm run lint:ratchet
 Test Files  446 passed | 1 skipped (447)
      Tests  5442 passed | 2 skipped (5444)
   Duration  38.73s
✓ 3678 modules transformed.
✓ built in 24.60s
> eslint -c eslint.a11y.config.js .
> eslint -c eslint.correctness.config.js .
> node scripts/lint-ratchet.mjs
Improved since the baseline:
  react-hooks/exhaustive-deps: 29 -> 28
Lint backlog within baseline: 207 problems across 13 rules.
```

Both blocking lints printed nothing. The ratchet gain is not locked in:
`npm run lint:ratchet -- --update` lowers the baseline and needs no approval
(C7). The build warns that three chunks exceed 500 kB (`index-DBlWm8XM.js` is
6,040.99 kB before gzip) and lists ten modules that are both statically and
dynamically imported. Neither warning fails a gate.

Queries the orchestrator ran against GitHub:

- `gh run list --workflow tamper.yml` returns one run, id `50519973169`,
  event `pull_request_target`, conclusion `startup_failure`. `gh run view`
  prints `This run likely failed because of a workflow file issue.`
- `gh api repos/ZoneMinder/zmNinjaNg/branches/main/protection` lists thirteen
  required contexts, `tamper` among them.
- `git log --first-parent 21a22aff1..HEAD` lists 14 commits, none with a PR
  number in its subject.

Not run by the orchestrator: `npm run test:mutation`, `npm run test:scripts`,
`scripts/proven-red.mjs`, the docs build, and browser e2e. The pillar 5 agent
reports that `app/.e2e-full-pass` on this machine reads
`2026-11-22T13:01:48Z` and that 198 commits touched `app/src` after that
date.

## Cross-cutting themes

### A gate reports green without checking what its name claims

This theme costs the most points and holds the cheapest fixes. The tamper
workflow moved to its own file on 2026-12-18 and has not completed a run since
(P9-12). The 14 commits after #644 went straight to `main`, where the tamper,
dependency, docs and acceptance jobs have no trigger (P9-1). The e2e gate
that stops a `Then` from skipping on missing UI matches `isVisible(` written
inside the `if` and misses the same probe bound to a name (P5-2). The only
native unit test runs in no workflow (P7-3). The Localization gate reads
one-line JSX text and misses text on its own line (P3-1). The Service boundary
gate anchors on `^import` and misses `await import(` (P3-2). The Polling gate
parses numeric literals and passes any named constant (P3-4). The mutation
smoke counts a crash or a missing test file as a caught mutation (P5-7). P3 in
`AGENTS.md` says pre-commit repeats the gates, and the hook runs no test
(P9-4). In each case the exit code is right and the description of what was
measured is not, which is the case M2 names.

### A copy drifted from the original after the original was fixed

The per-profile error strip exists in four files and only Monitors drops the
server name for a single profile (P2-1). `MonitorDetail` moved its back
navigation to the router's history index and `EventDetail` kept
`window.history.length` (P2-3). The sidebar derives a label and a colour from
one state with two ternary ladders, and only the colour has an `error` arm
(P1-1). Two filter hooks implement one setter contract two ways, and only one
carries its saved filter into the first render (P1-3). The chapter 7 auth
samples were copied from `client.ts` before it gained `status: 401` and
`isPermissionDenied` (P10-3). Three pages inline a toggle that a shared
component already provides (P2-2).

### A failure is reported as success, or as nothing

A web download that times out opens a new tab and finishes as completed
(P11-1). A Keychain or Keystore read error is logged at DEBUG as "Key not
found" and returned as `null`, so the callers' error handlers never run
(P11-2). After the Activity is recreated, turning self-signed trust off on
Android reinstalls the earlier permissive trust manager (P7-1). The profile
store persists `isInitialized`, so the loading gate that waits for
rehydration is already open on a warm start (P4-1). Deleting a profile
leaves its assistant API key in secure storage (P12-1). An e2e scenario whose
page renders nothing skips its assertions and passes (P5-1, P5-3).

### Text describes a state the code left

`installation.md` lists a `.msi` that is not built and says the macOS app is
not notarized (P10-1). `AGENTS.project.md` and `domain-context.md` give
present-tense rules for a Tauri build removed on 2026-05-30 (P10-2). Chapter
14 says eighteen contracts and the file holds 21 (P10-4). Two gate failure
messages cite `AGENTS.md rule 28` and `rule 37`, numbers that no longer exist
(P13-5). Comments in the TLS plugins state a guarantee the handlers do not
give (P12-6), and comments in the iOS llama code describe Android code that
was deleted (P7-11). None of these breaks behavior. Each one misdirects the
next reader, and the instruction files are the ones agents are told to trust
over the code.

## Where duplicates went

- Services reaching stores through `await import(` was reported as P3-2 and
  P4-2. It is listed as P3-2.
- The hand-written query key predicates in `useBulkDeleteEvents` were
  reported as P3-3 and P4-6. They are listed as P3-3.
- Raw `Error.message` in the task drawer and the Logs toast was reported as
  P2-7 and P11-6. It is listed as P2-7.
- The Tauri leftovers were reported as P9-8 and P10-2. They are listed as
  P10-2, which also takes the parked `.wip` feature file and the unused
  step P9-8 named.
- The pre-commit hook that P3 says repeats the gates was reported as P9-4 and
  P13-3. It is listed as P9-4.
- The tamper workflow startup failure was reported by the pillar 13 agent as
  P13-1. It is listed as P9-12, because pillar 9 is the pillar that relies on
  that gate, and it sets the pillar 9 cap.
- The missing Electron navigation guard was reported as P7-4 and as parts a)
  and b) of P12-4. P7-4 carries the fix. P12-4 keeps parts c) and d), the
  `http:request` scheme check and the fuses.

A dropped ID is not reused, so the numbering inside a pillar can skip.

## Pillar 1: Code clarity (8.1/10)

Scoring: One confirmed MED (P1-1) and seven confirmed LOW.

Repository zmNinjaNg, branch main, commit 9c5340457. Read only. All paths are under `app/src/` unless they start with `agents/`.

The code explains why it does things, and one state machine is named and exported. It loses points for one twin ternary ladder that produces a wrong label, 13 inline function calls inside JSX, and two filter hooks that implement one contract in two ways.

How I looked: I grepped non-test source for inline functions in JSX, raw and wrapped setter pairs, identical-branch ternaries, chained ternaries, and comments that restate code. I then read each cited site. Counts below come from those greps. A count labelled "lead" was not read line by line.

### Strengths verified

- `derivePlayerViewState` and the `PlayerViewState` union (`components/monitors/LiveMonitorPlayer.tsx:103-125`) name the six player states and document each input. `agents/project/domain-context.md:161` records the `awaiting-frame` and `no-video` split.
- Comments give the reason and the issue. Non-test source carries 1,088 `refs #` markers. Examples: the error latch at `components/monitors/LiveMonitorPlayer.tsx:590-615` (refs #150) and the restart rule at `components/events/ZmsEventPlayer.tsx:142-148`.
- Both filter hooks state the raw and wrapped setter contract at the declaration: `hooks/useEventFilters.ts:175-177` and `hooks/useTimelineFilters.ts:55-56` ("The `_set*` setters are raw React setters: they update state only and do NOT save").
- No dead ternaries. The grep for `? true : false` and `? false : true` returned nothing. The 24 hits for identical branches all have the shape `a ? b ?? x : x`, where the branches differ.
- No `TODO`, `FIXME`, `HACK`, or `XXX` in non-test source.
- 16 `ponytail:` comments name the ceiling of a deliberate shortcut, for example `hooks/useScopedEvents.ts:241` ("v1 paging is one shared page/limit fanned to every profile").
- `components/events/EventCauseBadge.tsx:24-28` explains why it uses `createElement` instead of a local component binding.
- `pages/NotificationSettings.tsx:351` uses a `switch (connectionState)` with a case for each state, including `error` and `authenticating`.

### Findings

#### P1-1 Sidebar notification dot and its label disagree in the error state

- **Severity:** MED, confirmed.
- **Site:** `components/layout/SidebarContent.tsx:371-382`, locals `statusLabel` and `dotColor` in the `/notifications` nav item.
- **What is wrong:** Two chained ternaries derive the label and the colour from the same state, and they do not have the same arms. `dotColor` maps `connectionState === 'disconnected' || connectionState === 'error'` to `bg-red-500`. `statusLabel` has no `error` arm, so `error` falls to the last arm, `t('notifications.status.connecting')`. `ConnectionState` includes `'error'` (`types/notifications.ts:50-55`), and the service sets it at `services/notifications.ts:393`, `452`, `504`, and `690`.
- **Why it matters:** When the connection fails, the dot is red and its `title` and `aria-label` read "Connecting...". A screen reader user gets only the wrong text.
- **Fix:** Derive one status value, then map it once to `{ label, dotColor }` with a `switch`, so a missing arm fails the type check. In-repo examples: `switch (connectionState)` at `pages/NotificationSettings.tsx:351`, and `derivePlayerViewState` at `components/monitors/LiveMonitorPlayer.tsx:111`. `notification_settings.status_error` already exists as a key (used at `pages/NotificationSettings.tsx`, the `case 'error'` arm).
- **Verification:** Add a test beside `components/layout/__tests__/SidebarContent-all-mode.test.tsx`. Set `connections[profileId]` to `'error'` and assert the `aria-label` of `notification-status-indicator` is the error text. The test must fail on 9c5340457 first (P2). No existing test names `notification-status-indicator`.
- **Effort:** S, one site.
- **Risk:** Low. If the fix adds a new locale key, all eight locales change together.
- **Contracts:** I3, P2, C3, C6, Localization.

#### P1-2 Thirteen inline function calls inside JSX

- **Severity:** LOW, confirmed.
- **Site:** Cause icon, four copies: `components/NotificationHandler.tsx:251`, `components/dashboard/widgets/EventsWidget.tsx:186`, `components/notifications/NotificationHistoryItem.tsx:154`, `hooks/useNotificationAllModeToasts.tsx:83`. Notes row, two copies: `components/events/EventCard.tsx:233`, `components/events/EventMontageView.tsx:243`. Others: `components/profile-switcher.tsx:154`, `components/monitors/MontageMonitor.tsx:452`, `components/layout/SidebarContent.tsx:345` and `:370`, `components/timeline/TimelineToolbar.tsx:153`, `pages/Server.tsx:340`, `pages/Logs.tsx:601`.
- **What is wrong:** Each site wraps statements in `{(() => { ... })()}` to compute a local inside JSX. The four cause icon copies only bind `getEventCauseIcon(...)` to a capitalised local. The two notes copies parse the same way (the markup differs: a `div` in `EventCard`, a `p` in `EventMontageView`), and `pages/EventDetail.tsx:477-483` (`detectedClassInfo`) parses the same `detected:` prefix a third way. `components/profile-switcher.tsx:154-161` runs a `try/catch` on every render of every profile row, and logs through `log.profile` when the parse throws.
- **Why it matters:** A reader has to parse a function to read markup, and the notes parser can drift between three copies. No user-visible effect today.
- **Fix:** For the cause icon, use the `createElement(getEventCauseIcon(cause), ...)` form at `components/events/EventCauseBadge.tsx:28`. For the notes row, put the parse next to `parseDetectedObjects` in `lib/event/event-detection.ts` and render one small component from both cards. For the rest, hoist the locals above the `return`, as `pages/EventDetail.tsx:470` does with `EventCauseIcon`.
- **Verification:** `npm run gates`. Existing component tests cover the cards. The notes helper is new logic and needs a unit test that fails first (P2).
- **Effort:** M, 13 sites in 12 files.
- **Risk:** Low. The `react-hooks/static-components` baseline is 3, so check `lint:ratchet` after the hoists.
- **Contracts:** C1, C2, C7, P2.

#### P1-3 The two filter hooks implement one setter contract in two ways

- **Severity:** LOW, theoretical for user impact. The structural difference is confirmed.
- **Site:** `hooks/useEventFilters.ts:178-207` (`_set*` setters, `show` at `:188`, `commit`, `shownRef`) and `hooks/useTimelineFilters.ts:36` (`saveFilterField`), `:57-62` (`_set*` setters), `:64-65` (`profileIdRef`), and the restore `useEffect` below it.
- **What is wrong:** Both hooks pair a raw `_set*` with a saving `set*`. The Events hook seeds state from the saved filter in a lazy `useState`, saves through one `commit(patch)`, and follows later changes while rendering. The Timeline hook starts every field empty, saves one field per call through `saveFilterField`, writes `profileIdRef.current` during render, and restores in a `useEffect`. The Events hook's own comment says why the first render must carry the filter ("or the Events page fetches the unfiltered list", refs #197). The Timeline hook's first render carries no filter.
- **Why it matters:** A reader who learns one hook cannot predict the other. My guess is Timeline can start one fetch on the default window before the saved window arrives, but I did not measure it.
- **Fix:** Move `useTimelineFilters` to the Events hook shape: lazy initial state from `settings.timelinePageFilters`, one `commit(patch)`, and no ref written during render. `hooks/useEventFilters.ts` is the in-repo example.
- **Verification:** Add a real-store case to `hooks/__tests__/useTimelineFilters.test.ts` that asserts the first render returns the saved `startDateInput`. It must fail on 9c5340457 first (P2). Subscription changes need the real-store test the testing playbook names.
- **Effort:** M, one hook and its test.
- **Risk:** Medium. The quick range must still re-anchor to now on mount and on a profile switch (refs #556).
- **Contracts:** P2, C1, Settings, Stores.

#### P1-4 `clearFilters` and `loadFilters` save nine times for one click

- **Severity:** LOW, confirmed.
- **Site:** `hooks/useEventFilters.ts`, `clearFilters` and `loadFilters`, which each call the nine wrapped setters declared after `commit`.
- **What is wrong:** `commit` takes a patch of any size, but both functions call nine single-field setters. Each one runs `commit`, so one click writes `updateProfileSettings` nine times. On a linked list each call also repeats `setDroppedLink` and `setSearchParams`. The comment above `commit` says the repeat is harmless, and I agree that the saved result is correct.
- **Why it matters:** The nine-line bodies and their nine-item dependency lists hide that the intent is "replace the whole filter".
- **Fix:** Call `show(next)` then `commit(next)` once. Both helpers already exist in the same hook.
- **Verification:** `hooks/__tests__/useEventFilters.test.ts` already covers the saved result. Add an assertion that one clear makes one `updateProfileSettings` call, failing first (P2).
- **Effort:** S, two functions.
- **Risk:** Low.
- **Contracts:** P2, Settings.

#### P1-5 The event player's stream liveness is an unnamed state machine

- **Severity:** LOW, theoretical for user impact. The structure is confirmed.
- **Site:** `components/events/ZmsEventPlayer.tsx`: `missedStatusRef`, `restartCountRef`, `streamDeadRef` (`:149-151`), `deferStart` (`:199`), `streamStartedRef` (`:336`), `resumeAfterSuspendRef` (`:503`), and `isPlaying` (`:115`). Transitions are in the `eventId` reset effect (`:163-171`), `restartStream` (`:342-348`), `noteMissedStatus` (`:388-413`), the play toggle (`:478-494`), and the suspend effect (`:504-524`).
- **What is wrong:** Five refs and two states (`deferStart`, `isPlaying`) hold the stream's condition, and five functions change them. `streamDeadRef.current = true` has two meanings: the restart cap was reached (`:393`) and the stream was quit on suspend (`:508`). No type lists the legal combinations.
- **Why it matters:** The comments explain each transition well, so today's code is readable in pieces. A change to one transition needs the reader to hold all seven values. The file is 899 lines and is on the `max-lines` baseline of 28.
- **Fix:** Name the states in a union and move the transitions to one pure function, as `derivePlayerViewState` does at `components/monitors/LiveMonitorPlayer.tsx:111`. Do it when the file is next changed for behavior, not as a standalone refactor.
- **Verification:** `components/events/__tests__/ZmsEventPlayer.test.tsx` must pass before and after. Unit test the pure function for each transition.
- **Effort:** M, one file.
- **Risk:** Medium. Restart, seek, and suspend each fixed a real bug (refs #196, #547).
- **Contracts:** C2, C7, P2.

#### P1-6 `Profiles.tsx` tracks dialogs with two idioms

- **Severity:** LOW, confirmed. No visible bug found.
- **Site:** `pages/Profiles.tsx:89-92` (`isEditDialogOpen`, `isDeleteDialogOpen`, `isDeleteAllDialogOpen`, `selectedProfile`) and `:98-99` (`groupDialog`, `groupPendingDelete`).
- **What is wrong:** The profile dialogs use a boolean plus a shared `selectedProfile`. The group dialogs use one value that is the payload or `null`, and the comment at `:96-97` explains that form. With the boolean form, `onOpenChange={setIsEditDialogOpen}` (`:578`) closes the dialog and leaves `selectedProfile` set, while the save path clears both (`:241-242`).
- **Why it matters:** Two values can disagree, and the reader has to check that every open path sets `selectedProfile` again (`:117`, `:144` do).
- **Fix:** Use `editing: Profile | null` and `pendingDelete: Profile | null`, the same form as `groupPendingDelete` at `:99` and its `open={groupPendingDelete !== null}` at `:763`.
- **Verification:** `pages/__tests__/Profiles.test.tsx` and `Profiles.realstore.test.tsx` before and after.
- **Effort:** S, one file.
- **Risk:** Medium. `useProfileChecks(isEditDialogOpen ? selectedProfile : null)` at `:95` becomes `useProfileChecks(editing)`. The dialog content reads `selectedProfile` (`:585` and later), so nulling `editing` in `onOpenChange` blanks the content during the Radix close animation. Keep the last profile for the content (a separate ref, or clear `editing` after the close animation) and check the close in a test.
- **Contracts:** C2.

#### P1-7 Latest-value refs are synced three ways

- **Severity:** LOW, confirmed for one site of each form.
- **Site:** Write during render: `hooks/useTimelineFilters.ts:65` (`profileIdRef.current = currentProfileId`). `useEffect`: `components/events/ZmsEventPlayer.tsx:136-140` and `components/events/Mp4EventPlayer.tsx:130-139`. `useLayoutEffect`: `shownRef` in `hooks/useEventFilters.ts`.
- **What is wrong:** One job (keep a ref equal to the latest prop or state) has three spellings. `app/.lint-baseline.json` holds `react-hooks/refs` at 20. I did not confirm which 20 sites that number counts.
- **Why it matters:** Each form updates at a different time, so a reader must work out whether the difference is intended. In `useEventFilters` it is, and the comment says so.
- **Fix:** Use the `useEffect` form at `components/events/Mp4EventPlayer.tsx:130-139` unless a comment gives a reason for another, as `shownRef` has. P1-3 removes the render-phase write in `useTimelineFilters`.
- **Verification:** `npm run lint:ratchet` must hold or lower `react-hooks/refs`.
- **Effort:** S for the confirmed site. Unknown for the rest of the 20.
- **Risk:** Low per site. A ref read in the same render as its write behaves differently after the move.
- **Contracts:** C7.

#### P1-8 A cast hides an unused event parameter, under a comment that restates the name

- **Severity:** LOW, confirmed.
- **Site:** `components/monitors/MontageMonitor.tsx:235-243` (`handleDownload`) and `:386`.
- **What is wrong:** `handleDownload(e: React.MouseEvent)` only calls `e.stopPropagation()`. The menu item at `:386` already calls `e.stopPropagation()` and then passes `e as unknown as React.MouseEvent`. The comment at `:235` is "// Handle snapshot download". A grep for comments of that shape ("// Handle x", "// Check x", "// Get x") returned 33 leads across non-test source. I read only this one in context.
- **Why it matters:** A double cast tells the reader the types are wrong when the argument is not needed.
- **Fix:** Drop the parameter from `handleDownload` and the cast from the caller.
- **Verification:** `npm run gates` (the `tsc -b` step).
- **Effort:** S, one file.
- **Risk:** Low. Check any other caller of `handleDownload` still stops propagation.
- **Contracts:** C2.

### Path to 10/10

Worth it:

- P1-1. It is the only finding with a wrong user-facing result, and it is one site.
- P1-2, cause icon and notes copies first. Six of the 13 sites collapse onto one existing pattern and one new helper.
- P1-4 and P1-8. Each is a few lines.
- P1-6. One file, and the target idiom is already in that file.
- P1-3, when Timeline filters are next changed. It also clears the confirmed site in P1-7.

Not worth it now:

- P1-5 as a standalone refactor. The comments carry the reasoning, and three past bugs live in those transitions. Do it with the next behavior change to `ZmsEventPlayer.tsx`.
- A lint rule that bans inline functions in JSX or chained ternaries. `lib/logger.ts:140-142`, `:207-208`, and `:270-272` use a flat level-to-console ladder that reads fine, and a rule would need exemptions on day one.
- A sweep of the other 32 restating-comment leads. They cost a reader little, and the why-comments around them are the ones that matter.
- A shared `useLatestRef` hook. No such helper exists, and the `useEffect` form is three lines.

## Pillar 2: DRY and reuse (8.3/10)

Scoring: One confirmed MED (P2-1) and six confirmed LOW. P2-3 (MED) and P2-8 are theoretical and carry no deduction: the orchestrator confirmed that the two `goBack` bodies differ and did not reproduce the wrong navigation.

Repository zmNinjaNg, branch main, commit 9c5340457. Read only. All paths are relative to `app/src/` unless they start with `docs/` or `agents/`.

The shared pieces exist and most pages use them. The points lost are for copies that sit next to the shared component they should call, and three of those copies have already drifted.

I read every cited site. Nothing was run, so a finding whose user-visible effect I did not see on screen says so in its Severity line.

### Strengths verified

- `ErrorBanner` with `resolveQueryError` is the error path on every data page I opened: `pages/Monitors.tsx:434`, `pages/Timeline.tsx:400`, `pages/Montage.tsx:646`, `pages/MonitorDetail.tsx:326`, `pages/EventDetail.tsx:492`, `components/dashboard/widgets/EventsWidget.tsx:233`, `components/events/context/EventContextList.tsx:66`. A grep for `bg-destructive/10` outside `components/ui/query-state.tsx` finds no hand-built error box (the four hits are a PTZ button and three delete-selection row tints).
- `resolveQueryError` (`lib/query/query-error.ts:21`) holds the 401, permission and unreachable-host branches once. `profileErrorMessage` (`lib/profile/profile-error.ts:23`) wraps it for profile actions and is used by `pages/ProfileForm.tsx:26`, `pages/Profiles.tsx:12` and `components/profile-switcher.tsx:14`.
- `EmptyState` (`components/ui/empty-state.tsx:45`) is used on Events (`pages/Events.tsx:787`, `:801`), Monitors (`pages/Monitors.tsx:459`), Montage (`pages/Montage.tsx:663`, `:867`), Timeline (`pages/Timeline.tsx:528`), Notification History (`pages/NotificationHistory.tsx:181`), Live Activity, `HeatmapWidget` and `EventContextList`.
- `PageContainer` (`components/common/PageContainer.tsx:24`) wraps eight pages: Settings, Server, Monitors, Logs, Timeline, Profiles, NotificationHistory, LiveActivity.
- `RefreshButton` (`components/common/RefreshButton.tsx:27`) is the refresh control on Server, Monitors, Events, Montage and Dashboard. The inline `RefreshCw` hits are a per-card refetch, a pull indicator and a fullscreen overlay, none of them a page refresh.
- `ProfileSectionList` renders the group-by-server sections at seven sites, so the sectioning markup exists once.
- `DetailPageSkeleton` (`components/ui/query-state.tsx:36`) is shared by `pages/MonitorDetail.tsx` and `pages/EventDetail.tsx:486`.
- `resolveBackNavigation` (`lib/back-navigation.ts:14`) holds the pop-or-push decision for both detail pages, with a unit test (`lib/__tests__/back-navigation.test.ts`).
- The pressed-state pattern is gated, not left to copying: `tests/control-consistency.test.ts:101` and `:119`.

### Findings

#### P2-1 Per-profile error strip is copied into four files

- **Severity:** MED, confirmed. The copies have drifted in one visible way (see What is wrong).
- **Site:** `pages/Monitors.tsx:426-453` (inline JSX), `pages/Timeline.tsx:473-495` (inline JSX), `components/events/EventsAllModeBar.tsx:51-73` (`EventsAllModeBar`), `components/montage/MontageGridSections.tsx:55-85` (`MontageErrorStrips`). The filter that decides which errors get a strip is also copied: `pages/Monitors.tsx:263` and `:270`, `pages/Events.tsx:357` and `:360` (each pair includes the `allFailed` line), `pages/Timeline.tsx:192-193`, `pages/Montage.tsx:674-676`. The four filters are not identical: Monitors uses a count map, Events uses `some`, and Timeline and Montage are gated on `isAllMode`.
- **What is wrong:** All four render the same block: a `space-y-2` list, one row per failed profile, `ErrorBanner className="flex-1"` with `${err.profileName}: ${resolveQueryError(...)}`, an outline `Button` with `common.retry`, and the test ids `profile-error-strip-<id>` and `profile-error-strip-retry-<id>`. The comment at `components/montage/MontageGridSections.tsx:68-71` says the copy "deliberately mirrors Monitors.tsx's own All-mode error strip". Only Monitors drops the name prefix for a single profile (`pages/Monitors.tsx:437`, `totalScopeProfiles === 1`). Events does not gate `visibleErrors` on the mode (`pages/Events.tsx:360`) and renders the bar always (`pages/Events.tsx:731`), so a single-profile user gets "ServerName: message" on Events and the bare message on Monitors.
- **Why it matters:** The next change to this strip (a dismiss button, a different retry label, an accessibility fix) has to land four times. The single-profile prefix shows one of them was already missed.
- **Fix:** Add one `ProfileErrorStrips` component next to `ProfileSectionList` in `components/profiles/`, with props `errors`, `onRetry`, `fallbackKey`, `showProfileName` and `className`. Replace the four blocks. Move the zero-data filter into one helper that takes the error list and a `hasData(profileId)` predicate; each page supplies its own predicate, because the four filters differ (see Site). `components/profiles/GroupByServerToggle.tsx:24` is the in-repo example of an all-mode control pulled out of the pages this way.
- **Verification:** The refactor keeps the test ids, so `pages/__tests__/Monitors.test.tsx`, `Events.test.tsx`, `Timeline.test.tsx`, `Montage.test.tsx` and `tests/steps/all-profiles.steps.ts` already cover it (P2, existing gate). The Events single-profile prefix is new behavior: add a test in `pages/__tests__/Events.test.tsx` that renders one profile with an error and asserts the strip text has no name prefix, and show it red first. Then `npm run gates`.
- **Effort:** M (four render sites, four filter sites).
- **Risk:** Low. Montage adds `px-2 pt-2 sm:px-3` to its wrapper (`components/montage/MontageGridSections.tsx:59`); keep it through `className`. Timeline and Montage show strips in all mode only; keep those gates at the call site.
- **Contracts:** C1, C2, P2, Query UI states, Aggregation.

#### P2-2 Three pages inline the group-by-server toggle that `GroupByServerToggle` already provides

- **Severity:** LOW, confirmed. No visible difference today.
- **Site:** `pages/Monitors.tsx:350-364`, `pages/Events.tsx:594-611`, `pages/Montage.tsx:706-726`. The shared component is `components/profiles/GroupByServerToggle.tsx:24`, used at `pages/Timeline.tsx:466`, `pages/Dashboard.tsx:58` and `components/live-activity/LiveActivityChrome.tsx:50`.
- **What is wrong:** Each inline copy repeats the component line for line: `variant={pressed ? 'default' : 'outline'}`, `aria-pressed`, `title` and `aria-label` from `monitors.group_by_server`, the `Layers` icon, and `updateSettings(currentProfileId, { [setting]: !pressed })`. The component takes `setting`, `testId` and `className`, which is everything the three copies vary.
- **Why it matters:** The Controls contract (pressed pair, `aria-pressed`, label) is held by one component at three sites and by hand at three more. The Settings contract's rule about writing to the aggregate's own bucket is restated in comments at `pages/Events.tsx:602` and `pages/Montage.tsx:715`.
- **Fix:** Replace each block with `<GroupByServerToggle setting=... testId=... className=... />`, keeping the existing test ids (`monitors-group-by-server`, `events-group-by-server`, `montage-group-by-server`). `pages/Timeline.tsx:466` is the pattern, including the size classes.
- **Verification:** Existing tests that click those test ids, plus `tests/control-consistency.test.ts`. No new test (P2, existing gate). `npm run gates`.
- **Effort:** S (three sites).
- **Risk:** Low. Montage hides the toggle while a template is applied (`pages/Montage.tsx:705`, `!template`, refs #631) and Monitors and Montage render `GroupFilterSelect` in the other arm. Both conditions stay at the call site. The component returns null outside all mode, which matches the three `isAllMode` guards.
- **Contracts:** C1, Controls, Settings.

#### P2-3 The two detail pages compute back navigation differently

- **Severity:** MED, theoretical. The duplication is confirmed by reading; I did not reproduce the wrong navigation.
- **Site:** `pages/MonitorDetail.tsx:107-115` (`goBack`), `pages/EventDetail.tsx:101-107` (`goBack`).
- **What is wrong:** Both pages wrap `resolveBackNavigation` in a local `goBack`. MonitorDetail passes `(window.history.state?.idx ?? 0) + 1` and a `/monitors` fallback, with the comment "history.length also counts whatever the tab showed before the app, and popping to that would leave the app". EventDetail still passes `window.history.length`. Commit e67186fec changed MonitorDetail only.
- **Why it matters:** On the web build, an event opened from a pasted link or bookmark in a tab that already has history gets `historyLength > 1`, so the back arrow pops out of the app. MonitorDetail's own comment describes that case as the bug it avoids. Native cold starts have a history length of 1 and are not affected.
- **Fix:** Move the wrapper into one hook beside the resolver, for example `useBackNavigation(fallback)` in `lib/back-navigation.ts` or `hooks/`, that reads `location.state?.from` and the router index and returns `goBack`. Both pages call it. The MonitorDetail body is the version to keep.
- **Verification:** New behavior for EventDetail, so test first: in `pages/__tests__/EventDetail.test.tsx`, set `window.history.length` above 1 with a router entry of index 0, click `event-detail-back`, and assert a push to the referrer or `/events`. Show it red against the current code. `pages/__tests__/MonitorDetail.test.tsx` already covers the monitor side. Check on the events list that the scroll position still restores after a normal open and back (refs #197).
- **Effort:** S (two sites).
- **Risk:** Medium. The pop exists so the events list restores its scroll (`lib/back-navigation.ts:4-9`). The router index is still above 0 after an in-app open, so that path should keep popping, but it needs the manual check above.
- **Contracts:** C1, P2.

#### P2-4 Page header and page padding are copied per page, and Notification Settings has drifted

- **Severity:** LOW, confirmed by class strings. I did not measure the rendered difference.
- **Site:** Title row with `NotificationBadge`: `pages/Monitors.tsx:339-347`, `pages/Timeline.tsx:455-463`, `pages/Server.tsx:240-250`, `pages/Profiles.tsx:406-414`, `pages/Logs.tsx:391-399`, `pages/Settings.tsx:93-112`, `pages/Events.tsx:583-589`, `pages/NotificationHistory.tsx:156-161`, `pages/NotificationSettings.tsx:403-410`. Padding drift: `pages/NotificationSettings.tsx:401` and `:388`.
- **What is wrong:** Nine pages repeat `<h1 className="text-base sm:text-lg font-bold tracking-tight">`, the badge, and a subtitle paragraph. Six subtitles use `text-xs sm:text-sm text-muted-foreground mt-0.5`. Notification Settings uses `text-muted-foreground mt-1` at the base size with no `hidden sm:block`, and wraps the page in `p-6 md:p-8` where `PageContainer` gives `p-3 sm:p-4 md:p-6` (`components/common/PageContainer.tsx:29`). On a phone that page has twice the side padding of every other page and a larger subtitle. `docs/developer-guide/04-pages-and-views.rst:185` says most pages use `PageContainer`.
- **Why it matters:** The project rule is that labels fit 320px. A page that spends 48px on side padding has 272px for its rows where the others have 296px.
- **Fix:** The lazy fix is one line: wrap Notification Settings in `PageContainer` and give its subtitle the shared classes, as `pages/Server.tsx:238-249` does. A `PageHeader` component (title, subtitle, actions slot) in `components/common/` next to `PageContainer` is the larger fix and is listed under "not worth it" below unless the header changes again.
- **Verification:** Cosmetic, so existing gates apply (project rule on cosmetic changes). The Notifications user-guide page shows this screen; retake its screenshot in the same PR (`tests/docs-screenshots.test.ts`). `npm run gates`.
- **Effort:** S for the one page; M for a `PageHeader` across nine.
- **Risk:** Low.
- **Contracts:** C1, Scroll cue (unchanged, the page keeps the layout scroller).

#### P2-5 Cold-start skeletons and error walls use a different padding from the page they stand in for

- **Severity:** LOW, confirmed by class strings; the jump on load was not observed.
- **Site:** `pages/Monitors.tsx:249-256`, `pages/Montage.tsx:623-630`, `pages/Montage.tsx:642` and `:658`, `pages/Events.tsx:537-549`, `pages/Timeline.tsx:398`, `pages/MonitorDetail.tsx:325`, `pages/EventDetail.tsx:491`, and `DetailPageSkeleton` at `components/ui/query-state.tsx:38`.
- **What is wrong:** These early returns hand-write `<div className="p-8 ...">` (Events uses `p-6 md:p-8`) and build pulse blocks from `bg-muted rounded animate-pulse` divs. The loaded pages use `PageContainer` or `p-3 sm:p-4 md:p-6` (`pages/Events.tsx:561`). The `Skeleton` primitive (`components/ui/skeleton.tsx`) holds the same three classes and has four users; the pages have eleven hand-built blocks.
- **Why it matters:** The title placeholder sits 32px in and the real title 12px in on a phone, so content shifts when data arrives.
- **Fix:** Wrap each early return in `PageContainer` and swap the pulse divs for `Skeleton`, as `components/live-activity/LiveActivityGridBody.tsx:159` does.
- **Verification:** Cosmetic, existing gates. `npm run gates`.
- **Effort:** M (eight sites).
- **Risk:** Low. Do not turn these into a generic "loading returns a skeleton" wrapper; see non-finding N3.
- **Contracts:** C1, Query UI states.

#### P2-6 `EmptyState` is skipped at four hand-built empty states

- **Severity:** LOW, confirmed.
- **Site:** `pages/NotificationSettings.tsx:388-396` and `pages/NotificationHistory.tsx:136-144` (the same "no profile" block twice, at different sizes), `components/logs/LogsEmptyState.tsx:26-29`, `pages/EventDetail.tsx:839-844`. Not empty states, and out of scope: `pages/Logs.tsx:574-577` is a loading state (pulsing icon, `isLoadingZmLogs`), and `components/notifications/MonitorFilterSection.tsx:164-166` is a text-only message with no icon.
- **What is wrong:** Each builds icon plus message markup that `EmptyState` already renders (`components/ui/empty-state.tsx:53-58`, `h-12 w-12 mx-auto mb-4 opacity-20` icon, title, optional description). The two "no profile" blocks differ only in icon size (`h-12` and `h-10`) and heading size (`text-xl` and `text-base`).
- **Why it matters:** Empty states look different from page to page for no stated reason, and a change to the shared one skips these.
- **Fix:** Use `EmptyState` with `icon`, `title`, `description` and a `className` for the centering, as `pages/Timeline.tsx:527-538` does inside a fixed-height box. `LogsEmptyState` keeps its message logic and returns `EmptyState`.
- **Verification:** Cosmetic, existing gates. Keep the test ids `notification-settings-empty` and `logs-empty-state` on a wrapper, as `pages/Monitors.tsx:458` does. `npm run gates`.
- **Effort:** S (four sites).
- **Risk:** Low. `EmptyState` renders the title as `<p>`; the two "no profile" blocks use `<h2>`. Check no test queries the heading role. `EmptyState` fixes the icon at `h-12`, so the `h-10` "no profile" block grows by 8px; accept that or add a size prop.
- **Contracts:** C1.

#### P2-7 Three surfaces show a raw `Error.message` where a resolver exists

- **Severity:** LOW, confirmed. The messages are English in every locale.
- **Site:** `components/profiles/VirtualProfileDialog.tsx:89` (`handleSave`), `pages/Logs.tsx:372` (`handleConfirmedClear`), `components/BackgroundTaskDrawer.tsx:136-138`.
- **What is wrong:** The dialog shows `err.message` from the profile store, whose throws are English and written for the log (`stores/profile.ts:175`, `:178`, `:475`). `profileErrorMessage` exists for this and is used by the three other profile surfaces. The Logs toast shows `err.message` or `String(err)`. The task drawer shows `task.error.message` in `text-red-500`, and one source is the literal `new Error('Download failed')` at `services/download.ts:472`.
- **Why it matters:** The Query UI states contract says no raw error strings, and the Localization contract says no hardcoded user text. A user on a non-English locale gets an English sentence, or a platform error string.
- **Fix:** `resolveQueryError` (`lib/query/query-error.ts:64-69`) ends in `${t('common.error')}: ${message}`, and `profileErrorMessage` falls through to it, so neither helper removes an English store message on its own. Dialog: throw a typed error from the store's guard paths (`stores/profile.ts:175`, `:178`, `:475`), map it to a new locale key in `profileErrorMessage`, and call `profileErrorMessage(err, t)` in the dialog (pattern: `pages/Profiles.tsx:12`). Drawer: call `resolveQueryError(task.error, t)` (pattern: `components/settings/AssistantOllamaSection.tsx:207`), which fixes 401, permission and unreachable-host errors and leaves the rest prefixed; replace the literal `'Download failed'` at `services/download.ts:472` with a locale key; use `text-destructive`. Logs toast: the clear acts on a local log file, so a network resolver does not fit; show a fixed `t()` message and log `err` instead.
- **Verification:** New behavior, test first. Dialog: make `addVirtualProfile` throw the store's unknown-member error and assert `virtual-profile-error` shows the new locale text, not `Unknown member profile x`. Drawer: fail a task with a 401-status error and assert `task-error-message` shows `common.auth_required`. Show both red. `npm run gates`.
- **Effort:** S for the drawer and toast, M for the dialog (store error type, mapping, eight locales).
- **Risk:** Low. The dialog comment at `components/profiles/VirtualProfileDialog.tsx:87` says this path is a rare race, so the gain is small.
- **Contracts:** C1, C3, P2, Query UI states, Localization.

#### P2-8 Two toast call styles, and the localization gate only reads one

- **Severity:** LOW, theoretical. I found no literal title in the wrapper's callers today.
- **Site:** `hooks/use-toast.ts:20` (`useToast`), imported by 11 app files, among them `pages/Logs.tsx`, `pages/Server.tsx`, `pages/Profiles.tsx`, `components/layout/SidebarContent.tsx` and `components/kiosk/KioskOverlay.tsx`. 25 non-test files import `toast` from `sonner` directly (35 counting tests). Gate: `tests/agents-contracts.test.ts:663`.
- **What is wrong:** `useToast` is a 10-line pass-through to sonner that maps `variant: 'destructive'` to `toast.error`. The gate's pattern is `\btoast(?:\.\w+)?\(\s*['"`][A-Z]`, which matches `toast('Text')` and `toast.error('Text')` and cannot match `toast({ title: 'Text' })`. `docs/developer-guide/04-pages-and-views.rst:186` says toasts come from `toast` in `sonner`.
- **Why it matters:** A hardcoded title passed through the wrapper is the one toast form the Localization gate does not see.
- **Fix:** Either widen the gate to also match `title:` and `description:` literals inside a `toast({` call, or replace the 11 wrapper imports with sonner calls and delete the hook. Widening the gate is the smaller change and counts as a gate edit, which the tamper workflow flags for the maintainer.
- **Verification:** For the gate route, add a fixture string with `toast({ title: 'Saved' })` to the gate's own self-test and show it red first (M2). For the removal route, the 13 test files that `vi.mock` `use-toast` change with it.
- **Effort:** S for the gate; M for removal (11 files plus 13 test files).
- **Risk:** Low.
- **Contracts:** C1, C3, M1, M2, Localization.

#### P2-9 The "Load more" footer is written twice

- **Severity:** LOW, confirmed.
- **Site:** `components/events/EventListView.tsx:198-218` (`footer`), `components/events/EventMontageView.tsx:387-407`.
- **What is wrong:** The two blocks are identical: wrapper `text-center py-4`, outline `Button` with `w-full`, `Loader2` spinner with `events.loading_more`, and the test id `events-load-more`.
- **Why it matters:** Both views of one page share a control and a test id; a change to one view's footer leaves the other behind.
- **Fix:** One `EventsLoadMore` component in `components/events/` with `hasMore`, `isLoading`, `remaining` and `onLoadMore`, used by both views.
- **Verification:** Existing tests that click `events-load-more`. No new test (P2, existing gate). `npm run gates`.
- **Effort:** S (two sites).
- **Risk:** Low.
- **Contracts:** C1.

### Path to 10/10

Worth it:

- P2-1. Four copies, already drifted, and the Aggregation work keeps adding surfaces that need the strip.
- P2-2. Three deletions against a component that already has the right props.
- P2-3. The one finding where the copy can send a user out of the app.
- P2-7. The drawer and toast are small; the dialog needs a typed store error and a locale key.
- P2-4, the one-page fix only (Notification Settings into `PageContainer`).
- P2-9. Two sites, ten minutes.
- P2-8, the gate route. One regex and a self-test.

Not worth it:

- A `PageHeader` component for the nine title rows. The rows differ in their action slots, back buttons and subtitle visibility, so the component would take most of its markup as children. Revisit if the header gains shared behavior.
- A shared view-mode toggle for `pages/Monitors.tsx:368-382` and `pages/Events.tsx:614-622`. Two sites, two different settings keys, and one goes through `handleViewModeChange`.
- A shared detail-page shell for the header row at `pages/MonitorDetail.tsx:346` and `pages/EventDetail.tsx:566` and the error wall at `:323-335` and `:489-500`. Two sites, and the pages are deliberately separate long-lived mounts (N4).
- Moving `pages/Events.tsx:561` onto `PageContainer`. Events owns its scroller, its pull-to-refresh binding and its scroll restore ref on that element; the gain is one class string.
- P2-5 and P2-6 as their own PRs. Do them when the page is next touched.
- Removing `useToast` outright (P2-8 removal route). The gate change closes the hole at a tenth of the diff.

## Pillar 3: Contract and rule adherence (8.7/10)

Scoring: One confirmed MED (P3-1) and four confirmed LOW. P3-6 and P3-7 are theoretical.

Repo `zmNinjaNg`, branch `main`, commit `9c5340457`. Read-only review.

Method: I read `AGENTS.md`, `AGENTS.project.md`, `agents/project/domain-context.md`, `agents/project/out-of-scope.md` and all 1031 lines of `app/src/tests/agents-contracts.test.ts`. For each contract I ran my own grep with a wider pattern than the gate uses, then read every hit before I kept it. I ran three gate files read-only: `agents-contracts.test.ts`, `control-consistency.test.ts`, `no-circular-deps.test.ts` reported `Tests  57 passed (57)`.

Counts: 21 contracts in `AGENTS.project.md`. 19 name a test file as their gate, 2 say `Gate: review.` (Query UI states, Constants). I confirmed 5 contract mismatches and 2 gate weaknesses. None of them breaks a user flow today; the largest user-visible one is six English strings that seven locales show untranslated.

### Strengths verified

- Logging: zero `console.` calls in app code outside `lib/logger.ts` and `lib/log-file/`. The one grep hit, `app/src/lib/monitor/monitor-status.ts:5`, is a comment that names ZoneMinder's `console.js`. Gate: `agents-contracts.test.ts:434`.
- HTTP: no raw `fetch`, `window.fetch`, `XMLHttpRequest`, `EventSource` or `sendBeacon` outside `app/src/lib/http*`. I widened the gate's regex to dotted forms (`window.fetch`), which the gate at `agents-contracts.test.ts:459` cannot see, and found none.
- Stores: zero whole-store subscriptions, zero `useXStore((s) => s)` identity selectors, zero selectors that return an object literal without `useShallow`, zero writes through `getState()`. `app/src/components/NotificationHandler.tsx:66` is the sanctioned multi-field `useShallow` form.
- Sessions: `createApiClient` / `createStoreApiClient` are called only in the four sanctioned files; `getSession` rejects aggregate and probe ids at `app/src/services/sessions.ts:94-99`.
- Aggregation ratchet: `allProfilesIdRefs` is 18 in `app/.quality-baseline.json` and my count of `ALL_PROFILES_ID` in `app/src` is 18. The baseline number describes what it claims (M2).
- Aggregation reads: all 28 `getCurrentSession()` calls I found are either behind `profileId ? getSession(profileId) : ...` or inside a query whose `enabled` is false in a group. `useCurrentProfile` returns `currentProfile: null` for an aggregate (`app/src/hooks/useCurrentProfile.ts:54-69`), and `useMonitors` gates on `!!currentProfile?.id` (`app/src/hooks/useMonitors.ts:69`). `app/src/pages/Timeline.tsx:154` passes `enabled: !isAllMode`.
- Server queries: no inline `queryKey: [` outside `app/src/lib/query/`. The factory types every profile id as the branded `ProfileId` (`app/src/lib/query/query-keys.ts:31`), so `tsc` rejects a raw string. That is a stronger gate than the "review for unwrapped ids" the contract states.
- Polling: all 17 `refetchInterval` sites read a bandwidth value, a user setting, a caller argument or a named constant. None is a numeric literal.
- Native: every static `@capacitor/*` import is `@capacitor/core` (`Capacitor`, `registerPlugin`, `WebPlugin`, `SystemBars`). Plugins load through `await import(...)`, for example `app/src/hooks/useBiometricAuth.ts:21`.
- Date and time: no `date-fns` `format` import in `components/` or `pages/`. The three `toLocaleString()` hits (`LogCapRow.tsx:32`, `LogsStatusLine.tsx:40`, `TimelineStats.tsx:40`) format counts, not dates.
- Auth tokens: `refreshAccessToken` is called only inside the auth store (`app/src/stores/auth.ts:536`, `:612`); `apiLogin` has one caller (`app/src/stores/auth.ts:341`). No refresh token appears in a query string.
- Controls: the two `default`/`ghost` pairs in `app/src/pages/Logs.tsx:411,422` carry `aria-pressed` and are the segmented control that `control-consistency.test.ts:27` exempts by name.
- Gates check their own input: the Polling gate asserts its parser on three sample strings before it scans (`agents-contracts.test.ts:580-582`), and the native log gate asserts it found more than five files (`agents-contracts.test.ts:790`).

### Findings

#### P3-1 Six hardcoded English strings pass the Localization gate

- **Severity:** MED, confirmed
- **Site:** `app/src/pages/Logs.tsx:419` (`App`, text of the log-source button); `app/src/components/dashboard/WidgetEditDialog.tsx:178` and `app/src/components/dashboard/DashboardConfig.tsx:167` (`DialogDescription` with class `sr-only`); `app/src/hooks/useBiometricAuth.ts:43` (`cancelTitle: 'Use PIN'` in `authenticateWithBiometrics`); `app/src/hooks/useNotificationDelivered.ts:59-60` (`'Unknown'` and `'Motion detected'` stored as `MonitorName` and `Cause`).
- **What is wrong:** These strings reach the user in English in every locale. The gate at `agents-contracts.test.ts:660-677` matches text attributes, `toast(` arguments and JSX text that opens and closes on one line. It does not match JSX text on its own line (the first three sites) or a string in an object property (the last two).
- **Why it matters:** A German or Persian user sees `App` on the Logs page and `Use PIN` in the OS biometric prompt. The two `sr-only` descriptions are the only text a screen reader announces for those dialogs, so the miss also falls under I3. `NotificationHistoryItem.tsx:58` renders `event.Cause`, so `Motion detected` shows in the notification list when a push has no cause.
- **Fix:** Move each string to a locale key in all eight locales and read it through `t()`. `app/src/pages/Logs.tsx:434` (`aria-label={t('logs.level_placeholder')}`) is the pattern three lines below the first site. `useBiometricAuth.ts` is not a React hook, so pass the cancel label in as an argument the way `reason` already arrives at line 38. For the gate, add a third pattern: a `.tsx` line whose trimmed content is only capitalized English words.
- **Verification:** Extend the test at `agents-contracts.test.ts:671` with the own-line pattern; it must fail on the three JSX sites before the fix (proven red, P2). `app/src/locales/__tests__/translation-keys.test.ts` covers the new keys.
- **Effort:** S (6 sites, 8 locale files)
- **Risk:** Low. The own-line pattern can match a capitalized identifier on a wrapped line; I ran it over `components/` and `pages/` and it returned exactly these three lines.
- **Contracts:** Localization, C3, I3, M1

#### P3-2 Two services reach stores through dynamic imports, not gates

- **Severity:** LOW, confirmed
- **Site:** `app/src/services/profile-bootstrap.ts:30`, `:59`, `:80`, `:202`, `:256`, `:341` (`await import('../stores/auth')`, `await import('../stores/settings')`); `app/src/services/profile-initialization.ts:94`, `:97`, `:218`, `:220` (`stores/auth`, `stores/query-cache`, `stores/settings`, `stores/dashboard`).
- **What is wrong:** The Service boundary contract says services reach stores only through gates. These 10 call sites import store modules directly and call `useAuthStore.getState()`. The gate at `agents-contracts.test.ts:534` matches only a line that starts with `import`, and `no-circular-deps.test.ts:34` walks the same static form, so both pass. `app/src/stores/profile.ts:35-36` imports both services statically, so the module graph holds a store to service to store loop that no test sees.
- **Why it matters:** No user-visible effect today, since a dynamic import resolves after module load. The contract's stated direction is not what the code does, and the next service author will copy the pattern that passes the gate.
- **Fix:** Route the calls through the context object that `profile-bootstrap.ts` already takes. `BootstrapContext` (`app/src/services/profile-bootstrap.ts:14`) carries `getDecryptedPassword` and `updateProfile`; add `setTokens`, `logout`, `clearQueryCache` and the settings reads to it, assembled in `stores/profile.ts`. `SessionsGate` with `registerSessionsGate` (`app/src/services/sessions.ts:37-51`) is the same pattern. If the maintainer prefers to keep the dynamic imports, change the contract's Never line to say so through the protocol.
- **Verification:** Widen the gate regex at `agents-contracts.test.ts:539` to also match `import\(\s*['"][^'"]*\/stores\/` under `services/`. It fails on these 10 sites first (proven red), then passes after the move.
- **Effort:** M (10 sites in 2 files, plus the context assembly)
- **Risk:** Medium. Bootstrap and rehydration run at startup and on every profile switch; a wrong wire shows as a failed login. `app/src/stores/__tests__/auth.test.ts` and the profile store tests cover the path.
- **Contracts:** Service boundary, M1, M2

#### P3-3 Query key shapes are hand-written in `useBulkDeleteEvents`

- **Severity:** LOW, confirmed
- **Site:** `app/src/hooks/useBulkDeleteEvents.ts:46` (`isEventListQueryFor`: `queryKey[0] === 'events' || queryKey[0] === 'monitorRecentEvents'`) and `:132` (`q.queryKey[0] === 'monitorRecentEvents' && q.queryKey[1] === owner`).
- **What is wrong:** The Server queries contract puts keys and invalidations in `app/src/lib/query/query-keys.ts`. This hook repeats two domain names and the index of the profile id as literals. The gate at `agents-contracts.test.ts:530` looks for `queryKey: [` and cannot see a predicate.
- **Why it matters:** If `monitorRecentEvents` (`query-keys.ts:112-116`) is renamed or gains a field before the profile id, the predicate stops matching with no type error. A bulk delete would then leave deleted events in the monitor's recent-events strip until the next refetch.
- **Fix:** Move `isEventListQueryFor` into `query-keys.ts` beside the two factories it describes, and add a domain-prefix key for recent events so line 132 becomes `invalidateQueries({ queryKey: ... })`. `queryKeys.events(owner)` at `useBulkDeleteEvents.ts:128` is the pattern on the line above.
- **Verification:** Add `queryKey\[\d\]\s*===\s*['"]` to the offender pattern in the test at `agents-contracts.test.ts:530`, exempting `lib/query/`. It fails on lines 46 and 132 first.
- **Effort:** S (2 sites, 1 file)
- **Risk:** Low. The existing bulk-delete tests assert the cache result.
- **Contracts:** Server queries, C4, M1

#### P3-4 The Polling gate decides literals only, so a named constant passes

- **Severity:** LOW, confirmed
- **Site:** `app/src/hooks/useDeveloperNotices.ts:46` (`refetchInterval: DEVELOPER_NOTICES.pollIntervalMs`, 24 hours at `app/src/lib/zmninja-ng-constants.ts:749`); `app/src/hooks/useTokenRefresh.ts:72` and `:119` (`setInterval(..., ZM_INTEGRATION.tokenCheckInterval)`, 60 seconds at `zmninja-ng-constants.ts:168`).
- **What is wrong:** The contract says `useBandwidthSettings` owns every recurring refresh interval. These three sites take the interval from a constant. The gate at `agents-contracts.test.ts:552-588` parses numeric literals, so `refetchInterval: SOME.CONSTANT` passes for any value.
- **Why it matters:** The two existing sites cost little: one request a day, and a token check that is local unless the token is near expiry. The gap is in the gate. A new 5-second poll written as a named constant would pass, and the user's bandwidth mode would not slow it.
- **Fix:** Either list these two files in the contract as the allowed exceptions, or move the values into the bandwidth table. Then make the gate positive: each `refetchInterval` value must mention `bandwidth.`, `staggeredRefetchInterval`, a settings read, `false`, or a parameter. `app/src/pages/Server.tsx:102` (`refetchInterval: bandwidth.daemonCheckInterval`) is the sanctioned form.
- **Verification:** The new assertion fails on `useDeveloperNotices.ts` until the file is exempted or changed. Keep the three self-checks at `agents-contracts.test.ts:580-582`.
- **Effort:** S (3 sites, 1 gate)
- **Risk:** Low. Contract text changes go through the self-improvement protocol (M3).
- **Contracts:** Polling, M1, M2

#### P3-5 Timeline scrubber state uses an inline storage key

- **Severity:** LOW, confirmed
- **Site:** `app/src/pages/Timeline.tsx:94` (`const SCRUBBER_KEY = 'timeline-scrubber-state'`), read and written at `:101`, `:103`, `:118` through `sessionStorage`.
- **What is wrong:** The Settings contract says per-device UI state belongs in `localStorage` under `STORAGE_KEYS`. I found 30 direct storage calls in 11 files. The other component and page callers take their key from `STORAGE_KEYS` (for example `SettingsLayout.tsx:37`, `HoverPreviewEditor.tsx:47`); `lib/security/secureStorage.ts` and `lib/collapse-storage.ts` are storage helpers that receive the key. This one declares the key inside the component and uses `sessionStorage`.
- **Why it matters:** No user-visible defect. The state is a one-shot handoff across a navigation, so `sessionStorage` is a reasonable store; the key is the part outside the contract, and a second writer could collide with it unnoticed.
- **Fix:** Add `timelineScrubberState` to `STORAGE_KEYS` (`app/src/lib/zmninja-ng-constants.ts:679`) and read it from there. `app/src/components/events/context/EventContextSequence.tsx:63` (`STORAGE_KEYS.eventContextReplayGrid`) is the pattern. If `sessionStorage` is intended, say so in the contract line.
- **Verification:** A grep gate: `(local|session)Storage\.\w+Item\(` whose first argument is a string literal or a constant declared in the same file. It fails on `Timeline.tsx` first.
- **Effort:** S (1 site)
- **Risk:** Low
- **Contracts:** Settings, Constants, C4

#### P3-6 Two self-checks in the contract test have slack

- **Severity:** LOW, theoretical
- **Site:** `app/src/tests/agents-contracts.test.ts:66` (`expect(contracts.length).toBeGreaterThanOrEqual(12)`); `app/src/tests/agents-contracts.test.ts:24-26` and `:87-90` (`sourceText` and the symbol check).
- **What is wrong:** `AGENTS.project.md` holds 21 contracts and the floor is 12, so nine contracts can be deleted or lose their heading and the test still passes. The symbol check tests each name against `sourceText`, which `walk` builds from every file under `app/src` except the `tests` directory. `__tests__` folders are included, so a symbol that survives only in a unit test satisfies "exists in app/src".
- **Why it matters:** I found no contract that relies on either gap today. Both checks report a number that does not describe what they claim, which is what M2 asks a gate not to do. The same file states the standard at `:971-973` ("A floor with real slack in it would let a partial parse through").
- **Fix:** Raise the floor to the real count, or compare against a list of contract names. Filter `__tests__` out of `sourceText`, as `codeFiles()` does at `agents-contracts.test.ts:426`.
- **Verification:** Existing test, tighter numbers. The tamper gate will flag the edit to a gate file; it needs the maintainer's `gate-change-approved` label.
- **Effort:** S (2 lines)
- **Risk:** Low
- **Contracts:** M2, C6

#### P3-7 The unparented-read clause of Aggregation has no count behind it

- **Severity:** LOW, theoretical
- **Site:** 28 `getCurrentSession()` calls in 16 files. Eleven have the form `profileId ? getSession(profileId) : getCurrentSession()` with an optional `profileId`: `app/src/components/ui/secure-image.tsx:100`, `app/src/hooks/useMonitorRecentEvents.ts:51`, `app/src/hooks/useEventNavigation.ts:86` and `:115`, `app/src/hooks/useEventTags.ts:60` and `:139`, `app/src/pages/hooks/useModeControl.ts:72`, `app/src/pages/hooks/usePTZControl.ts:43`, `app/src/pages/hooks/useMonitorNavigation.ts:90`, `app/src/pages/hooks/useAlarmControl.ts:54` and `:117`.
- **What is wrong:** The contract forbids an unparented current-profile read where an aggregate can be current, and its gate for that clause is review. `domain-context.md:441-445` says every multi-server read takes the owning `profileId` as a required prop with no default. These eleven sites keep the optional form. `getCurrentSession()` throws for an aggregate (`sessions.ts:94-95`), so a caller that omits `profileId` in a group gets a failed action.
- **Why it matters:** I did not find a caller that omits it. The callers are `MonitorDetail.tsx:167-223` and `EventDetail.tsx:167`, which take the owner from the route. The exposure is the next caller, and `tsc` will not flag it. The `ALL_PROFILES_ID` clause of the same contract already has a ratchet; this clause has the longer incident list (five commits at `domain-context.md:443`).
- **Fix:** Add a `currentSessionCalls` number to `app/.quality-baseline.json` next to `allProfilesIdRefs`, counted the way `app/scripts/quality-ratchet.mjs:98` counts `ALL_PROFILES_ID`. The count can then fall and never rise. Making `profileId` required at the eleven sites is the follow-up, the same change `server-resolver.ts` already took.
- **Verification:** `app/src/tests/quality-ratchet.test.ts` covers the ratchet script; add the new field there. Proven red: add one `getCurrentSession()` call and the ratchet fails.
- **Effort:** S for the ratchet (1 script, 1 baseline). M for required props (11 sites in 8 files).
- **Risk:** Low for the ratchet. Medium for required props, since each detail-page hook signature changes.
- **Contracts:** Aggregation, M1

### Path to 10/10

Worth it:

- P3-1. It is the only finding a user can see, and the gate pattern is one regex.
- P3-3 and P3-5. One file each, and each closes with a grep gate.
- P3-4, gate half. A positive check on `refetchInterval` values stops the next named-constant poll.
- P3-6. Two lines.
- P3-7, ratchet half. One baseline number turns a review-only clause into a counted one.
- Give Query UI states a script gate. It is one of two contracts whose only gate is review, and `{x.error.message}` in JSX is a pattern grep can decide. Today that grep returns one site, `app/src/components/BackgroundTaskDrawer.tsx:137`, which is deliberate (see section 4), so the gate would start with one named exemption.

Not worth it:

- P3-2 as a full move to gates. Ten call sites on the startup path for no behavior change. Widening the gate and listing the two files as exempt, or rewording the contract's Never line, gets the same guarantee for new code.
- P3-7, required props at all eleven sites in one change. The ratchet holds the line; convert each site when its file is next touched.
- A script gate for Constants. "A magic number where a named constant belongs" needs judgment. I found three inline timeout literals in `components/`, `pages/` and `hooks/` (`AskPanel.tsx:153`, `QRScanner.tsx:166`, `Profiles.tsx:254`), which is too few to justify a heuristic.
- Bringing the 28 over-long files under 400 lines (C2). `app/.lint-baseline.json` holds `max-lines` at 28 and the ratchet only lets it fall. Splitting `zmninja-ng-constants.ts` (1659 lines) or `AskPanel.tsx` (1065) for the count alone is churn.
- Replacing the 55 `asProfileId(...)` casts with typed boundaries. The brand already makes `tsc` reject a raw string in a query key; the casts sit at storage and payload boundaries where a string is all there is.

## Pillar 4: Architecture and modularity (8.7/10)

Scoring: One confirmed MED (P4-1, mechanism confirmed, effect not observed in the running app) and four confirmed LOW. P4-7 is theoretical. P4-2 and P4-6 are listed as P3-2 and P3-3.

Repo `/Users/arjun/fiddle/zmNinjaNg`, branch `main`, commit `9c5340457`. Read only. Paths are relative to `app/src/` unless they start with `agents/`, `docs/`, or `AGENTS`.

The static module graph has no cycles and query keys go through one factory. The points lost are for one persistence defect in the profile store (P4-1), a service boundary that dynamic `import()` walks around unseen by both gates (P3-2), and a `lib/` folder that imports stores and services with no rule or count on it (P4-4).

How I checked: I read the files cited below, and I ran a scratch copy of the cycle walker (same regex as `tests/no-circular-deps.test.ts`) over the 1013 `.ts`/`.tsx` files under `app/src` in three modes: runtime static imports, static plus `import type`, and static plus `import()`. I did not run vitest or any npm script.

### Strengths verified

- No runtime static cycle. My walker reports `runtime static cycles 0` over 1013 files, which matches what `tests/no-circular-deps.test.ts:100` (`has no circular dependencies under app/src`) asserts. The walker also has a regression test for the multi-line import list it once missed (`tests/no-circular-deps.test.ts:106`).
- No service statically imports a store. The only static `stores/` import in `services/` is `services/download.ts:23`, and it is `import type`. Gate: `tests/agents-contracts.test.ts:534`.
- Gate injection is used the same way in three services: `registerSessionsGate` (`services/sessions.ts:50`), `setDownloadTaskStoreGate` (`services/download.ts:33`), `setPushServiceStoreGates` (`services/pushNotifications.ts:64`, registered from `stores/notifications.ts:29`). `services/session-flags.ts` is a leaf with no imports so `stores/auth.ts:22` can read it without a cycle, and `tests/agents-contracts.test.ts:732` holds that line.
- One query-key factory. Outside `lib/query/` there is no `queryKey: [` in non-test code (gate at `tests/agents-contracts.test.ts:530`), and every `invalidateQueries` / `refetchQueries` call I found takes its key from `queryKeys.*` (`hooks/useScopedEvents.ts:316`, `hooks/useScopedTimelineEvents.ts:187`, `hooks/useNotificationBadgeNudge.ts:40`). The two exceptions are in P3-3.
- Profile id sits at index 1 of every profile-scoped key (`lib/query/query-keys.ts:33-187`), and the profile-wide cache operations match on the id, not on position (`removeProfileQueries`, `stores/query-cache.ts:66`).
- `ApiClient` construction is confined to four files and gated (`tests/agents-contracts.test.ts:696`).
- Settings persistence is versioned with a migration that runs for every older version (`SETTINGS_VERSION = 13`, `migrateSettings`, `stores/settings.ts:725-744`, wired at `stores/settings.ts:951-952`). The dashboard store does the same (`stores/dashboard.ts:206-210`).
- Secrets stay out of persisted blobs. The auth store drops the anonymous probe slice and keeps refresh tokens in secure storage (`partialize`, `stores/auth.ts:647-658`; `encryptedAuthStorage`, `stores/auth.ts:122`). The notifications store strips `ImageUrl`, which can carry a token, before writing (`stores/notifications.ts:759-768`) and caps the list (`stores/notifications.ts:469`).
- Per-device UI state writes to `localStorage` inside `try`/`catch` at every site I read (`lib/collapse-storage.ts:20-25`, `components/events/context/EventContextSequence.tsx:70-76` and `:87-93`).
- Stream connection keys are composite, so two servers with the same monitor id do not share one (`monitorCacheKey`, `stores/monitors.ts:15`; callers at `hooks/useStreamLifecycle.ts:305`, `:441`, `:537`).

### Findings

#### P4-1 Profile store persists its initialization flags, so a warm start skips the loading gate

- **Severity:** MED, confirmed for the mechanism. I did not observe the effect in a running app.
- **Site:** `stores/profile.ts:758-761` (the `persist` options hold only `name` and `onRehydrateStorage`, no `partialize`); state fields `isInitialized`, `isBootstrapping`, `bootstrapStep` at `stores/profile.ts:98-100`; the gate they feed at `App.tsx:200` (`if (!isInitialized)`) and `App.tsx:404-415` (bootstrap overlay); `setInitializationState`, `services/profile-initialization.ts:76-85`.
- **What is wrong:** Without `partialize`, zustand writes the three flags to `localStorage` with the profiles. After the first successful start the stored blob says `isInitialized: true`, and `localStorage` hydration is synchronous, so the next launch has `isInitialized === true` before `handleProfileRehydration` has run. I reproduced the library behaviour on a toy store with the installed zustand 5.0.9: seeded `{isInitialized:true,isBootstrapping:true,bootstrapStep:"auth"}` came back as `right after create: {"profiles":[],"isInitialized":true,"isBootstrapping":true,"bootstrapStep":"auth"}`.
- **Why it matters:** The routes mount while `clearStaleState` (`services/profile-initialization.ts:90-102`) is still pending. That function logs the profile out and calls `queryClient.clear()`, so the first render's queries start against auth state that is about to be reset and their cache entries are then wiped. If the app is killed during bootstrap, the next launch also restores `isBootstrapping: true` and shows the overlay with `pointer-events-none` (`App.tsx:404`) until rehydration resets it. The three splash-hang failsafes (`App.tsx:182-198`) only set `isInitialized`, never `isBootstrapping`.
- **Fix:** Add `partialize: (s) => ({ profiles: s.profiles, virtualProfiles: s.virtualProfiles, currentProfileId: s.currentProfileId })` to the profile store's `persist` options. Existing examples: `stores/dashboard.ts:205`, `stores/notifications.ts:759`, `stores/auth.ts:647`. Old blobs still carry the flags, so also drop them on read (a `merge` that ignores the three keys, or a `version` bump with a `migrate` that deletes them, as `stores/settings.ts:738` does).
- **Verification:** New real-store test, red first: seed `localStorage[STORAGE_KEYS.profilesStore]` with `isInitialized: true, isBootstrapping: true, bootstrapStep: 'auth'`, import the store, and assert all three are at their defaults before `onRehydrateStorage` resolves. A second assertion: after a `set`, the stored JSON has no `isInitialized` key. Then `sh scripts/stop-gate.sh`.
- **Effort:** S (one store, one test file).
- **Risk:** Startup changes on every warm start: the loading fallback shows until the early bootstrap steps finish, which is what `App.tsx:200` was written to do but is not what users see today. The Android case where `onRehydrateStorage` never fires (`App.tsx:182-188`, commit `31d97c7` per that comment) then depends on the existing failsafes again, so test a cold and a warm start on a device.
- **Contracts:** I2, P2, Stores contract.

#### P4-3 The cycle gate's header describes a check the code does not make

- **Severity:** LOW, confirmed.
- **Site:** `tests/no-circular-deps.test.ts:2` and `:103` ("AGENTS.md rule 28"); `:7-8` ("including type-only ones"); `:70` (`if (match[1]) continue; // type-only: erased, no runtime edge`).
- **What is wrong:** The header says the walker counts `import type` edges because a type-only cycle becomes real when someone drops the `type` keyword. The code skips them. Two type-only cycles exist today: `stores/backgroundTasks.ts:2` with `services/download.ts:23`, and `hooks/useEventsAround.ts:31` with `lib/event/event-context-view.ts:12`. The header and the failure message also cite "rule 28", and `AGENTS.md` no longer has numbered rules (IDs are I, P, C, M). `tests/dependency-classification.test.ts:2` and `tests/no-em-dash.test.ts:2` cite old numbers the same way.
- **Why it matters:** A reader who trusts the header believes the two cycles above cannot exist. This is the M2 case: the gate's exit code is right, and its description of what it measures is not.
- **Fix:** Pick one. Either correct the header and message to say type-only edges are skipped and why, or make the header true by moving the two types below both sides. `services/pushNotifications.ts` already declares its own gate interface from `types/` and `api/types.ts` instead of importing a store type; `services/download.ts` can declare the slice of `BackgroundTasksState` it uses the same way, and `EventAroundRow` can live in `lib/event/`.
- **Verification:** If the types move, flip line 70 to count type edges and run the test: it fails on the current tree with the two paths above, then passes.
- **Effort:** S.
- **Risk:** Any edit to this file trips the tamper gate, comments included.
- **Contracts:** M2, Service boundary contract.

#### P4-4 `lib/` imports stores and services, and nothing states or counts that direction

- **Severity:** LOW, confirmed.
- **Site:** 13 runtime static edges from `lib/` to `stores/`: `lib/logger.ts:17`, `lib/time.ts:5`, `lib/monitor/multiport.ts:15-16`, `lib/profile/notification-profile.ts:10`, `lib/assistant/scoped-servers.ts:20-21`, `lib/assistant/model-download.ts:17`, `lib/assistant/native-model-download.ts:10`, `lib/assistant/gemini-nano-download.ts:14`, `lib/assistant/system-model-eval.ts:17`, `lib/log-file/index.ts:1`, `lib/log-file/indexeddb.ts:12`. Three from `lib/` to `services/`: `lib/assistant/monitor-stage.ts:20`, `lib/assistant/tools-readonly.ts:16`, `lib/assistant/object-labels.ts:17`. Smaller upward edges: `hooks/useMeasuredWidth.ts:17` imports `components/montage/hooks/useContainerResize`; `components/monitor-detail/MonitorControlsCard.tsx:14` and `MonitorSettingsDialog.tsx:21` import a type from `pages/hooks/useModeControl`.
- **What is wrong:** The only layering rule in `AGENTS.project.md` covers services and stores. `lib/` reads as the bottom layer (stores import it 35 times) but also imports upward, so `stores/` and `lib/` depend on each other at folder level. At least three of the cycles that P3-2's dynamic imports defer close through a `lib/` module that statically imports `stores/profile.ts` (`multiport.ts`, `notification-profile.ts`, `ssl-trust.ts`).
- **Why it matters:** No user-visible effect. Each new `lib/` module that reads a store makes the next static cycle one import away, and the fix so far has been a dynamic import at the call site (`stores/profile.ts:75`, `:297`, `:360`, `services/profile-bootstrap.ts:276`).
- **Fix:** Hold the count instead of moving files. Add the number of non-test `lib/` files that import `stores/` or `services/` to the quality ratchet, the same way it holds the `ALL_PROFILES_ID` count (Aggregation contract gate), and add one line to the Service boundary contract naming the direction. Two cheap moves: `useContainerResize` to `hooks/`, and the `MonitorFunction` type to `api/types.ts` beside the schema it describes.
- **Verification:** The ratchet baseline records today's count and fails when it grows.
- **Effort:** S for the ratchet and the two moves. L to remove the edges, which I do not recommend.
- **Risk:** Baseline and contract edits go through the self-improvement protocol and the tamper gate.
- **Contracts:** C5, C7, M1, Service boundary contract.

#### P4-5 The monitors store persists one-shot stream connection keys

- **Severity:** LOW. Confirmed that it persists; the cost is theoretical.
- **Site:** `stores/monitors.ts:44` and `:70` (`persist` with only `name: STORAGE_KEYS.monitorStore`); `getConnKey`, `stores/monitors.ts:47`; callers `hooks/useStreamLifecycle.ts:305`, `:441`, `:537` (`regenerateConnKey`) and `:119`, `:560` (`clearConnKey`).
- **What is wrong:** A connkey is minted on mount and removed on unmount, and the store's own comment says a quit key must not be reused (`stores/monitors.ts:58-60`). Persisting it means every mint and every clear rewrites the whole map to `localStorage` synchronously, once per tile on a montage. Keys of streams that were live when the app was killed stay in storage: `clearConnKey` runs only on unmount, and profile deletion (`stores/profile.ts:355-369`) clears settings, dashboard, notifications, and seen state but not this map. `getConnKey`, the one reader that would reuse a stored key, has no caller outside tests.
- **Why it matters:** Wasted synchronous writes on the stream start path and entries that never leave storage. Nothing reads the persisted value back.
- **Fix:** Remove the `persist` wrapper from `stores/monitors.ts`, as the session-only stores do (`stores/returnHighlight.ts`, `stores/deleteSelection.ts`), and delete `getConnKey` with its tests if the maintainer agrees it is dead.
- **Verification:** `hooks/__tests__/useStreamLifecycle.test.ts` and `stores/__tests__/monitors.test.ts` stay green apart from the `getConnKey` cases; new assertion that `localStorage` has no `STORAGE_KEYS.monitorStore` entry after `regenerateConnKey`, red first.
- **Effort:** S.
- **Risk:** Low. Existing installs keep one orphan `localStorage` key unless a one-line removal is added. Deleting tests trips the tamper gate.
- **Contracts:** C2, Stores contract.

#### P4-7 Leaves of the `events` key domain differ only by length and position

- **Severity:** LOW, theoretical.
- **Site:** `lib/query/query-keys.ts`: `eventsList` (`['events', profileId, filters, limit, ...]`, 8 items), `eventsWidget` (`['events', profileId, monitorIdFilter, limit, onlyDetectedObjects]`, 5 items), `eventsTimelineWidget` (`['events', profileId, 'timeline-widget', startMs]`), `eventsAround` (`['events', profileId, 'around', ...]`).
- **What is wrong:** Two leaves carry a tag at index 2 and two put data there. No two leaves collide today. A new 5-item leaf with a string at index 2 and a number at index 3 would share a cache entry with `eventsWidget`.
- **Why it matters:** A collision would show one widget's rows in another surface, and nothing would flag it.
- **Fix:** Put a literal tag at index 2 of `eventsList` and `eventsWidget`, as the other two leaves already do. Every reader goes through the factory, so the change is local to that file.
- **Verification:** A unit test in `lib/query/__tests__/` that builds every `events` leaf and asserts index 2 is a string literal tag unique to that leaf. It fails today for `eventsList` and `eventsWidget`, which put data there. Today's two keys cannot collide (8 items against 5, and React Query hashes the whole array), so a full-key collision test would pass and prove nothing.
- **Effort:** S.
- **Risk:** Low. P3-3 should land first so no predicate depends on positions past index 1.
- **Contracts:** Server queries contract.

#### P4-8 Module headers that describe an earlier design

- **Severity:** LOW, confirmed.
- **Site:** `stores/query-cache.ts:1-9` and `:43-48` (`clearQueryCache`: "Used when switching profiles"); `services/sessions.ts:5-9` ("later tasks (All Profiles) build sessions for non-current profiles too, and Task 6 upgrades...").
- **What is wrong:** `lib/query/query-keys.ts:11-15` says the cache survives a profile switch, and the only caller of `clearQueryCache` is the cold-start path (`services/profile-initialization.ts:97-98`). The sessions header still speaks of plan tasks that have shipped.
- **Why it matters:** These two files are where a reader learns the cache and session model, and both contradict the code next to them.
- **Fix:** Rewrite the two comments to state current behaviour. `lib/query/query-keys.ts:1-19` is the in-repo example of a header that does.
- **Verification:** Review; no gate reads these comments.
- **Effort:** S.
- **Risk:** None.
- **Contracts:** P10.

### Path to 10/10

Worth it:

- P4-1. It is the one item with a user-facing consequence, and the fix is a `partialize` and a test.
- P3-3, then P4-7. Both are small edits in or next to the key factory, and each adds a check that fails on today's tree.
- P4-3. Either make the header true or correct it; while the gate file is open, fix the "rule 28" citation.
- P4-5. Dropping `persist` from the monitors store removes writes and a dead reader.
- P3-2, as one change with its gate extension. Do it after P4-1 so bootstrap is touched once with tests already in place.
- The ratchet half of P4-4, so the count of `lib/` files that import stores or services cannot grow.
- P4-8, folded into whichever change next touches those two files.

Not worth it:

- Moving the 14 `lib/` modules that read stores into `hooks/` or `services/`. It is a large rename with no behaviour change; the ratchet gets most of the value.
- Splitting `stores/settings.ts` (955 lines), `stores/profile.ts` (896), and `stores/notifications.ts` (888) for this pillar. C2's `max-lines` baseline (28 in `app/.lint-baseline.json`) already holds the count, and a split of the profile store would cut across the bootstrap ordering that P4-1 and P3-2 touch.
- Adding `version` and `migrate` to the profile, notifications, favorites, and seen stores before a shape change needs them. The ad hoc migrations in `handleProfileRehydration` (`services/profile-initialization.ts:190-197` and `:215-224`) work; adopt the `SETTINGS_VERSION` pattern at the next shape change.
- Replacing the hand-written cycle walker with madge. The file header gives the reason, and C1 makes a new dependency the last resort.
- Removing the four deferred cycles that remain after P3-2 (`stores/profile.ts` with `stores/notifications.ts`, and the `lib/` ones). They are load-order safe and the store-to-store one is commented at `stores/profile.ts:355-360`.

## Pillar 5: Test quality and automation trust (7.0/10)

Scoring: Four confirmed MED (P5-1, P5-2, P5-3, P5-6) and five confirmed LOW. P5-7 is theoretical. One plausible bug the suite would miss: a timeline that renders its empty state on a server that has events passes four scenarios.

Repo `/Users/arjun/fiddle/zmNinjaNg`, branch `main`, commit `9c5340457`. Read only; no file in the repo changed.

The unit suite and its gates are strong. The points lost are in the browser e2e steps, where 27 `Then` steps can still skip on a value read from the UI they test, and in two gates that report a number that does not mean what it says.

How I counted: two throwaway TypeScript AST scripts (outside the repo) over `app/src/**/*.test.ts(x)` and `app/tests/steps/*.ts`. Every site below was then read in the file.

### Strengths verified

- The step files have a structural gate that runs in the unit suite. `app/src/tests/e2e-steps.test.ts` fails a `Then` with no `expect` (`gives every Then step an assertion that can fail`), a `Then` that returns early on `isVisible()`, an unreferenced step, and a sleep count above the per-file budget (`SLEEP_BUDGET`). No e2e run is needed to see these.
- Capability skips mostly come from the ZoneMinder API, as the testing playbook requires. `serverHasEvents` (`app/tests/steps/events.steps.ts:15-22`), `hasPTZ = await isMonitorControllable(...)` (`app/tests/steps/ptz.steps.ts:49`), `getZoneCount` (`app/tests/steps/zone-overlay.steps.ts:60`), `serverHasSecondMonitor` (`app/tests/steps/monitor-navigation.steps.ts:21-27`). Of 64 `Then` steps with an early return, 37 skip on an API fact or on a flag set after a hard-asserted action.
- Steps with no DOM outcome assert the network request. `attachPtzRequestCapture` (`app/tests/steps/ptz.steps.ts:22-31`) and `attachAnalysisRequestCapture` (`app/tests/steps/analysis-frames.steps.ts:23-33`).
- Unit tests almost always assert. 5,103 `it`/`test` bodies in 444 files; 5 have no assertion, all in one file (P5-5). No `.skip`, `.only`, `.todo`, `xit` in `app/src` or `app/tests`; no `@skip` tag in `app/tests/features`.
- Every module in `app/src/services/` (11) and `app/src/lib/security/` (5) has a test file. `app/src/lib/security/__tests__/ssl-trust.test.ts` covers the accept-all first-use case (`:85`), host collision between two profiles (`:102`), and native rejection (`:245`).
- CI runs three independent checks on test quality: mutation smoke with five targets (`.github/workflows/ci.yml:213`, `app/scripts/mutation-smoke.mjs:11-48`), proven-red (`ci.yml:226`), and flake-check (`ci.yml:255`).
- The quality ratchet holds internal mocks at 67 files and existence-only assertions at 204, and bans a `zustand/react/shallow` stub outright (`app/src/tests/quality-ratchet.test.ts:70-76`).
- Bootstrap tests run against the real stores through the fake gates (`app/src/stores/__tests__/profile-bootstrap.test.ts:3-4`).

### Findings

#### P5-1 Timeline scenarios skip on a flag read from the page they test

- **Severity:** MED, confirmed.
- **Site:** `app/tests/steps/timeline.steps.ts:120`, `Given('there are events on the timeline')`: `hasTimelineEvents = await content.isVisible().catch(() => false);`. Second writer at `:143` (`hasTimelineEvents = false` when no `scrubber-density-` marker renders). Readers: `:128`, `:166`, `:292`, `:300`, `:310`, `:316`, `:324`, `:334`, `:347`, `:356`, `:365`, `:376` (7 are `Then` steps, 5 are `When` steps). Used by `app/tests/features/timeline.feature:23`, `:61`, `:71`, `:78`.
- **What is wrong:** Whether the timeline has events is read from `timeline-content`, the element under test. If the timeline renders its empty state on a server that has events, or the scrubber stops drawing density markers, the flag is false and every later step in four scenarios returns before its `expect`.
- **Why it matters:** A timeline that shows nothing passes event navigation, the alarm-marker switch (#622), row hide, and the untick-All scenario. These are the only automated cover for those journeys.
- **Fix:** Derive the flag from the API, cached per worker, the way `serverHasEvents` does in `app/tests/steps/events.steps.ts:15-22`. The timeline shows a date window, so count events in that window: add a helper next to `getMonitorEventCountSince` (`app/tests/helpers/zm-api.ts:181`) that takes the window the page shows. When the count is above zero, assert `timeline-content` is visible and that at least one density marker exists; remove the `:143` downgrade.
- **Verification:** Prove one scenario red by hand per the testing playbook (stash a source change that forces the empty state, `npx bddgen`, `npx playwright test --grep "<scenario>"`). The extended gate from P5-2 must name this file before the fix and pass after.
- **Effort:** M (1 flag, 12 readers, 1 new helper).
- **Risk:** The demo server's default window can be empty on some days; the helper must use the same window as the page or the scenarios fail for the wrong reason.
- **Contracts:** C6, P2, M1.

#### P5-2 The early-return gate only sees `isVisible()` written inside the `if`

- **Severity:** MED, confirmed.
- **Site:** `app/src/tests/e2e-steps.test.ts`, test `no Then skips itself when the UI it asserts is missing`: the filter is `/\.isVisible\s*\(/.test(stmt.expression.getText(s.source)) && hasReturn(stmt.thenStatement)`. Test `no capability flag has both an API source and an isVisible source` passes any flag whose only source is the UI.
- **What is wrong:** A probe bound to a name, a `.count()` read, or a module flag set in another step passes the gate. `app/tests/steps/logs.steps.ts:40-41` (`const emptyVisible = await empty.isVisible(...)` then `if (emptyVisible) return;`) is the exact shape the gate describes and it passes. The file already has `visibilityNames` for the `[A65]` test; the early-return test does not use it. By my classification 27 of the 64 early-return `Then` steps skip on a UI-derived value (sites in P5-1 and P5-3).
- **Why it matters:** The gate's green is read as "no `Then` can skip on missing UI". That statement is false for 27 steps, so new ones of the same shape will land unnoticed (M2).
- **Fix:** In the early-return test, treat a condition as UI-derived when it names (a) a local from `visibilityNames`, (b) a local or module variable assigned from `.isVisible(`, `.count()`, or `evaluateAll` on a locator anywhere in the file. Hold today's offenders in `EARLY_RETURN_ALLOWLIST` (it exists and is empty) with a reason each, and shrink it as P5-1 and P5-3 land. Pattern: `VISIBLE_TIMEOUT_BUDGET` in the same file.
- **Verification:** Gate work: prove the new assertion red against a scratch step, then remove the scratch in the same commit (testing playbook). The tamper gate will flag the changed gate file; the maintainer applies the label.
- **Effort:** S (1 file).
- **Risk:** False positives on flags that record a hard-asserted action (`favoriteToggled`, `downloadClicked`); restrict the rule to assignments whose right side reads a locator.
- **Contracts:** M1, M2, C6, C7.

#### P5-3 More `Then` steps that skip or pass on what the UI happens to show

- **Severity:** MED, confirmed.
- **Site:**
  - `app/tests/steps/events.steps.ts:34-56`, `I should see events list or empty state`: `expect(eventCount > 0 || emptyVisible).toBeTruthy()` although `serverHasEvents()` is in the same file. It also fills `preFilterEventIds`, which `:63` and `:94` skip on.
  - `app/tests/steps/events.steps.ts:725-729` and `:762-766`: relative-time checks return when `cardCount === 0` / `tileCount === 0`.
  - `app/tests/steps/logs.steps.ts:37-45`, `the Logs page should show no entries`: one unretried probe, then `count()` on `logs-list`; a page that renders neither list nor empty state counts 0 and passes.
  - `app/tests/steps/analysis-frames.steps.ts:57`: `mjpegTransport = (await page.getByTestId('video-player-mjpeg').count()) > 0`; readers `:80`, `:87`, `:94`.
  - `app/tests/steps/monitor-navigation.steps.ts:83`: `streamCheckable = streamMonitorIdBefore != null`; reader `:92`.
  - `app/tests/steps/ptz.steps.ts:112`: `ptzStopClicked = await stopBtn.isVisible().catch(() => false)`; reader `:118-121`.
  - `app/tests/steps/event-context.steps.ts:118-122`: `sequenceListIds` from rendered rows; ten readers from `:127` to `:297`.
- **What is wrong:** Each step decides whether to assert from the element it asserts on. An Events page that shows the empty state on a server with events passes the list step and silently skips the date-filter diff, post-clear, and relative-time steps. A live player that stops mounting `video-player-mjpeg` skips all analysis-frame and stream-follow assertions.
- **Why it matters:** The failure these scenarios exist for (nothing renders) is the one case they cannot report.
- **Fix:** Events: `if (await serverHasEvents()) await expect(eventCards.first()).toBeVisible(...)` before accepting the empty state; same for the two relative-time steps. Logs: `await expect(empty.or(list)).toBeVisible()` then `toHaveCount(0)` on entries (pattern at `logs.steps.ts:109`). Transport flags: read the profile's streaming mode from the settings the scenario seeds, or the API, the way `monitor-navigation.steps.ts:21-27` replaced arrow visibility with `getNavigableMonitorCount`. PTZ stop: assert the button from the control's capability data, as `ptz.steps.ts:66-87` does for power buttons. Sequence play: the count of events in the window is an API fact; `getMonitorEventCountSince` is the template.
- **Verification:** Each scenario proven red by hand (testing playbook), then listed off the P5-2 allowlist.
- **Effort:** M (7 flags, about 20 reader steps, 4 files beyond P5-1).
- **Risk:** The demo server can have zero events in a filtered window; keep the API check on the same query the page makes.
- **Contracts:** C6, P2.

#### P5-4 The zone toggle `Then` steps assert nothing about the toggle state

- **Severity:** LOW, confirmed.
- **Site:** `app/tests/steps/zone-overlay.steps.ts:27-40` (`the zone toggle should be active`) and `:42-50` (`the zone toggle should be inactive`); scenario at `app/tests/features/monitor-detail.feature:41-46`.
- **What is wrong:** Both steps assert `toBeVisible()` on the button, compute `isOverlayVisible` / `hasSecondaryVariant`, and log them. No assertion reads either value. The check also looks for `bg-secondary`, a pressed style the Controls contract forbids; the button is `variant={showZones ? 'default' : 'outline'}` with `aria-pressed={showZones}` (`app/src/pages/MonitorDetail.tsx:565-566`). The `expect` on visibility is what satisfies the "every Then asserts" gate.
- **Why it matters:** A toggle that no longer changes state passes its own two `Then` steps; only the `When` at `:15-25` (label flip) stands in the way.
- **Fix:** `await expect(zoneToggle).toHaveAttribute('aria-pressed', 'true')` and `'false'`; drop the logged probes. Pattern: `app/tests/steps/all-profiles.steps.ts:184-186`.
- **Verification:** Prove red by hand with `aria-pressed` removed from the button. `app/src/tests/control-consistency.test.ts` already holds the pressed pair in source.
- **Effort:** S (2 steps).
- **Risk:** None I can see.
- **Contracts:** C6, Controls.

#### P5-5 Five bootstrap unit tests have no assertion

- **Severity:** LOW, confirmed.
- **Site:** `app/src/stores/__tests__/profile-bootstrap.test.ts:154` (`handles password decryption failure gracefully`), `:163`, `:238`, `:281`, `:311`. Also `:341-358`, `runs all bootstrap steps in sequence`: five bare `toHaveBeenCalled()` and no order check.
- **What is wrong:** Each body awaits the function and ends. It fails only on a throw. The test at `:154` says in a comment "Auth should not proceed without decrypted password" and never checks `login`. The C6 ratchet counts `toBeInTheDocument()` and `toBeDefined()` only (`app/scripts/quality-ratchet.mjs`, `existenceAssertions`), so a test with zero `expect` is invisible to it.
- **Why it matters:** Bootstrap decides whether a profile logs in. A change that logs in with an undecryptable password, or writes a bad `cgiUrl` after a failed fetch, keeps these five green.
- **Fix:** Assert the outcome each name states: `expect(loginSpy).not.toHaveBeenCalled()` at `:154`; `expect(mockContext.updateProfile).not.toHaveBeenCalled()` for the three fetch failures; the resulting auth-store state at `:163`. Pattern: `:150-151` in the same file. Add one AST check under `app/src/tests/` that fails an `it` body with no `expect`, modelled on `collectSteps` in `e2e-steps.test.ts` (M1).
- **Verification:** Existing behavior, so proven-red cannot go red against the old code; prove each new assertion by mutating the source line by hand, or add `bootstrapAuth` to `app/scripts/mutation-smoke.mjs`. The new gate is proven red against a scratch test.
- **Effort:** S (1 file, plus 1 gate).
- **Risk:** The AST gate must accept `expect` inside local helpers; my scan allowed those and still found only these five.
- **Contracts:** C6, M1.

#### P5-6 The first-use certificate prompt path in bootstrap has no test

- **Severity:** MED, confirmed.
- **Site:** `app/src/services/profile-bootstrap.ts:363-369`, `bootstrapSSLTrust`: https portal, `allowSelfSignedCerts` on, no stored fingerprint, then `getServerCertFingerprint` and `requestCertTrust(profile.id, certInfo)`. Also `:317-318`, `bootstrapServerMap`: `buildServerMap` / `setServerMap`.
- **What is wrong:** The only test of `bootstrapSSLTrust` is the negative http case (`app/src/services/__tests__/profile-bootstrap-ssl.test.ts:48`). No test outside `cert-trust-event.test.ts` names `requestCertTrust`. The bootstrap suite mocks `getServers` to `[]` (`app/src/stores/__tests__/profile-bootstrap.test.ts:58`), so the multi-server branch never runs there. `mutation-smoke.mjs` has no target in `lib/security/` or this file.
- **Why it matters:** This branch is what shows the trust dialog after an upgrade. If the condition at `:363` inverts or the request is dropped, a self-signed https profile stays in accept-any-certificate mode with no prompt (the Native contract's deliberate first-use state), and no test notices. A lost server map routes multi-server monitors to the wrong host.
- **Fix:** In `profile-bootstrap-ssl.test.ts`, add the https case: resolve `getServerCertFingerprint` with a cert and assert the handler registered through `onCertTrustRequest` received `(id, cert)`. Add a `bootstrapServerMap` test with two servers and assert the map read back through `server-resolver`. Add one mutation target for `:363` (`startsWith('https://')` to `startsWith('http://')`).
- **Verification:** `npm run test:mutation` must report the new target caught; that is the red proof for a test of existing behavior.
- **Effort:** S (2 tests, 1 mutation target).
- **Risk:** The tamper gate flags `mutation-smoke.mjs` as a gate file.
- **Contracts:** I3, C6, Native, P2.

#### P5-7 Mutation smoke counts any failed run as a caught mutation

- **Severity:** LOW, theoretical (all six test files in `testGlobs` exist today).
- **Site:** `app/scripts/mutation-smoke.mjs:58-62` (`return 1; // treat as failure`) and `:78-80` (`if (status !== 0) { console.log(\`PASS: ...\`)`).
- **What is wrong:** A timeout, a vitest crash, or a `testGlobs` path that no longer matches a file all exit non-zero, and the script prints PASS. It checks the exit code and not what produced it.
- **Why it matters:** A renamed test file turns its mutation target into a permanent pass, in the gate whose job is to show the tests can fail (M2).
- **Fix:** Run each target's globs once on the unmutated file and require exit 0 before mutating; treat timeout or signal as an error exit, not as caught.
- **Verification:** `npm run test:scripts` case: a target whose glob matches nothing must exit non-zero.
- **Effort:** S.
- **Risk:** Doubles the run from about nine seconds; still small.
- **Contracts:** M2.

#### P5-8 The fixed-sleep baseline is five above the real count

- **Severity:** LOW, confirmed.
- **Site:** `app/.quality-baseline.json:6` (`"fixedSleeps": 37`); `node scripts/quality-ratchet.mjs` prints `fixedSleeps: 32`; slack rule at `app/src/tests/quality-ratchet.test.ts:78-82` allows a gap of 5.
- **What is wrong:** The baseline sits exactly at the allowed slack, so five new sleeps pass this gate. `SLEEP_BUDGET` in `e2e-steps.test.ts` holds the true per-file count (sum 32) and does catch them, so two gates guard one number and one is stale.
- **Why it matters:** No leak today. The cost is a gate whose number is wrong and a failure message that will point at the wrong place the next time a sleep is removed.
- **Fix:** `node scripts/quality-ratchet.mjs --update` (lowering needs no approval, C7), or drop `fixedSleeps` from the ratchet and keep `SLEEP_BUDGET` as the single gate.
- **Verification:** `npx vitest run src/tests/quality-ratchet.test.ts src/tests/e2e-steps.test.ts`.
- **Effort:** S.
- **Risk:** The tamper gate flags a baseline change even when it lowers.
- **Contracts:** C7, M2.

#### P5-9 The navigation step hides a broken sidebar link

- **Severity:** LOW, confirmed.
- **Site:** `app/tests/steps/common.steps.ts:99-108`, `When('I navigate to the {string} page')`: `catch { await page.evaluate((r) => { window.location.hash = \`#/${r}\`; }, route); }`.
- **What is wrong:** When the click on `nav-item-<route>` fails for any reason, the step sets the URL hash and continues. The comment gives one reason (a link scrolled off-screen); the `catch` takes all of them.
- **Why it matters:** Nearly every scenario starts with this step. A sidebar link that is missing, covered, or disabled never fails a scenario.
- **Fix:** Remove the fallback; `locator.click()` scrolls the target into view. If the Logs link still fails, call `scrollIntoViewIfNeeded()` before the click.
- **Verification:** One full `npm run test:e2e` pass; prove red by hand with one nav item removed.
- **Effort:** S (1 step), but it needs the full 18-minute run.
- **Risk:** May expose real flakes on the 375px and landscape viewports that the fallback covers today.
- **Contracts:** C6.

#### P5-10 Four `Then` steps pass on any one of several states

- **Severity:** LOW, confirmed.
- **Site:** `app/tests/steps/settings.steps.ts:15-26` (`hasThemeControls || hasLanguageControls || hasSwitches`, one unretried read); `settings.steps.ts:128-131` (fallback `expect(page.locator('body')).toBeVisible()`); `app/tests/steps/timeline.steps.ts:71-87` (accepts `timeline-loading`, so a page stuck loading passes); `timeline.steps.ts:252-264` (`hasReset || hasFilter || hasDate`); `app/tests/steps/kiosk.steps.ts:50-55` (`the sidebar should not be visible` asserts only that the overlay is visible).
- **What is wrong:** Each satisfies the "has an `expect`" gate with an assertion that holds in the broken state too.
- **Why it matters:** Small on their own; they are the residue of the "any one of three" pattern that `[A64]` removed elsewhere (`events.steps.ts:836`).
- **Fix:** Assert each named element: `settings-language-select` exists as a test id (`settings.steps.ts:107`); the timeline steps have `timeline-clear-filters`, `timeline-monitor-filter`, `timeline-start-date`. For kiosk, assert a click on a nav item does not change the URL, as `kiosk.steps.ts:103-120` does. Pattern: `events.steps.ts:836-846`.
- **Verification:** Existing scenarios; prove each red by hand.
- **Effort:** S (5 steps).
- **Risk:** The collapsed filter panel hides two of the three timeline controls on mobile; open it with `ensureTimelineFiltersOpen` first.
- **Contracts:** C6.

### Path to 10/10

Worth it:

- P5-2 first (one file), so the allowlist shows the real list. Then P5-1 and P5-3, which remove 27 skip-on-UI steps.
- P5-6 and P5-5: three tests, one mutation target, five assertions, in the code that decides login and certificate trust.
- P5-4, P5-7, P5-8: each is a few lines.
- Work the sleep budget down. 32 `waitForTimeout` calls remain, 12 in `events.steps.ts`. Many sit right before an auto-retrying `expect` and can go with no replacement, for example `events.steps.ts:479` before `toHaveClass` at `:506`, and `:559` after the toast assertion at `:557`. Nine `isVisible({ timeout })` calls remain in `VISIBLE_TIMEOUT_BUDGET`; Playwright ignores that option.
- Add mutation targets for `collectTrustEntries` (`app/src/lib/security/ssl-trust.ts:60`) and one line of `secureStorage.ts`. The security folder has good tests and no proof that they go red.

Not worth it:

- A global coverage threshold. `vitest.config.ts:24-42` sets none (the comment at `:31` mentions "thresholds below" that are not there) and CI does not run coverage. Per-module mutation targets say more for less.
- Removing the 67 internal-mock files in one pass. The ratchet holds them; convert a file when it is touched.
- P5-9 and P5-10 ahead of the others. Both need a full e2e run to land safely and catch less than P5-1 to P5-3.
- Running the browser suite in CI against a mock ZoneMinder. See the non-findings; it is the maintainer's decision and the playbook records the current one.

## Pillar 6: Runtime performance (7.9/10)

Scoring: Three confirmed MED (P6-1, P6-2, P6-3) and three confirmed LOW. The effect of P6-4 is theoretical. Every cost here was read from the code path; nothing was profiled.

Repo: zmNinjaNg, branch main, commit 9c5340457. Read only - nothing was run, so every cost below comes from reading the code, not from a profile. "Confirmed" means I read the cited lines and the code path exists. "Theoretical" means the path exists but the user-visible effect depends on a condition I did not reproduce.

The stream lifecycle and the query identity work are careful. The points lost are on per-event React work in the timeline and on three memo boundaries that do not hold.

All paths are relative to `app/src/`.

### Strengths verified

- The timeline canvas does not reallocate its bitmap on repaint. `components/timeline/TimelineCanvas.tsx:268-275` (`lastCanvasDimsRef`) assigns `canvas.width` / `canvas.height` only when the pixel size changed.
- The replay mirror canvas has the same guard and a frame cap. `components/events/context/TileMirror.tsx:64` skips frames above `EVENT_CONTEXT.previewMirrorFps`, and `:75-78` resizes only on a new picture size.
- Stream teardown goes through one quit path on every exit. `hooks/useStreamLifecycle.ts:83-129` (`quitStreamForParams`) serves unmount (`:474-507`, with the `isConnected` guard against StrictMode and Fast Refresh), disable (`:342-352`), view-mode, scale and token changes (`:379-449`), and profile switch (`:465-471`, `registerActiveStream`). Reconnect and give-up quit the old key at `:530-564`.
- A detached MJPEG `<img>` drops its `src`, so the request does not stay open. `components/monitors/LiveMonitorPlayer.tsx:644-653` (`attachMjpegImg`).
- A snapshot tile skips its refresh tick while its own request is in flight. `hooks/useMonitorStream.ts:269-278` (`pendingSinceRef`, `snapshotInFlightCeilingMs`).
- Viewport gating uses one `IntersectionObserver` for the page and batches entries into one state write. `hooks/useViewportGating.ts:111-139`. Ref callbacks are cached per tile id at `:154-191`.
- Gesture listeners attach once. `components/timeline/useTimelineGestures.ts:29-30` keeps callbacks in `cbRef`, and the effect at `:32-275` has empty deps.
- No whole-store subscription exists in app code. A grep for `use*Store()` with no selector matches only the gate itself, `tests/agents-contracts.test.ts:545`.
- Fan-out queries return stable identities through `combine`. `hooks/useScopedEvents.ts:209-260` (`combineEvents`), and `hooks/useScopedEventTags.ts:165-202` returns entry arrays and builds the `Map` in `useMemo`.
- The montage slices to a page before the stream budget, so the page is the bound on mounted tiles. `pages/Montage.tsx:212-217` (`useMonitorPaging`) and `:242-248` (`allocateStreamBudget`).
- The per-tile notification selector returns a module-level empty array, so "no events" does not re-render the tile. `components/monitors/MontageMonitor.tsx:50` and `:197-203`.
- The event list resolves monitors through a map built once. `components/events/EventListView.tsx:181` (`buildMonitorMap`).
- The scrubber debounces its thumbnail lookup by 150 ms while the playhead moves. `components/timeline/TimelineScrubber.tsx:215-220`.

### Findings

#### P6-1 Timeline pan and zoom re-render the React tree and rewrite up to 2000 scrubber markers per pointer event

- **Severity:** MED, confirmed (code path). The dropped frames are not measured.
- **Site:** `components/timeline/useTimelineViewport.ts:62-71` (`pan`) and `:73-85` (`zoom`); `components/timeline/useTimelineGestures.ts:115`, `:164`, `:214`, `:219`; `components/timeline/TimelineCanvas.tsx:352-356` (`viewStartMs` / `viewEndMs` props); `components/timeline/TimelineScrubber.tsx:434-447` (density markers); `lib/zmninja-ng-constants.ts:301` (`TIMELINE.eventsLimit: 2000`).
- **What is wrong:** Each `mousemove`, `wheel` and `touchmove` calls `setRangeState` directly. Nothing coalesces the events to one update per frame. Each update re-renders `TimelineCanvasInner`, repaints the whole canvas, and re-renders `TimelineScrubber`, because its `viewStartMs` prop changed. The scrubber maps every event to one absolutely positioned `<div>` whose `left` and `width` depend on the view range, so React writes two style values per event per update. `animateToRange` (`useTimelineViewport.ts:111-126`) has the same cost on each of its animation frames.
- **Why it matters:** A single-server timeline loads up to 2000 events, and All mode loads that many per server (`hooks/useScopedTimelineEvents.ts:174`). A pan then costs thousands of style writes plus a full canvas paint per input event. High-rate mice and trackpads send more than one event per frame, so work is done for frames that are never shown.
- **Fix:** a) Coalesce pan and zoom in `useTimelineGestures`: add the deltas and flush once per `requestAnimationFrame`. The `row-collapse.ts:63-75` effect is the in-repo pattern for a frame loop with cleanup. b) Stop the marker rewrite: position the markers once against the data extent (`startMs` / `endMs`) inside one wrapper, and move the wrapper with one `transform` per update, or draw the density strip on the canvas that already paints these events (`timeline-renderer.ts:408` `drawEvents`).
- **Verification:** New test in `components/timeline/__tests__/useTimelineGestures.test.tsx`: several `mousemove` events inside one frame produce one `onPan` call with the summed delta. New test in `TimelineScrubber.test.tsx`: a changed view range does not change the `style` of each `scrubber-density-*` node. Both must fail on the current code first (P2).
- **Effort:** M (3 files).
- **Risk:** The 0.3% minimum marker width at `TimelineScrubber.tsx:437` changes meaning under a scaled wrapper. Brush mode and pinch share the gesture hook, so the coalescing must keep the click threshold logic at `useTimelineGestures.ts:110-114`.
- **Contracts:** P2, C6.

#### P6-2 `memo(MontageMonitor)` never holds, so every Montage render re-renders every tile and player

- **Severity:** MED, confirmed.
- **Site:** `components/montage/MontageGridSections.tsx:275` (`onPinToggle={() => onPinToggle(tileId)}`); `components/monitors/MontageMonitor.tsx:514` (`memo`); `components/monitors/MontageMonitor.tsx:148` (`accessToken: _accessToken`, unused); `pages/Montage.tsx:497-502` and `hooks/usePinchZoom.ts:43` (`setScale` per gesture event).
- **What is wrong:** The tile gets a new `onPinToggle` closure on every parent render, so the `memo` comparison fails every time. The comment at `MontageMonitor.tsx:511-513` says the memo exists to keep parent re-renders away from the tiles. The `accessToken` prop is passed from `MontageGridSections.tsx:268` and never read, so it is a second prop that can only cause re-renders.
- **Why it matters:** Montage re-renders on each pinch event (`usePinchZoom` sets state per event), on each new-event count poll, on TV focus moves and on gating changes. Each of those re-renders every `MontageMonitor` and its `LiveMonitorPlayer` (869 lines, not memoized). It also re-runs the settings merges in P6-6 for every tile. A page holds up to `monitorsPerPage` tiles, and the playbook cites a 76-tile montage.
- **Fix:** Pass the stable callback and the id: `onPinToggle={onPinToggle}` plus a `tileId` prop, and call `onPinToggle(tileId)` inside the tile. `togglePinMonitor` is already stable (`components/montage/hooks/useMontageGrid.ts:505-512`). `pages/Monitors.tsx:172-179` (`handleShowSettings`) is the in-repo example, with the same reasoning in its comment. Delete the `accessToken` prop.
- **Verification:** New test beside `components/monitors/__tests__/MontageMonitor.test.tsx` or for `MontageGridSections`: re-render the grid with unchanged tile data and assert that a mocked `LiveMonitorPlayer` did not render again. It must fail first (P2).
- **Effort:** S (2 files, plus the other `MontageMonitor` caller if it passes `onPinToggle`).
- **Risk:** Low. `isPinned`, `paused` and the event counts are primitives, so the memo holds once the closure is gone.
- **Contracts:** P2, C6, Stores (subscription changes need a real-store regression test).

#### P6-3 Event list rows re-render whenever the row wrappers are rebuilt

- **Severity:** MED, confirmed (code path). The cost per row is not measured.
- **Site:** `pages/Events.tsx:438-442` (`filtered.map((e) => ({ ...e.item, profileId, profileChip }))`) inside the memo at `:420-443`; `components/events/EventListView.tsx:223` (`event={event}`); `components/events/EventListView.tsx:119` and `:130` (fresh `thumbnailUrls` arrays into `memo(EventCard)`).
- **What is wrong:** `allEvents` builds a new wrapper object per row each time the memo runs. The memo depends on `eventTagMap`, so it runs when the events change and again when the tag query for the new id set settles. `EventListView` passes the wrapper as the `event` prop, so `memo(EventItem)` fails for every row. The comment at `hooks/useScopedEventTags.ts:165-168` names this exact risk. Each re-rendered `EventItem` then builds two thumbnail chains and hands new arrays to `EventCard`, which defeats that memo too.
- **Why it matters:** The list is not virtualized (by decision, see Non-findings), so a Load More with 300 rows on screen re-renders all 300 rows more than once. The grid view does not have the problem.
- **Fix:** Pass the inner object and the scalars: `event={event.Event}`, `profileId`, `profileChip`. `components/events/EventMontageView.tsx:340-342` already does this. The inner `Event` object keeps its identity through `combineEvents` (`hooks/useScopedEvents.ts:202-208`).
- **Verification:** New test for `EventListView`: re-render with new wrapper objects around the same `Event` objects and assert that a mocked `EventCard` did not render again. It must fail first (P2).
- **Effort:** S (1 file).
- **Risk:** Low. `EventItem` reads `event.Event`, `profileId` and `profileChip` only (`EventListView.tsx:75`).
- **Contracts:** P2, C6.

#### P6-4 The go2rtc first-frame timeout restarts on every render

- **Severity:** LOW, confirmed for the dependency, theoretical for the effect.
- **Site:** `components/monitors/LiveMonitorPlayer.tsx:371-412` (deps include `go2rtcStream` at `:412`); `:417-432` (same, at `:432`); `hooks/useGo2RTCStream.ts:389` (returns a new object literal each render).
- **What is wrong:** Both effects list the whole hook result, which is a new object on every render. While the stream is connected with no frames, each render clears and re-arms the `GO2RTC_VIDEO_TIMEOUT_S` (15 s) timer and the 250 ms poll. The file already documents this trap twice: `:445-449` moves the watchdog to `go2rtcStreamRef`, and `:608-615` explains it for `mjpegStream`.
- **Why it matters:** The fallback deadline becomes "15 s after the last render". My guess is that a snapshot-mode placeholder, which re-renders every `snapshotRefreshInterval` (3 s default, `stores/settings.ts:522`), keeps the timer from ever firing, so a go2rtc connection that never produces frames stays open and never falls back. P6-2 adds more renders in that window. I did not reproduce this.
- **Fix:** Read `go2rtcStreamRef.current` inside both effects and depend on `go2rtcStream.state` only, as the watchdog at `:451-531` does.
- **Verification:** New test in `components/monitors/__tests__/LiveMonitorPlayer.test.tsx` with fake timers: connected, no frames, re-render every 3 s, expect the MJPEG fallback at 15 s. It must fail first (P2).
- **Effort:** S (1 file).
- **Risk:** Low. The same file already uses the ref for the watchdog.
- **Contracts:** P2, P4.

#### P6-5 The timeline renderer redoes theme lookup and text measuring on every paint

- **Severity:** LOW, confirmed.
- **Site:** `components/timeline/timeline-renderer.ts:691` (`getThemeColors`, `getComputedStyle` at `:94`); `:565-579` (`truncateText`, one `measureText` per removed character); `:529` (`getDetectedObjects`, a regex and a `Set` per bar); `:216` (`getTickIntervals` rebuilds eight closures per paint); `components/timeline/TimelineCanvas.tsx:288-289` and `:326-334` (the pulse loop calls `paintFrame` every animation frame for `TIMELINE.pulseDurationMs`, 5 s).
- **What is wrong:** None of these values change between paints of the same data, but each paint recomputes them. A paint runs on every render: pan, zoom, hover change, playhead move, the now-tick, and every frame of a live pulse.
- **Why it matters:** Each labelled bar that does not fit costs a `measureText` call per character, per paint. This multiplies the cost in P6-1 and runs at 60 fps for 5 s after each live event.
- **Fix:** Read the theme colours once per effect run, outside `paintFrame`, and pass them in. Cache truncated labels in a `Map` keyed by text and rounded width. Compute the detected-objects label once where the events are mapped (`hooks/useTimelineData.ts:233`).
- **Verification:** New cases in `components/timeline/__tests__/timeline-renderer.test.ts`: two `renderTimeline` calls with the same input call `measureText` no more often on the second call. It must fail first (P2).
- **Effort:** S to M (2 or 3 files).
- **Risk:** A theme switch must drop the colour cache. A font-size or device-pixel-ratio change must drop the label cache.
- **Contracts:** P2, C6.

#### P6-6 Settings are merged inside per-tile store selectors

- **Severity:** LOW, confirmed.
- **Site:** `components/monitors/MontageMonitor.tsx:173-175`; `hooks/useMonitorFlag.ts:19-21` (one per tile through `useMonitorMuted`, `MontageMonitor.tsx:178`); `hooks/useViewPrefs.ts:95-99` (`usePageViewMode`, one per page).
- **What is wrong:** Each selector calls `state.getProfileSettings(id)`, which runs `mergeProfileSettings` (`stores/settings.ts:680`, a spread of every default plus the coercions) on every settings-store write and on every render of the subscriber. `MontageMonitor` reads two booleans from the result. `hooks/useCurrentProfile.ts:13-14` says not to do this.
- **Why it matters:** A montage tile runs two full merges per render and per settings write. With P6-2 open, that is two merges per tile per Montage render. The `useShallow` wrapper also makes the tile depend on nested objects in the merge keeping their identity, which the Settings contract has to guard.
- **Fix:** Use `useProfileById(id).settings` (`hooks/useCurrentProfile.ts:111-131`), which merges once per change of the raw bucket. `components/timeline/TimelineScrubber.tsx:102` is an in-repo caller.
- **Verification:** `components/monitors/__tests__/MontageMonitor.test.tsx` and `stores/__tests__/settings.test.ts` cover the behaviour. M1 asks for a gate: a line in `tests/agents-contracts.test.ts` that fails on `getProfileSettings(` inside a `use*Store(` selector. That edits a gate file, so the tamper gate needs the maintainer's approval.
- **Effort:** S (3 files).
- **Risk:** Low. `useProfileById` falls back with `profileId ?? currentProfileId`, and `''` is not nullish, so it does not fall back for an empty id. `MontageMonitor` passes `currentProfile?.id || ''` today; pass `undefined` instead of `''`, or guard for a real id, and test the no-profile case. The `useCurrentProfile.ts:13` re-render warning does not apply to `useMonitorFlag`, whose selector returns a boolean; the finding is the merge cost only.
- **Contracts:** Settings, Stores, M1, C7.

#### P6-7 The scroll cue walks the ancestor chain with `getComputedStyle` on every scroll event

- **Severity:** LOW, confirmed.
- **Site:** `components/ui/more-below-cue.tsx:40-49` (`update`, attached to `scroll` at `:44`); `lib/scroll-parent.ts:8-16` (`findScrollParent`).
- **What is wrong:** The scroll listener and the `ResizeObserver` share one `update` function. On each scroll event it finds the scroll parent again, one `getComputedStyle` per ancestor, when the only fact that changed is `scrollTop`.
- **Why it matters:** `AppLayout` mounts the cue on every page (Scroll cue contract), so this runs during every scroll in the app.
- **Fix:** Give the scroll listener its own handler that reads `scroller.scrollTop` only. Keep `update` for the `ResizeObserver`.
- **Verification:** New case in `components/ui/__tests__/more-below-cue.test.tsx`: a scroll event does not call `getComputedStyle`. It must fail first (P2).
- **Effort:** S (1 file).
- **Risk:** Low.
- **Contracts:** Scroll cue, P2.

### Path to 10/10

Worth it:

- P6-2 and P6-3 first. Each is a prop change of a few lines, and each restores a memo boundary the code already claims to have.
- P6-1 a) (frame coalescing) next. It halves or better the timeline work on fast input devices without a redesign.
- P6-1 b) and P6-5 together, since both remove per-paint work on the same surface.
- P6-4, because the file already has the fix pattern 40 lines below.
- P6-6 with its contract gate, so that the per-tile merge does not come back.
- P6-7, one handler.

Not worth it:

- A second overlay canvas for the hover outline and the playhead. A scrub repaints the whole canvas per mouse move today (`TimelineScrubber.tsx:213` to `TimelineCanvas.tsx:255`), but after P6-5 a paint is cheap, and two canvases must stay aligned through row collapse.
- A spatial index for `hitTest` (`components/timeline/timeline-hit-test.ts:28`). It is a linear scan of at most a few thousand events with no allocation per event, and an unchanged hover id causes no render.
- Memoizing `LiveMonitorPlayer`. Once P6-2 holds, its parent stops re-rendering, and the player's own hooks drive the rest.
- Reducing the hook count per tile (`useMonitorStream` calls `useProfileById`, `useViewPrefs`, `useCurrentProfile`, `useFreshAccessToken` and `useServerUrls`). Each is a narrow subscription, and they fire on settings or token changes only.
- Virtualizing the event list or the logs. See Non-findings.

Outside this pillar, noted only: `components/montage/hooks/useMontageGrid.ts:429-433`, `:455-465`, `:477-498` and `:525-536` write to the settings store from inside a `setLayout` updater. React may call an updater twice, so the write can happen twice. That is a correctness question for another pillar.

## Pillar 7: Native platform integration (7.6/10)

Scoring: Four confirmed MED (P7-1, P7-2, P7-3, P7-4) and two confirmed LOW (P7-6, P7-11). P7-5, P7-7, P7-8, P7-9 and P7-10 are theoretical. The 6.0 cap was not applied for P7-3: the pillar relies on the device pass, and the test that does not run is counted as a MED. Nothing was run on a device.

Repo `/Users/arjun/fiddle/zmNinjaNg`, branch `main`, commit `9c5340457`. Read only. Paths are relative to `app/`.

The trust, logging and launch paths are well guarded and gated. The points lost are for one Android TLS state bug, an iOS per-request session, a native unit test that no gate runs, and a missing navigation guard in Electron.

I read every tracked source file under `ios/App` (Swift, plist, entitlements, SPM manifest), `android/app/src/main`, the Gradle files, and `electron/`. I did not run a build, a device, or a simulator. "Confirmed" below means I read the cited lines and traced the path. It does not mean I reproduced it on a device.

### Strengths verified

- TLS pinning accepts a certificate that is system-valid or matches the pin for that host, on both platforms, so a pinned self-signed server does not break CA-signed hosts. `ios/App/App/SSLTrustPlugin.swift:361-366` (`SSLTrustURLProtocol.urlSession(_:didReceive:)`), `android/.../SSLTrustPlugin.java:272-308` (`checkServerTrustedForHost`).
- Host keys are normalized the same way on both sides (lowercase, IPv6 brackets stripped). `SSLTrustPlugin.swift:210-216` (`normalizeHost`), `SSLTrustPlugin.java:417-424`.
- The iOS cert fetch settles its plugin call exactly once across two queues, and covers the no-TLS-challenge case. `SSLTrustPlugin.swift:143-149` (`CertFetchDelegate.finish`), `:89-92`.
- The per-request `URLSession` in the iOS protocol is invalidated once under a lock, so it does not leak its delegate. `SSLTrustPlugin.swift:331-337` (`invalidateSession`).
- The hand-written DER reader bounds-checks every read before it indexes, so a malformed certificate returns nil. `ios/App/App/X509CertInfo.swift:61-81` (`DERReader.next`).
- UIKit reads hop to the main thread. `ios/App/App/SafeAreaPlugin.swift:55-63` (`getInsets`), `LlamaPlugin.swift:244-245` (idle timer). Android window and WebView writes use `runOnUiThread`: `WindowThemePlugin.java:49-52`, `SSLTrustPlugin.java:358`, `TvDetectorPlugin.java:30`.
- The UIScene life cycle is adopted and forwards cold-launch URLs and user activities to Capacitor. `ios/App/App/AppDelegate.swift:40-76` (`SceneDelegate`), `Info.plist` `UIApplicationSceneManifest`.
- The llama engine is embedded and loaded by hand behind `#available(iOS 16.4, *)`, never linked. `LlamaPlugin.swift:43-55` (`engine`), `LlamaBridgeInterface/LlamaEngineBridging.swift:18`.
- A memory warning frees the KV context, and defers the free while a chat runs. `LlamaEngine.swift:132-140` (`freeContextUnderPressure`), `:189-194`.
- The model download rejects a non-2xx response before it touches the previous model file, and excludes the file from backup. `LlamaPlugin.swift:183-196`.
- The Android permission surface is small: `INTERNET`, `POST_NOTIFICATIONS`, `WAKE_LOCK`, `VIBRATE`, `USE_BIOMETRIC`. No storage, media or location permission. `android/app/src/main/AndroidManifest.xml:81-97`. `ACCESS_LOCAL_NETWORK` is gated on targetSdk in `src/tests/agents-contracts.test.ts:859-877`.
- Native logs do not carry stream URLs. `PipActivity.java:56`, `:103` (`stripQuery`), gated by the `log-safe` scan at `src/tests/agents-contracts.test.ts:793`.
- The iOS cookie jar is refused at launch, and a gate holds it. `AppDelegate.swift:18`, `src/tests/agents-contracts.test.ts:853-854`.
- Electron has context isolation on, node integration off, a single-instance lock, validated IPC input for the host list, a rate-limited crash reload, and tests for each. `electron/main.cjs:197-203`, `:297-298`, `:24-31`, `:240-247`; `electron/__tests__/main.test.ts:375`, `:466`, `:519`.
- The Electron HTTP bridge returns transport failures as data and aborts the socket on timeout. `electron/main.cjs:68-123`.
- Version currency is good at the top level: Capacitor 8.6.2 on both platforms (`ios/App/CapApp-SPM/Package.swift:14`, `package.json:65-70`), compile and target SDK 36 (`android/variables.gradle:3-4`), AGP 8.13.0, Gradle 8.14.3, iOS deployment target 16.0.
- The R8 choice that crashed 2.2.1 is documented at the line that makes it. `android/app/build.gradle:50-61`.

### Findings

#### P7-1 Android: `disable()` restores the previous session's permissive trust manager after the Activity is recreated

- **Severity:** MED, confirmed by code trace. device-pass-required.
- **Site:** `android/app/src/main/java/com/zoneminder/zmNinjaNG/SSLTrustPlugin.java:57-61` (`load`), `:53-54` (instance fields `originalSslSocketFactory`, `originalHostnameVerifier`), `:343-350` (`restoreOriginalCerts`), `:250-251` (process-wide `HttpsURLConnection.setDefault*`). Trigger: `node_modules/@capacitor/app/android/.../AppPlugin.java:70-74` (`exitApp` calls `getActivity().finish()`), reached from `src/hooks/useAndroidBackButton.ts:61-64`. Caller of disable: `src/lib/security/ssl-trust.ts:120`.
- **What is wrong:** `load()` saves the "original" factory and verifier per plugin instance, but the defaults it reads are process-wide statics. The user exits with back (the Activity finishes, the process stays cached) and reopens the app. A new plugin instance loads and captures the first instance's custom trust manager as its "original". When trust is later turned off, `restoreOriginalCerts` installs that old manager. It still accepts any certificate for a host with no pin (`:287-292`), and its verifier reads the old instance's `enabled`, which is still true.
- **Why it matters:** `ssl-trust.ts:120` calls `disable()` whenever trust is off, including at every startup, so a relaunch with trust already off installs the old permissive manager without the user touching the toggle. After that, native HTTP still accepts invalid certificates for unpinned hosts until the process dies. The old plugin instance, its bridge and its Activity also stay reachable from the static default factory.
- **Fix:** Capture the originals once per process in static fields (set only when null). `WindowThemePlugin.java:25` (`lastColor`) is the in-repo example, and its comment gives the same reason: the value must survive the Activity being recreated.
- **Verification:** New JVM test in `android/app/src/test/.../SSLTrustPluginTest.java`: create instance A, `load`, install, then instance B, `load`, restore, and assert `HttpsURLConnection.getDefaultSSLSocketFactory()` is the factory from before the test. This needs `installFingerprintTrustManager` and `restoreOriginalCerts` made package-private, as `hostnameAccepted` already is (`:316`). Prove it red first. It only counts once P7-3 lands. Device pass: enable trust, exit with double back, reopen, disable trust, request a self-signed host.
- **Effort:** S (one file, one test).
- **Risk:** Low. The static must not capture a custom factory, so guard on first load only.
- **Contracts:** I3, P2, Native, Auth tokens (none broken), native.md "least-breaking hardening".

#### P7-2 iOS: every native HTTPS request builds its own `URLSession` while self-signed trust is on

- **Severity:** MED, confirmed mechanism, impact not measured. device-pass-required.
- **Site:** `ios/App/App/SSLTrustPlugin.swift:299-303` (`SSLTrustURLProtocol.startLoading`), `:331-337` (`invalidateSession`), `:270-278` (`canInit` takes every https request once `sslTrustEnabled` is set).
- **What is wrong:** `startLoading` creates `URLSession(configuration: .default, delegate: self, ...)` for one task and invalidates it when the task ends. A connection pool belongs to a session, so no request can reuse a connection. Each CapacitorHttp call to an https server pays a new TCP and TLS handshake.
- **Why it matters:** The montage makes one event-count request per tile (the native playbook records 74 of them, #507), plus the polling the Polling contract drives. With trust on, each one is a fresh handshake against the user's ZoneMinder server. Android has no such cost: it swaps the default socket factory once (`SSLTrustPlugin.java:250`).
- **Fix:** One long-lived session owned by a small delegate object that maps `taskIdentifier` to the protocol instance, and forwards challenge, response, data, redirect and completion. `LlamaPlugin.swift:63-65` is the in-repo example of a lazily built session that lives as long as its delegate. Keep the body-buffering at `:294-297` and the redirect re-mark at `:400-418`.
- **Verification:** There is no XCTest target in `ios/App/App.xcodeproj` (0 matches for `XCTest`), so no unit gate exists for Swift. Device pass with a self-signed server: count TLS handshakes for 20 sequential API calls before and after (Instruments Network, or the server's access log with keep-alive visible). Re-run the self-signed onboarding, a 307 POST redirect, and a pinned-mismatch rejection.
- **Effort:** M (one file, about 80 lines moved).
- **Risk:** Medium. This is the trust path. A wrong task map drops a response or answers a challenge for the wrong host.
- **Contracts:** HTTP, Native, I3.

#### P7-3 The only native unit test runs in no gate

- **Severity:** MED, confirmed.
- **Site:** `android/app/src/test/java/com/zoneminder/zmNinjaNG/SSLTrustPluginTest.java:8`; `.github/workflows/build-android.yml:66,75` and `.github/workflows/build-all.yml:57,61` call only `assembleRelease`, `bundleRelease`, `assembleDebug`, `bundleDebug`. A repo-wide search for `testDebugUnitTest`, `gradlew test` and `:app:test` in yml, json, sh, mjs and js files returns nothing.
- **What is wrong:** `SSLTrustPluginTest` holds six assertions on `hostnameAccepted`, the TLS hostname decision. No workflow, npm script or hook runs a Gradle test task, so a regression there stays green. Two Capacitor template tests also remain under `android/app/src/test/java/com/getcapacitor/myapp/ExampleUnitTest.java:16` and `androidTest/.../ExampleInstrumentedTest.java:24` (it asserts the package is `com.getcapacitor.app`, which is false for this app).
- **Why it matters:** M1 and M2: a test that never runs is not a gate. P7-1's test would land in the same unrun file.
- **Fix:** Add `./gradlew testDebugUnitTest` before `assembleDebug` in `build-all.yml`. Delete the two template tests.
- **Verification:** Flip one return in `hostnameAccepted` locally and confirm the task fails (M2). Then confirm the CI step shows 6 tests run.
- **Effort:** S.
- **Risk:** Low. The step adds build time to one workflow. The workflow file is a gate file, so the tamper check will ask for the maintainer's label.
- **Contracts:** M1, M2, P2, C6.

#### P7-4 Electron: no in-window navigation guard, and `window.open` allows every non-http scheme

- **Note:** the pillar 12 agent reported the same gap as parts a) and b) of P12-4. This finding carries the fix.
- **Severity:** MED, absence confirmed, no trigger found. No device pass (desktop manual check).
- **Site:** `electron/main.cjs:266-272` (`setWindowOpenHandler` returns `{ action: 'allow' }` for anything that is not http or https), `:197-203` (`webSecurity: false`, preload attached); no `will-navigate` handler anywhere in `electron/` (search returns nothing); `electron/preload.cjs:8-25` exposes `electronHttp.request` and `electronSecure.decrypt`.
- **What is wrong:** The handler covers new windows only. A same-window navigation to another origin is not blocked, and the page that loads keeps the preload bridge: arbitrary requests through the main process, and decryption of the stored password blob. `capacitor.config.ts:22-26` states the mobile webview is pinned to the app origin for this exact reason. The desktop shell has no equivalent.
- **Why it matters:** One anchor or redirect that leaves the app in-window hands a remote page the user's ZoneMinder credentials. I found no such anchor today (every `<a ` in `src` carries `target=`), so this is defense in depth.
- **Fix:** Add `win.webContents.on('will-navigate', ...)` that calls `preventDefault()` unless the URL is the app's own (`DEV_SERVER_URL` origin or the `dist/index.html` file URL), and send http(s) URLs to `shell.openExternal`. Make `setWindowOpenHandler` deny by default.
- **Verification:** New tests in `electron/__tests__/main.test.ts`, written like `[A53]` at `:375`, which drives a `webContents` event on the mocked window: an external `will-navigate` is prevented, an app-origin one is not, and a `file:` or `data:` `window.open` is denied. Prove them red first.
- **Effort:** S (one file plus tests).
- **Risk:** Low. Vite full reloads in dev are same-origin navigations and must stay allowed.
- **Contracts:** I3, P2.

#### P7-5 Android TV: the `__ZMNINJA_IS_TV__` global is injected into the document the WebView is about to replace

- **Severity:** LOW, theoretical (ordering read from source, not observed). device-pass-required.
- **Site:** `android/.../MainActivity.java:24-31` (`evaluateJavascript` right after `super.onCreate`); `node_modules/@capacitor/android/capacitor/src/main/java/com/getcapacitor/Bridge.java:233`, `:324` (the bridge calls `webView.loadUrl(appUrl)` inside `super.onCreate`); reader `src/lib/platform.ts:80-85` (`isTVDevice`); users `src/pages/EventDetail.tsx:108`, `src/components/KeyboardShortcuts.tsx:133`.
- **What is wrong:** `evaluateJavascript` runs in the current document. The app URL load has started but not committed, so the script sets the global on the initial empty document, and the app's document gets a new global object. The comment calls the flag "definitive", but `isTVDevice` then falls back to a user-agent regex.
- **Why it matters:** If the regex misses a device, the first render of `EventDetail` does not pick the ZMS fallback that TVs need. The async `TvDetector.isTV()` path (`src/lib/tv/tv-spatial-nav.ts:27-39`) still works, which may be why nobody noticed.
- **Fix:** Use `WebViewCompat.addDocumentStartJavaScript`, guarded by `WebViewFeature.DOCUMENT_START_SCRIPT`, the way Capacitor injects its own bridge at `Bridge.java:269`. `androidx.webkit` is already a dependency. If the device pass shows the global does arrive, drop this finding and leave the code.
- **Verification:** Device pass on a TV or Fire Stick: log `window.__ZMNINJA_IS_TV__` from the first line of `main.tsx`. No unit gate can see WebView document timing.
- **Effort:** S.
- **Risk:** Low.
- **Contracts:** Native; native.md "real-device verification before merge".

#### P7-6 Android build config still carries Capacitor 7 values

- **Severity:** LOW, confirmed. device-pass-required for the bump.
- **Site:** `android/variables.gradle:5-11` against `node_modules/@capacitor/android/capacitor/build.gradle:2-10`: activity 1.9.2 vs 1.11.0, appcompat 1.7.0 vs 1.7.1, coordinatorlayout 1.2.0 vs 1.3.0, core 1.15.0 vs 1.17.0, fragment 1.8.4 vs 1.8.9, webkit 1.12.1 vs 1.14.0. `android/build.gradle:27-37` forces Java 17 on every subproject under a comment that names Capacitor 7, while the generated `android/app/capacitor.build.gradle` sets Java 21. `android/app/build.gradle:89-92` hard-codes media3 1.5.1 four times.
- **What is wrong:** The Capacitor 8 upgrade left `variables.gradle` untouched, so the project asks for older AndroidX than the Capacitor version it ships was built against.
- **Why it matters:** Capacitor 8's `SystemBars` and edge-to-edge code is the area the domain playbook records five fixes on. It should run against the AndroidX it was tested with.
- **Fix:** Copy the Capacitor 8 defaults into `variables.gradle`. Move the media3 version into one `ext` value there. Fix the comment at `android/build.gradle:28`.
- **Verification:** M2 first: run `./gradlew :app:dependencies --configuration releaseRuntimeClasspath` and check what resolves today. Gradle takes the highest version requested, so a transitive dependency may already lift some of these. After the bump: `assembleRelease`, then a device pass on rotation, status bar and safe-area insets, and PiP playback.
- **Effort:** S.
- **Risk:** Medium. Inset behavior can shift with `androidx.core` 1.17.
- **Contracts:** C1, C4, Native, native.md (plugins match the core major).

#### P7-7 iOS llama: `unload` and `deleteModel` check `isBusy` and free in two separate lock sections

- **Severity:** LOW, theoretical (narrow race). device-pass-required.
- **Site:** `ios/App/App/LlamaPlugin.swift:131-134` (`deleteModel`), `:274-277` (`unload`); `ios/App/LlamaBridge/LlamaEngine.swift:103-112` (`unload`, `unloadIfLoaded` free with no busy check), `:304-327` (`ensureModel` reads and writes `model` without the lock).
- **What is wrong:** The plugin reads `engine.isBusy`, then calls `unload()`. A chat that starts between the two calls sets `busy`, loads or reuses the model, and `unload` then frees it under the lock while the chat decodes with it. The comment at `LlamaPlugin.swift:129` names this exact use-after-free as the thing the check prevents.
- **Why it matters:** A crash in native code during generation, with no JS error.
- **Fix:** Check `busy` inside the lock in `unload` and `unloadIfLoaded` and return whether it freed. `freeContextUnderPressure` at `LlamaEngine.swift:132-140` already checks under the lock. The bridge protocol at `LlamaEngineBridging.swift:21-22` gains a `Bool` return.
- **Verification:** No Swift test target exists. Review plus a device smoke: start a chat and call delete from Settings at once.
- **Effort:** S (three files).
- **Risk:** Low.
- **Contracts:** I2, Native.

#### P7-8 Plugin state shared across threads without a lock

- **Severity:** LOW, theoretical.
- **Site:** `ios/App/App/SSLTrustPlugin.swift:19`, `:22` (static `sslTrustEnabled` and `trustedFingerprints` are written from plugin calls and read on URLSession delegate queues and the main thread at `:231`, `:272`, `:445`). `ios/App/App/LlamaPlugin.swift:66-68` (download vars written in `downloadModel` and cleared on the URLSession delegate queue at `:212-216`). `ios/App/App/AppleIntelligencePlugin.swift:40-41`, `:136-139`, `:201` (the slot is assigned after the `Task` starts, and the task's `defer` clears it on another thread; a task that ends first leaves the slot set, and every later chat is rejected `CHAT_BUSY`). `android/.../GeminiNanoPlugin.java:209-212`, `:250-252`, `:267` (check-then-set, and a finished call clears the slot with `set(null)` even when `cancelChat` at `:290-291` let a newer chat take it).
- **What is wrong:** A Swift dictionary swapped during a read on another thread is a data race. The Android twin of the SSL map is `volatile` (`SSLTrustPlugin.java:52`), and the Gemini slots are `AtomicReference` but are not used atomically.
- **Why it matters:** Rare crash in the trust path, or an assistant that reports busy until restart.
- **Fix:** Guard the iOS state with an `NSLock`, as `CertFetchDelegate.finish` does (`SSLTrustPlugin.swift:143-149`). Assign the AppleIntelligence slot before the task can finish (create the task inside the same lock). In `GeminiNanoPlugin`, claim with `compareAndSet(null, future)` and release with `compareAndSet(future, null)`.
- **Verification:** Thread Sanitizer run from Xcode on a self-signed montage. For Gemini, a JVM test of the slot logic is possible only if it is pulled into a static helper like `hostnameAccepted`.
- **Effort:** M (four files).
- **Risk:** Low to medium. A lock taken inside `canInit` runs on every request.
- **Contracts:** Native, I3.

#### P7-9 Android PiP: the result of `enterPictureInPictureMode` is ignored

- **Severity:** LOW, theoretical. device-pass-required.
- **Site:** `android/.../PipActivity.java:125-137` (`enterPipMode`), `:45` (`setUseController(false)`); `android/.../PipPlugin.java:20-24` (`isPipSupported` reports only the SDK level).
- **What is wrong:** The call returns false when PiP is switched off for the app or the device lacks the feature. `pipEntered` is already true, so nothing retries, and the Activity stays fullscreen with no controls. `isPipSupported` never asks `PackageManager.FEATURE_PICTURE_IN_PICTURE`, so the button shows on such devices.
- **Why it matters:** The user sees a fullscreen video with no controls, and Back is the only exit. The app also ships to TVs through the `LEANBACK_LAUNCHER` category (`AndroidManifest.xml:33`), where the feature is often absent.
- **Fix:** In `isPipSupported`, also require `hasSystemFeature(FEATURE_PICTURE_IN_PICTURE)`. In `enterPipMode`, call `finishWithPosition()` when the call returns false.
- **Verification:** Device pass: Settings, Apps, zmNinjaNg, Picture-in-picture off, then tap the PiP button. Run it once on the Fire Stick.
- **Effort:** S (two files).
- **Risk:** Low.
- **Contracts:** Native, P7.

#### P7-10 iOS notification extension can call its content handler twice

- **Severity:** LOW, theoretical.
- **Site:** `ios/App/ImageNotification/NotificationService.swift:74-79` (`serviceExtensionTimeWillExpire`), `:63-71` (download completion), `:81-82` (the task is not kept).
- **What is wrong:** On expiry the extension delivers the content but leaves the download running. Its completion then mutates `bestAttemptContent` from the URLSession queue and calls `contentHandler` again.
- **Why it matters:** Apple documents one call. iOS normally ends the extension after the first one, so no harm is known.
- **Fix:** Keep the task, cancel it on expiry, and settle once behind a lock, as `CertFetchDelegate.finish` does (`ios/App/App/SSLTrustPlugin.swift:143-149`). Do not touch the log lines (see section 4).
- **Verification:** Device pass with an image URL that stalls past 30 seconds. The notification arrives once, without an image.
- **Effort:** S.
- **Risk:** Low.
- **Contracts:** Native, Notifications.

#### P7-11 Stale comments, unreachable branches, and one swallowed failure

- **Severity:** LOW, confirmed.
- **Site:** Comments that describe Android llama code removed in `679bb84b7` (which deleted `android/app/src/main/cpp/llama_jni.cpp`): `ios/App/App/LlamaPlugin.swift:74`, `:242`; `ios/App/LlamaBridge/LlamaEngine.swift:131`, `:238-239`. `#available(iOS 15.0, *)` else-branches that cannot run with a 16.0 deployment target: `ios/App/App/SSLTrustPlugin.swift:172-178`, `:350-356`, `:450-456`; `ios/App/App/SafeAreaPlugin.swift:88-100`. Two functions with the same body: `SSLTrustPlugin.swift:230-248` (`isCertTrustedForHTTP`, `isCertTrustedForWebView`). "Capacitor 7" in `SafeAreaPlugin.swift:9`. A wrong path in `electron/main.cjs:61` (`src/lib/ssl-trust.ts`; the file is `src/lib/security/ssl-trust.ts`). `android/.../SSLTrustPlugin.java:260-262`: the catch says "Log but don't crash" and logs nothing, so `enable` resolves when the trust manager was never installed.
- **What is wrong:** The comments send a reader to code that is gone. The dead branches call `SecTrustGetCertificateAtIndex`, which is deprecated. The swallowed exception turns a failed install into a success.
- **Why it matters:** The next person to touch the llama or trust code reads a parity claim that is no longer true.
- **Fix:** Delete the dead branches and the duplicate function, correct the comments, and log the install failure with `Logger.warn` as `GeminiNanoPlugin.logWarn` does (`GeminiNanoPlugin.java:413-417`). Log the exception class only, never a URL.
- **Verification:** `xcodebuild` and `./gradlew assembleDebug` still pass. The `log-safe` gate at `src/tests/agents-contracts.test.ts:793` covers the new log line.
- **Effort:** S (five files).
- **Risk:** Low.
- **Contracts:** C2, P10, Logging.

### Path to 10/10

Worth it:

- P7-3 first. It costs one CI line and makes every later Android test real.
- P7-1 next, with its test. It is the only finding where the app does the opposite of what the user asked on a security setting.
- P7-4. A few lines and three tests close the one gap between the desktop shell and the stated mobile policy.
- P7-2, after a measurement on a device shows the handshake cost. If 20 calls show no meaningful difference, close it as accepted and add a `ponytail:` comment at `SSLTrustPlugin.swift:299`.
- P7-6 and P7-11 together in one `chore:` PR, with the device pass P7-6 needs.
- P7-7 and P7-9. Each is a few lines on a path that can crash or strand the user.

Not worth it:

- An XCTest target for the Swift plugins. Most of this code needs a live bridge, a certificate, or a model, and the device pass covers it. Pull pure logic into static helpers only where a finding needs a test, as `hostnameAccepted` did on Android.
- A full lock audit for P7-8 beyond the three slots named. Fix the AppleIntelligence and Gemini slot handling (a few lines each) and leave the rest until Thread Sanitizer reports something.
- P7-10 unless someone already has the extension open.
- P7-5 before a device confirms the global is lost.
- A background `URLSession` for the iOS model download (`LlamaPlugin.swift:63-65` uses a foreground session and restarts from zero on failure at `:204-210`). It needs app-delegate plumbing for one download per install. I did not measure a failure, so this is not a finding.
- Android `allowBackup="true"` (`AndroidManifest.xml:12`) with no extraction rules. A restore brings back profiles, and the Keystore-bound secrets fail to decrypt and fall into the drop-and-re-auth path the Auth tokens contract already requires (`src/lib/security/secureStorage.ts:134-144`).
- Removing the redundant `WAKE_LOCK`, `VIBRATE` and `USE_BIOMETRIC` lines from the app manifest. The plugins declare them anyway through manifest merge.
- An Electron permission request handler. The renderer loads only local app content once P7-4 lands.

## Pillar 8: Accessibility and UX robustness (8.1/10)

Scoring: Three confirmed MED and two confirmed LOW. Sizes and contrast ratios are computed from classes and tokens, not measured in a browser.

Commit 9c5340457, branch main. Read only. Method: I ran `eslint -c eslint.a11y.config.js .` (exit 0, no output), computed WCAG ratios for every theme block in `app/src/index.css` with a throwaway script, and scanned every `<Button>`, `<button>` and `<HintButton>` opening tag for its name and its pinned size. Each finding below was then read at the cited site. Pixel sizes are arithmetic from the classes at a 16px root. I did not measure anything in a browser or on a device.

One fact shapes the size findings. `App.tsx:139-145` adds `compact-mode` to `#root` for every user ("Always apply compact mode"), so the compact block in `index.css` is the normal rendering inside the app shell: `.h-11` is 32px, `.h-8` is 28px, `.h-7` is 24px, `.text-xs` is 11px. Radix portals (dialogs, menus, sheets) mount outside `#root` and keep the uncompacted sizes.

### Strengths verified

- `lint:a11y` is clean and blocking. `app/eslint.a11y.config.js` enables the `jsx-a11y` recommended set at error and nothing else. Only two disables exist in source: `components/ui/label.tsx:19` and `components/montage/GridLayoutControls.tsx:418`.
- Reduced motion is handled once for the whole app: `index.css:143-151` caps every animation and transition. The one animation that carries meaning has its own static fallback: `.montage-alarm-pulse` holds a red tint at `index.css:264-268`. No app code passes `behavior: 'smooth'` (grep over non-test `src` returns nothing; two test files use it), and `lib/view-transition.ts` skips the transition for a reduced-motion user.
- Text contrast passes AA in all five themes and is gated. `app/src/tests/theme-contrast.test.ts` checks `PAIRS` and `TINTED_PAIRS` at 4.5:1. My own computation agrees: the lowest text pair is `--muted-foreground` on `--muted` in slate at 4.56:1. The same file stops `text-muted-foreground/NN` fades (`[A34]`).
- Offline state is announced. `OfflineBanner` (`components/layout/OfflineBanner.tsx:22-30`) renders `role="status"` with an icon and text, mounted once at `AppLayout.tsx:341`. `useNetworkStatus` (`hooks/useNetworkStatus.ts:38`) reads `navigator.onLine` on web and `@capacitor/network` on native through a dynamic import.
- Query errors are a live region: `ErrorBanner` has `role="alert"` at `components/ui/query-state.tsx:26`.
- Every button I scanned has a name. The scan covered `Button`, `button`, `HintButton`, `a`, `Link` and the Radix triggers, and found no icon-only control without `aria-label` or `title`. `Button` and `HintButton` also turn `title` into a long-press hint on touch (`useLongPressHint`, `components/ui/button.tsx:57`).
- Pressed state and form control names are gated by source scan: `app/src/tests/control-consistency.test.ts` (`pressable controls`, and `[A35]` for `SelectTrigger`, `Switch`, `Input`).
- Shared menus cannot grow past the screen: `DropdownMenuContent` has `max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-y-auto` (`components/ui/dropdown-menu.tsx:73`), and the dialog body scrolls (`components/ui/dialog.tsx:56,65`).
- Focus is visible on the shared controls: `buttonVariants` (`components/ui/button.tsx:16`), `Switch`, `Input` and `Checkbox` all carry `focus-visible:ring-2`. TV mode adds a 4px ring on every focusable element (`index.css:429-433`) and a 20px root font (`index.css:425-427`).
- The page language follows the setting: `i18n.ts:12` writes `document.documentElement.lang`.
- TV input has two paths: `useTvKeyHandler` (`hooks/useTvKeyHandler.ts:22`) leaves keys pressed inside a control to that control (`OWN_KEYS_SELECTOR`), and `MainActivity.java:26-33` wraps the WebView in `TvCursorLayout` on a TV device.

### Findings

#### P8-1 Monitor run state is shown by dot colour alone

- **Severity:** MED, confirmed.
- **Site:** `MonitorCard.tsx:158-160` (grid tile dot), `MonitorCard.tsx:285-288` (list row dot, `data-testid="monitor-status"`), `MontageMonitor.tsx:288-294` (`Badge` used as a dot); colours from `monitorDotColor` in `app/src/lib/monitor/monitor-status.ts:61-68`.
- **What is wrong:** The three dots are empty elements with a background class and no `title`, `aria-label` or text. `getMonitorRunState` returns four states (`live`, `warning`, `offline`, `disabled`), and green against amber is the only difference between `live` and `warning`.
- **Why it matters:** `warning` means capture works but analysis has stopped, so the monitor records nothing on motion. A user with red-green colour blindness and a screen reader user cannot tell that state from `live` on the Monitors page or the montage.
- **Fix:** Give each dot `role="img"` with `aria-label` and `title` from a per-state locale key, as `montage.alarm_status` already names the alarm state ("Alarm on {{monitor}}"). Put the label lookup next to `monitorDotColor` so the three sites share it. Eight locales change together. A shape difference for `warning` is a visual change and needs the maintainer's approval (P7).
- **Verification:** New cases in `MonitorCard.test.tsx` and the `MontageMonitor` test that find the dot by its accessible name for a `warning` monitor. Red first.
- **Effort:** S (one helper, three sites, eight locale files).
- **Risk:** Low. No layout change for the label-only fix.
- **Contracts:** I3, C3, Localization, Controls.

#### P8-2 Switch tracks and input borders sit at 1.2:1 to 1.4:1 against the page

- **Severity:** MED, confirmed by computation (not measured in a browser).
- **Site:** `--input` and `--border` in each theme block, `app/src/index.css:300-301`, `:329-330`, `:352-353`, `:375-376`, `:398-399`; consumers `components/ui/switch.tsx:21` (`data-[state=unchecked]:bg-input`, thumb `bg-background` at `:29`) and `components/ui/input.tsx:22` (`border border-input bg-background`).
- **What is wrong:** `--input` against `--background` is 1.23:1 in light, 1.37 in dark, 1.39 in slate, 1.35 in amber and 1.36 in cream. WCAG 2.1 SC 1.4.11 asks 3:1 for the boundary of a control. An off switch is a background-coloured thumb on that track, and a text field is a background-coloured box with that border.
- **Why it matters:** The Settings page is mostly switches. A low-vision user sees the on switches and has trouble finding the off ones or the edge of a text field. `theme-contrast.test.ts` checks text pairs only, so nothing holds this.
- **Fix:** Add a control-boundary token (for example `--control-border`) at 3:1 or more per theme, and use it for the unchecked switch track and the `Input` and `SelectTrigger` border. Leave `--border` alone, since dividers have no contrast requirement. `--destructive-text` (`index.css:299`) is the in-repo example of a token split off for a contrast reason. This changes how every form looks, so it needs the maintainer's approval first (P7).
- **Verification:** A `NON_TEXT_PAIRS` list in `theme-contrast.test.ts` at 3:1, run for all five themes. It is red today with the pair `--input` on `--background`.
- **Effort:** M (five theme blocks, three shared components, user-guide screenshots that show forms).
- **Risk:** Medium. Visible on every form; screenshots must be retaken; browser check required in all themes.
- **Contracts:** I3, P7, C7.

#### P8-3 Four controls in the monitor card render at 16px

- **Severity:** MED, confirmed by reading (sizes computed).
- **Site:** `MonitorCard.tsx:175-177` (mute, `h-4 w-4`), `MonitorCard.tsx:186` (`MonitorInfoPopover`, `h-4 w-4`), `MonitorCard.tsx:304-306` (mute, `h-5 w-5`), `MonitorCard.tsx:290` (`MonitorInfoPopover`, `h-5 w-5`); trigger at `MonitorInfoPopover.tsx:109-111`.
- **What is wrong:** These `HintButton`s render at 16px square with no hit-area extension: `h-4 w-4` is 16px, and `index.css:579` (`.compact-mode .h-5.w-5 { height: 1rem; width: 1rem; }`) shrinks the two `h-5 w-5` buttons to 16px too, because compact mode is always on. The repo's own floor is 24px: commit 7034167ec raised the thumbnail-chain arrows because they were "under the 24px minimum". The compact block leaves `h-4` alone and rewrites `h-5 w-5` down to `h-4` size.
- **Why it matters:** The buttons sit inside a card whose click opens the monitor (each handler calls `e.stopPropagation()`), so a near miss on a phone navigates away instead of muting or opening the info popover.
- **Fix:** Keep the icon size and extend the hit area with the `::before` pattern in `components/montage/FullscreenControls.tsx:62` (`relative ... before:absolute before:-inset-2 before:content-['']`), which the dialog close button also uses since 7034167ec.
- **Verification:** A source-scan case in `control-consistency.test.ts`: a `Button`, `button` or `HintButton` whose class pins `h-5` or less must carry a `before:-inset-` class. Red today on the four sites. Size the inset for 16px, not 20px, because of the `index.css:579` rewrite. Then a touch check on a phone, since a unit test cannot see layout.
- **Effort:** S (two files, four class lists).
- **Risk:** Low. The extended boxes of the mute and info buttons sit 4px apart and can overlap; check that each tap lands on the right one.
- **Contracts:** I3, M1.

#### P8-4 The icon-only button rule names a gate that does not check it

- **Severity:** LOW, confirmed.
- **Site:** `AGENTS.project.md` Controls contract ("icon-only buttons need `title`/`aria-label`", gate `app/src/tests/control-consistency.test.ts`); the test file's three `describe` blocks cover pressed state, `[A35]` form controls and the tag scanner only; `app/eslint.a11y.config.js` uses the `jsx-a11y` recommended set, which does not include `control-has-associated-label`.
- **What is wrong:** Nothing fails when a new icon-only button ships with no name. The rule holds today only because every author followed it: my scan found no offender.
- **Why it matters:** The app has more than 190 small icon buttons. AGENTS.md M1 records that ungated rules drift.
- **Fix:** Add one case to `control-consistency.test.ts` that reuses `openingTags`: a `Button` or `HintButton` with `size="icon"`, or a native `button` whose body is a single self-closing component, needs `aria-label=` or `title=` in the tag. The `[A35]` case in the same file is the pattern.
- **Verification:** Prove it red by removing one `title` locally (for example `SidebarContent.tsx:245`, which has `title` and no `aria-label`), then restore. The mutation smoke can carry the same check.
- **Effort:** S (one test case).
- **Risk:** Low. The tamper gate flags a changed gate file, so the PR needs the maintainer's `gate-change-approved` label; do not apply it unasked.
- **Contracts:** M1, Controls, I3.

#### P8-5 Compact mode renders `text-[10px]` at 9px while page zoom is locked

- **Severity:** LOW, confirmed by reading (size computed).
- **Site:** `app/src/index.css:463` (`.compact-mode .text-\[10px\] { font-size: 9px; }`); `App.tsx:139-145` (always on); `app/index.html:6` (`user-scalable=no`); 66 uses of `text-[10px]` or smaller across 30 files, for example `MonitorCard.tsx:187` (`text-[9px]`) and `:291`.
- **What is wrong:** Monitor ids, badges and tile labels render at 9px for every user, and the viewport tag blocks pinch zoom where the platform honours it. No app setting scales text.
- **Why it matters:** WCAG 1.4.4 asks that text can be resized. A user who cannot read 9px has no way to enlarge it on Android.
- **Fix:** Delete the `index.css:463` override, and raise the 15 source uses of `text-[9px]` (12) and `text-[8px]` (3) to `text-[10px]`; the override alone is not the only text under 10px. Do not remove `user-scalable=no` in the same change: the video views own pinch (see non-findings).
- **Verification:** Two checks, both red today: a small css test that reads `index.css` and fails on any `font-size` under 10px, and a source scan that fails on `text-[9px]` or `text-[8px]` in `app/src`. The css test alone passes after the one-line delete and misses the 15 source uses. Browser check on the montage tile header and the monitor card, where 1px more text can wrap.
- **Effort:** S (one CSS line, 15 class edits, two small tests).
- **Risk:** Low to medium. Domain playbook notes compact overrides have bled into other views three times; check truncation at 320px.
- **Contracts:** I3, C7.

### Path to 10/10

Worth it:

- P8-1. It is the one place where a state that affects recording is invisible to some users, and the fix is a label.
- P8-3. Four class lists, and it stops a mis-tap that navigates away.
- P8-4. One test case that keeps a rule the code already follows.
- P8-2, after the maintainer agrees to the look. It is the only WCAG AA miss left in the theme tokens, and the gate for it is five lines.
- P8-5, the one-line half.

Not worth it:

- Raising every button to 44px. The compact block is the product's density by design, and 24px is the floor the repo adopted in 7034167ec. 57 buttons sit at exactly 24px after compaction (`h-7`) and 20 more at `h-6`.
- Logging the swallowed failure in `enableSpatialNavigation` (`lib/tv/tv-spatial-nav.ts:22-24`). The call throws on every non-TV native device by design, and a TV keeps the `TvCursorLayout` pointer when it fails.
- Wrapping the 16px `Checkbox` (`components/ui/checkbox.tsx:14`) in a larger box. I did not confirm a site where it stands without a clickable label.
- Removing `user-scalable=no`. It needs a device pass on every video view for a gain that P8-5 mostly covers.
- A `prefers-contrast` or `forced-colors` theme. No user asked, and the five themes already pass AA for text.

## Pillar 9: Build, CI, dependency health (3.8/10)

Scoring: Capped at 6.0 because the tamper gate, a required check, has not completed a run since 2026-12-18 (P9-12). Below the cap: two confirmed MED (P9-1, P9-12) and six confirmed LOW. P9-2, P9-9 and P9-10 are theoretical. P9-8 is listed as P10-2. The strengths below describe `tamper.yml` as written; read them with P9-12, which says the file has never run to completion.

Reviewed at 9c5340457 on `main`. Read only: I ran `gh api` reads, `npm audit`, `npm outdated` and `git` queries, and no script that writes to the repo.

Eight of the nine findings from the 2026-12-17 review (#643) are closed, and the ninth (`tsx`) was declined there. No finding here is HIGH. What is left is one path around the PR gates (direct pushes to `main`), one remaining write token in the release builds, and small drift between what the hook, the docs and the settings say and what they do.

### Strengths verified

- Thirteen required checks on `main`, read from `gh api repos/ZoneMinder/zmNinjaNg/branches/main/protection`: `unit-tests`, `lint`, `build`, `lint-a11y`, `lint-react-correctness`, `native-version-guard`, `proven-red`, `tamper`, `dependencies`, `docs-moved`, `pr-acceptance`, `docs`, `flake-check`. Force pushes and deletion are off. The list matches `docs/developer-guide/14-agent-development-model.rst:181-186`.
- The tamper gate runs the base copy of its script. `.github/workflows/tamper.yml:18` uses `pull_request_target`, `:36-39` checks out the base with `persist-credentials: false`, `:44` fetches the PR head as data, and `scripts/__tests__/tamper-workflow.test.mjs:36-57` holds all of that.
- The approval label counts only when its last applier is in `GT_APPROVERS` (`tamper.yml:46-62`). The variable exists (`gh api .../actions/variables` prints `GT_APPROVERS`).
- The three lint gates have no `continue-on-error`: `ci.yml:76-78` (`lint:ratchet`), `:104-106` (`lint:a11y`), `:131-133` (`lint:correctness`). The hook repeats the last two (`.husky/pre-commit:19`, `:25`) and husky runs it under `sh -e` (`.husky/_/h`, `sh -e "$s" "$@"`).
- The hook is installed and resolves its tools: `git config core.hooksPath` prints `.husky/_`, and `npx --no-install lint-staged --version` from `app/` prints `17.3.0`. `app/package.json:9` (`prepare`) warns when `npm install` in `app/` finds no hooks.
- PR titles and bodies reach scripts through `env:`, never through `${{ }}` in `run:` (`ci.yml:222-226`, `pr-gates.yml:54-56`, `:86-88`).
- `ci.yml:9-10` and `build-all.yml:17-18` set `contents: read`, and the two third-party release actions are pinned to commits (`create-release.yml:22`, `build-android.yml:112` and four siblings). `scripts/__tests__/workflow-permissions.test.mjs` holds both.
- The release script refuses to tag unless `ci.yml` finished green on the starting commit (`scripts/make_release.sh:60-75`, `ci_run`).
- The e2e skip is reported, not hidden: the latest `main` run shows `success Report that no E2E test ran` and four skipped steps (`ci.yml:280-290`).
- Dependencies are clean today. `npm audit` in `app/` reports `"total":0`, with and without dev dependencies. `npm outdated` lists 1 package and no major version behind. The API reports 0 open Dependabot alerts, and alerts are on (`vulnerability-alerts` answers 204).
- No tracked file is ignored (`git ls-files -ci --exclude-standard` prints nothing), and every script under `scripts/` and `app/scripts/` has at least one caller in a workflow, a package script, another script or a doc.
- `main` is green: 1 failed CI run in the last 25 on `main` (2e4db24c0, fixed by 4e7d2fb45).

Status of the #643 pillar 9 findings at this commit: old P9-1 fixed (`tamper.yml`), old P9-2 fixed (`scripts/acceptance-trace.sh:71` reads added lines), old P9-3 fixed (`test.yml` is gone, `make_release.sh:60`), old P9-4 fixed (`scripts/gap-trap.conf:79`, `:83`), old P9-5 fixed for `ci.yml` and `build-all.yml` (the rest is old P9-2 below), old P9-6 fixed (`scripts/proven-red.mjs:271`), old P9-7 fixed (`gap-trap.conf:40`), old P9-8 fixed (13 contexts), old P9-9 fixed (no "Debug APK" left in the insert or the README).

### Findings

#### P9-1 A direct push to main skips the tamper gate and the three PR gates

- **Severity:** MED, confirmed
- **Site:** `.github/workflows/tamper.yml:18-19` (`pull_request_target` only); `.github/workflows/pr-gates.yml:7-8` (`pull_request` only); `.github/workflows/ci.yml:4-6` (the only workflow that runs on a push to `main`); branch protection (`enforce_admins.enabled: false`); `AGENTS.md` P1 ("If instructed to push directly to the default branch, do so")
- **What is wrong:** The 14 first-parent commits after the #644 merge (`21a22aff1..HEAD`) all landed with no PR. `gh api repos/ZoneMinder/zmNinjaNg/commits/<sha>/pulls` returns 0 for each. Four of them change a path that `GT_PROTECTED` lists (`scripts/gap-trap.conf:79`): a94dbb99e changes `app/playwright.config.ts`, and d149a65c5, e43de1ed0 and d89a505f4 change `app/package.json`. No run of `tamper`, `dependencies`, `docs-moved` or `pr-acceptance` exists for any of them, because those jobs have no push trigger.
- **Why it matters:** The tamper gate exists so that a gate, baseline or config cannot change without the maintainer's approval. An agent that is told to push to `main` (the `push-all` command, P1) can lower a threshold in `vitest.config.ts` or raise a baseline, and no check reports it. `ci.yml` on the push only proves the tests are green against the changed gate.
- **Fix:** Add one job to `ci.yml` with `if: github.event_name == 'push'` that runs `sh scripts/tamper-gate.sh`, `sh scripts/dependency-gate.sh` and `sh scripts/docs-gate.sh` over `github.event.before` and `github.event.after`. The `proven-red` step at `ci.yml:222-226` already builds that range for a push. Set `GT_GATE_CHANGE_APPROVED` when `github.actor` is in `vars.GT_APPROVERS`, with the `case " $APPROVERS " in *" $who "*)` test from `tamper.yml:59`. The job cannot stop the push. It turns CI red on `main`, and `make_release.sh:60-75` then refuses to release.
- **Verification:** A case in `scripts/__tests__/tamper-workflow.test.mjs` (or a sibling file) that `ci.yml` has a push-only job which runs the three scripts. Prove it red against today's `ci.yml`. Then push a scratch baseline change from a login outside `GT_APPROVERS` on a fork and confirm the job is red.
- **Effort:** S (1 job, 1 test)
- **Risk:** On a push the job runs the pushed copy of `tamper-gate.sh`, so a push can still edit the script. That is acceptable for a login in `GT_APPROVERS` and visible for any other. A version bump touches `app/package.json`, so every release commit needs the actor check to pass.
- **Contracts:** P1, P3, C7, M1, M2

#### P9-2 The five release builds run install scripts with a write token on disk

- **Severity:** MED, theoretical
- **Site:** `.github/workflows/build-android.yml:14-15`, `:23`, `:42`; `build-linux-amd64.yml:14-15`, `:40`; `build-linux-arm64.yml:14-15`, `:40`; `build-macos.yml:14-15`, `:36`; `build-windows.yml:14-15`, `:36`. Each has `permissions: contents: write` at the top, an `actions/checkout@v4` step with no `persist-credentials`, and `run: npm ci`.
- **What is wrong:** #643 P9-5 moved `ci.yml` and `build-all.yml` to a read token for this reason, and `docs/developer-guide/14-agent-development-model.rst:720-722` states it: they "run every dependency's install scripts and the repository's default token can write". The five tag workflows run the same `npm ci` and keep the write token in the local git config for the whole job. `scripts/__tests__/workflow-permissions.test.mjs:22-29` checks two files only.
- **Why it matters:** These are the jobs that attach installers to a published release. A bad transitive dependency that reads `.git/config` during `npm ci` could replace a release asset. I found no sign that this happened.
- **Fix:** Add `persist-credentials: false` to the checkout step in the five files. `tamper.yml:39` is the in-repo example. The upload step still works, because `softprops/action-gh-release` takes the token from its own input, not from git.
- **Verification:** Extend `workflow-permissions.test.mjs`: every workflow with `contents: write` and `npm ci` must set `persist-credentials: false`. It is red against today's five files. The upload step is proven at the next tag.
- **Effort:** S (5 lines, 1 test)
- **Risk:** Low. None of the five jobs pushes with git.
- **Contracts:** I3, M1

#### P9-3 The local gates never run the script tests

- **Severity:** LOW, confirmed
- **Site:** `app/package.json:23-24` (`gates:fast`, `gates`); `scripts/gap-trap.conf:67-72` (`stop_gate_run_gates` keeps only paths under `app/`); `package.json:21` (`test:scripts`); `.github/workflows/ci.yml:204-205` (the only caller)
- **What is wrong:** The 15 files in `scripts/__tests__/` cover the gate scripts and `make_release.sh`. A change to `scripts/` passes the stop hook and `npm run gates` without running one of them. `AGENTS.project.md` lists `npm run test:scripts` under "CI also runs", so P3 ("run the gates covering the change") has no local command for these files.
- **Why it matters:** Five of the 14 direct pushes in P9-1 changed `scripts/make_release.sh` or its tests. On that path CI reports a failure only after the commit is on `main`.
- **Fix:** In `stop_gate_run_gates` (`gap-trap.conf:67`), before the `cd app`, run `npm run --silent test:scripts` when any argument starts with `scripts/`. The `case $f in app/*)` filter on line 69 is the pattern.
- **Verification:** Break one assertion target in `scripts/docs-gate.sh` in a scratch clone and run `sh scripts/stop-gate.sh`. It must exit 2, and it exits 0 today. No new test file: `gap-trap.conf` is config, and the tamper gate protects it.
- **Effort:** S (1 function)
- **Risk:** The stop hook gets slower on a change to `scripts/`. I did not time `test:scripts`.
- **Contracts:** P3, M1

#### P9-4 Two files say the pre-commit hook refuses a red change, and it runs no test

- **Severity:** LOW, confirmed
- **Site:** `.husky/pre-commit:12-28` (advisory `lint-staged`, the two hard lints, `tsc -b`; no `vitest`, no `lint:ratchet`); `AGENTS.md` P3 ("Pre-commit and CI repeat the gates"); `scripts/stop-gate.sh:32` ("The pre-commit hook and CI still refuse the change"); `docs/developer-guide/09-contributing.rst:115` ("pre-commit does three things", which omits the correctness lint at `.husky/pre-commit:25`); stale comments at `.husky/pre-commit:6-11` and `.github/workflows/ci.yml:101-102`, `:127-128`, which call the `lint` job advisory while `ci.yml:73-78` runs it as a hard ratchet
- **What is wrong:** After three blocked stops the stop hook lets a turn end with a red test (`stop-gate.sh:118-121`) and names the pre-commit hook as the next barrier. The hook does not run `src/tests`, the lint ratchet or any other test, so the commit goes through. `CONTRIBUTING.md:21` describes the hook correctly.
- **Why it matters:** With a direct push (P9-1) the hook is the last check before `main`. A contract test such as `agents-contracts.test.ts` can be red at that point.
- **Fix:** Replace `npx tsc -b` at `.husky/pre-commit:28` with `npm run gates:fast` (`app/package.json:23`: `vitest run src/tests && tsc -b && npm run lint:ratchet`). The hook then matches P3 and the `stop-gate.sh` header with no edit to either. Correct the three stale comments and the sentence in chapter 9 in the same commit.
- **Verification:** Add a raw `fetch(` to a scratch file under `app/src/` and commit. The hook must refuse, and it accepts today. `.husky/` is a protected path, so the PR needs the approval label.
- **Effort:** S (1 hook line, 3 comments, 1 doc sentence)
- **Risk:** Each commit gains one more ESLint pass over the tree and the `src/tests` run. I did not time it. If it is too slow, keep the hook and reword the two claims through M3.
- **Contracts:** P3, P10, M2

#### P9-5 `npm run test:ui` cannot run

- **Severity:** LOW, confirmed
- **Site:** `app/package.json:27` (`"test:ui": "vitest --ui"`); `package.json:13` (the root alias); `app/package.json:120-169` (no `@vitest/ui`); `app/node_modules/@vitest/ui` does not exist
- **What is wrong:** `vitest --ui` needs the `@vitest/ui` package. It is not a dependency and no other package brings it in. No doc mentions the script (`git grep test:ui` finds only the two package files).
- **Why it matters:** A contributor who tries it gets a missing-dependency error. Nothing else depends on it.
- **Fix:** Delete both lines. `app/package.json:34` (`test:e2e:ui`) is a different script and stays.
- **Verification:** `npm run gates`. Both files are protected paths, so the PR needs the approval label.
- **Effort:** S (2 lines)
- **Risk:** None.
- **Contracts:** C2

#### P9-6 The workflow README asks for a write default that no workflow needs

- **Severity:** LOW, confirmed
- **Site:** `.github/workflows/README.md:115-124` ("you must enable write permissions"); the repo setting (`gh api .../actions/permissions/workflow` returns `"default_workflow_permissions":"write","can_approve_pull_request_reviews":true`); `.github/workflows/README.md:104-111` ("generated from commit messages", "at the top", "above"); `.github/workflows/create-release.yml:50-54`
- **What is wrong:** All 14 workflows declare their own `permissions`, so the default is never used. The README still tells a maintainer or a fork owner to set it to write. A new workflow with no block would then get a write token, and Actions may approve pull requests. The same README says the custom notes appear above the changelog. `create-release.yml:52-54` writes the changelog first and appends `_RELEASE_NOTE_INSERT.md` after it, and the changelog comes from `github_changelog_generator`, which reads issues and PRs.
- **Why it matters:** The setting undoes the reason `ci.yml:8` gives for its own block as soon as someone adds a workflow without one.
- **Fix:** Delete README lines 113-124 and correct lines 104-111. Set the default to read and turn off PR approval by Actions (Settings, Actions, General).
- **Verification:** The API returns `"read"` and `false`. Run `build-all.yml` once by hand. The release path is proven at the next tag.
- **Effort:** S (1 setting, 1 file)
- **Risk:** Low. I checked each of the 14 files for a `permissions` block.
- **Contracts:** I3, P10

#### P9-7 Two repository secrets have no reader

- **Severity:** LOW, confirmed
- **Site:** `gh secret list` prints `CLAUDE_REVIEW_PAT` and `APPLE_SIGNING_IDENTITY`; `git grep` over `.github/` finds neither. `APPLE_SIGNING_IDENTITY` appears only in `scripts/build-desktop-electron.sh`, which runs on a local machine. `CLAUDE_REVIEW_PAT` last had a reader in 452c27e5b.
- **What is wrong:** A personal access token stays stored for a workflow that no longer exists. I don't know its scopes or whether it is still valid.
- **Why it matters:** Any workflow edit that lands on `main` can read it.
- **Fix:** Delete both secrets and revoke the token.
- **Verification:** `gh secret list` shows ten names.
- **Effort:** S (settings only)
- **Risk:** None for the repo. Check that no local job reuses the same token before it is revoked.
- **Contracts:** I3

#### P9-9 The required docs check installs unpinned packages

- **Severity:** LOW, theoretical
- **Site:** `docs/requirements.txt:1-5` (`sphinx>=7.0` and four more `>=` lines); `.github/workflows/ci.yml:334-338` (`pip install -r`, then `sphinx-build -W`); `docs` is a required check
- **What is wrong:** A new release of Sphinx, the theme or `myst-parser` that adds one warning turns `docs` red on every open PR, with no change in the repo. Every other toolchain in CI is locked (`app/package-lock.json`, `Gemfile.lock`).
- **Why it matters:** Auto-merge stops for all PRs until someone pins or fixes the docs.
- **Fix:** Pin the five packages with `==` at the versions the last green `docs` job installed. `.readthedocs.yaml:16` reads the same file, so both builds move together.
- **Verification:** The `docs` job stays green.
- **Effort:** S (5 lines)
- **Risk:** The pins need a hand bump, as the action pins do (chapter 14, line 727).
- **Contracts:** P3

#### P9-10 The Claude workflow runs an action by tag with a secret in scope

- **Severity:** LOW, theoretical
- **Site:** `.github/workflows/claude.yml:35` (`anthropics/claude-code-action@v1`), `:37` (`CLAUDE_CODE_OAUTH_TOKEN`), `:25` (`id-token: write`)
- **What is wrong:** The other two actions from outside `actions/` are pinned to a commit. This one is not, and `workflow-permissions.test.mjs:36` checks only the release actions. The job has no write permission on the repo, but the action receives the OAuth token.
- **Why it matters:** Whoever can move the `v1` tag can read that token.
- **Fix:** Pin to a commit with a version comment, as `create-release.yml:22` does, and add the action to the pattern in `workflow-permissions.test.mjs:36`.
- **Verification:** The widened test is red against today's `claude.yml`. Then comment `@claude` on a scratch issue.
- **Effort:** S (1 line, 1 pattern)
- **Risk:** The pin needs a hand bump.
- **Contracts:** I3, M1

#### P9-11 Secret scanning and push protection are off

- **Severity:** LOW, confirmed
- **Site:** `gh api repos/ZoneMinder/zmNinjaNg --jq .security_and_analysis` returns `"secret_scanning":{"status":"disabled"}` and `"secret_scanning_push_protection":{"status":"disabled"}`; `AGENTS.md` M5 ("Repo files carry no personal or private data")
- **What is wrong:** The repo is public, holds signing secrets in Actions, and takes direct pushes from agents. M5 is a rule a script can check, and it names no gate (M1).
- **Why it matters:** A keystore password or a ZoneMinder login in a committed `.env` or test fixture would be public at once.
- **Fix:** Turn on both in Settings, Code security. GitHub provides them for public repositories.
- **Verification:** The API returns `enabled` for both.
- **Effort:** S (2 settings)
- **Risk:** The Firebase client keys in `app/android/app/google-services.json` and `app/ios/App/App/GoogleService-Info.plist` may raise one alert each. They are public by design, so dismiss them.
- **Contracts:** I3, M1, M5

#### P9-12 The tamper workflow has never run; its one attempt failed at startup

- **Severity:** MED, confirmed
- **Site:** `.github/workflows/tamper.yml:17-19` (`on: pull_request_target`); run `50519973169` on `gt/release-checks-before-push` (PR #645), 2026-12-19; branch protection on `main`.
- **What is wrong:** Commit `315bab779` (2026-12-18) moved the tamper job out of `pr-gates.yml` into its own workflow. `gh run list --workflow tamper.yml` returns one run, with `"conclusion":"startup_failure"`. `gh run view` says `This run likely failed because of a workflow file issue.` No step ran. I did not find the cause: the YAML reads as valid, and `scripts/__tests__/tamper-workflow.test.mjs` checks the file's text, not whether GitHub accepts it.
- **Why it matters:** `tamper` is in the required status checks for `main` (`gh api .../branches/main/protection/required_status_checks` lists it). A required check that never reports leaves a PR unable to merge without an admin override. It is also the gate that C6 and C7 name for weakened tests and raised baselines, and it protects every other gate file.
- **Fix:** Open the run page for the annotation that names the rejected key, or run `actionlint` on the file, and correct it. The working example is the job this replaced: `git show 315bab779^:.github/workflows/pr-gates.yml`, job `tamper`, which ran and failed correctly twice on 2026-12-17.
- **Verification:** Open a scratch PR that raises a number in `app/.lint-baseline.json`. `gh run list --workflow tamper.yml` must show a run with conclusion `failure` and the step `No gate, baseline, or test weakening` red. No new test is needed; the existing `tamper-gate.test.mjs` covers the script.
- **Effort:** S (one workflow file)
- **Risk:** Low. The script and its tests do not change.
- **Contracts:** C6, C7, M2

### Path to 10/10

Worth it, in this order:

1. P9-1. It closes the one path that skips four required checks, and 14 commits used it on 2026-12-19 alone.
2. P9-2 and P9-10 together, since both extend `workflow-permissions.test.mjs`.
3. P9-6, P9-7 and P9-11 in one settings session. None needs a commit except the README edit.
4. P9-3 and P9-4, so the local gates match what P3 and the `stop-gate.sh` header say.
5. P9-5, P10-2 and P9-9 as one cleanup commit.

Not worth it:

- `enforce_admins` on `main`. P1 allows a direct push on instruction, and `make_release.sh` pushes the version bump and changelog that way. P9-1 reports on those pushes without blocking them.
- Required reviews or `strict: true`. #643 declined both: one person does most merges with auto-merge.
- A hard gate on full `npm run lint`. The ratchet holds the count per rule (`ci.yml:73-78`).
- `e2e-tests` as a required check. No ZoneMinder secret is set, so it would always pass with nothing run.
- A direct `tsx` dependency for `test:platform:setup` (`app/package.json:42`). Declined in #643; `npm ls tsx` still resolves it through `@wdio/cli` and `tailwindcss`.
- Commit pins for the `actions/*` actions. Chapter 14 pins only third-party actions, and nothing bumps pins since Dependabot was removed.
- An `npm audit` job in CI. Alerts are on, the count is 0, and a new advisory would turn unrelated PRs red.
- One shared workflow for the five platform builds. Each one can be re-run alone when its platform fails.

## Pillar 10: Documentation and handover (7.7/10)

Scoring: Three confirmed MED and four confirmed LOW.

Repository zmNinjaNg, branch main, commit 9c5340457. Read-only review.

The call-flow chapter and the reference chapters match the code almost everywhere I checked. The points lost are in the pages nobody edited recently (`installation.md`, the README header, the front page), two auth code samples in chapter 7, and the instruction files, which still describe a Tauri build that was removed in May.

How I checked: three scripts over `docs/`, `README.md`, `AGENTS*.md` and `agents/`, then a manual read of the leads against source.

- Every backticked camelCase or snake_case identifier in the developer guide was looked up in the tracked source.
- Every `blob/main/...` source link and every cited path was checked on disk.
- Every "`CONSTANT` (number unit)" claim was compared with `app/src/lib/zmninja-ng-constants.ts`.
- Flows 1, 6 and 10 were read step by step against their files. Flows 2, 3, 7, 9, 13, 16, 17 and 18 had their numeric claims checked.
- The code changes made after the last edit of `call-flows.rst` (3351aff25, 2026-12-18) were diffed and compared with the docs.

### Strengths verified

- `call-flows.rst` names real code. Of 992 identifier mentions, one is missing from source, and that one (`password_`, line 1707) is a storage key prefix. All 136 distinct `source` link targets exist.
- The rest of the developer guide holds up the same way. Chapters 03, 05, 13, 14, 15 and go2rtc have zero missing identifiers. The misses in other chapters are deliberate absences that I confirmed: "There is no `checkTagsSupported`" (`07-api-and-data-fetching.rst:1753`), "not a `useInfiniteQuery`" (`07:795`, `04:1114`, `10:165`), "no `onMutate` anywhere in `app/src`" (`07:766`, grep returns nothing), "exactly one `useMutation` call site" (`07:762`, the only hit is `app/src/pages/Server.tsx:165`).
- Constant values are exact. 48 of 48 "`NAME` (value)" claims match the constants module, for example `DEFAULT_QUERY_STALE_TIME_MS` 15000 (`call-flows.rst:257`, `zmninja-ng-constants.ts:61`), `foregroundMaxReconnectDelayMs` 15 seconds (`call-flows.rst:883`, constants `:413`), `ptzHoldRepeatMs` 400ms (`call-flows.rst:1898`, constants `:785`), kiosk 5 misses and 30s (`call-flows.rst:1351`, constants `:863`, `:866`).
- Flow 1 matches `performBootstrap` line for line: `bootstrapSSLTrust`, `bootstrapAuth`, `bootstrapServerMap`, `bootstrapTimezone`, `bootstrapZmsPath`, `bootstrapGo2RTCPath`, `bootstrapMultiPortStreaming`, `bootstrapViewMode` (`app/src/services/profile-bootstrap.ts:388-395`), each with its own try/catch, and trust applied as the union over all profiles (`applyTrustedCertificates`, `app/src/lib/security/ssl-trust.ts:103-108`).
- Flow 10 matches `app/src/services/download.ts`: `responseType: 'base64'` on native (`:167`), a single 100% progress tick (`:183`), `Directory.Documents` then `Media.savePhoto`/`saveVideo` (`:191-205`), and the web fallback that throws on an error status and falls back to a link when there is no status (`:265-276`).
- Flow 7's backoff description matches `_scheduleReconnect` (`app/src/services/notifications.ts:46`, `:538-545`): exponential, 25% jitter, 2 minute cap, foreground ceiling.
- Flow 9's "one minute and 90 days" clamp matches `NINETY_DAYS` in `app/src/components/timeline/useTimelineViewport.ts:12,37`.
- The user guide tracks recent behavior. `docs/user-guide/keyboard-shortcuts.md:27-37` lists the same eleven keys as `app/src/lib/keyboard-shortcuts.ts:18-28`. The 5 minute refused-password wait from 40de87e93 is in `docs/user-guide/profiles.md`, and Fill empty cells from 32dc5ca96 is in `docs/user-guide/montage.md:128`.
- Every `npm run <script>` named in docs, README and agent files exists in a `package.json`. Every cited `scripts/*` file exists.
- Every route-level page has user-guide coverage: the 17 toctree pages in `docs/user-guide/index.md` cover all files in `app/src/pages/`, including notification history, event montage and the developer notice.

### Findings

#### P10-1 Installation page describes installers and macOS signing that no longer match the release builds

- **Severity:** MED, confirmed
- **Site:** `docs/user-guide/installation.md:17` (Windows), `:25` (macOS), `:29-32` (Linux); compare `app/electron-builder.json` (`win.target`, `linux.target`, `mac.notarize`) and `.github/workflows/build-macos.yml:59-67`.
- **What is wrong:** a) The page tells Windows users to download "the `.msi` or `.exe` installer", but `win.target` is `["nsis"]` and `build-windows.yml:55-71` uploads only `*.exe`. b) It says the macOS app "is not notarized" and tells users to right-click > Open, but the release step is named "Build Electron app (macOS, signed + notarized)" and runs `electron-builder ... -c.mac.notarize=true`. c) Linux lists `.deb` and `.AppImage` only, while `linux.target` is `["AppImage", "deb", "rpm"]` and `build-linux-amd64.yml:60,69,79` ships the `.rpm`.
- **Why it matters:** this is the first page a new user reads. A Windows user looks for a file that does not exist, a Fedora user is not told a package exists, and a macOS user is told to bypass Gatekeeper for a build that should open normally. The page was last edited on 2026-05-30, the oldest file in the user guide.
- **Fix:** rewrite the three platform lists from `electron-builder.json` targets. Drop the Gatekeeper step or scope it to unsigned local builds, the way `README.md:104` already does ("signs with the Developer ID and notarizes when `APPLE_ID`... are set").
- **Verification:** `sphinx-build -W -b html docs <out>`. For a lasting check, add one test beside `app/src/tests/docs-screenshots.test.ts` that reads `electron-builder.json` targets and asserts each extension appears in `installation.md`. That test is red today on `rpm`.
- **Effort:** S (one file, three sites)
- **Risk:** low. I did not download a release DMG to confirm Apple's notarization ticket, so check one before deleting the Gatekeeper line.
- **Contracts:** P10, M1

#### P10-2 Instruction files and developer docs still describe a Tauri build that was removed

- **Severity:** MED, confirmed
- **Site:** `AGENTS.project.md:141` (project rule "Device e2e (iOS, Android, Tauri)"); `agents/project/domain-context.md:94-98`, `:188-189`, `:193-194`; `docs/developer-guide/06-testing-strategy.rst:398` (`@tauri` tag); `docs/developer-guide/09-contributing.rst:238`; `app/tests/README.md:202`; `app/tests/features/.wip/monitor-streaming-tauri.feature:1` (names `scripts/test-tauri.sh`, which does not exist).
- **What is wrong:** Tauri left the repo in b9b444a49 ("Merge refactor/remove-tauri-after-electron-migration into main", 2026-05-30), and `docs/notices.json:139` says desktop moved to Electron in 1.1.14. There is no `app/src-tauri`, `app/package.json` has zero `tauri` matches, and `app/src` has no WebKitGTK code path. Yet `domain-context.md:94-98` says "The data-URL rendering workaround exists only for WebKitGTK on Linux (Tauri)... Do not extend the workaround", and lines 188 and 193 give rules for Tauri thumbnails and Tauri HLS in the present tense. No `@tauri` scenario remains in `app/tests/features/*.feature` (0 matches), so the tag list in chapter 6 names a tag that is not in use.
- **Why it matters:** `domain-context.md` is the file agents are told to trust over the code. An agent that reads these entries will look for a workaround that is gone, or will guard a platform that does not ship. The file's own header says a stale entry is a protocol change.
- **Fix:** through the self-improvement protocol, a) change the project rule to "iOS, Android" (and Electron if device e2e applies there), b) delete the three Tauri entries in `domain-context.md` or reduce them to one history line that says why Electron replaced Tauri, as `notes/COMPARISON.md:73` does, c) drop `@tauri` from `06-testing-strategy.rst:398` and `app/tests/README.md:202`, d) delete the parked `.wip` feature. The pattern to copy is 1be12f2cb ("remove dead Tauri scripts and fix gitignore claims").
- **Verification:** extend the name check in `app/src/tests/agents-contracts.test.ts` (it already fails a contract that names code that no longer exists) to fail on a platform name in `AGENTS.project.md` or `agents/project/*.md` that has no directory or dependency behind it. It is red today on "Tauri". Then `npm run gates`.
- **Effort:** S (seven sites, all text)
- **Risk:** low for the docs. The tamper gate flags any rule-file change, so the PR needs the maintainer's `gate-change-approved` label. Do not apply it unasked.
- **Contracts:** M1, M3, M5, P10, C2

#### P10-3 Chapter 7's auth code samples have drifted, and the refused-password wait is missing from the developer guide

- **Severity:** MED, confirmed
- **Site:** `docs/developer-guide/07-api-and-data-fetching.rst:194-207` and `:221-232`; `docs/developer-guide/call-flows.rst:777-781` (Flow 6, "401 recovery, single-flight"); compare `app/src/api/client.ts:142-166`, `:228-246` and `reLoginFor` in `app/src/stores/profile.ts:836-876`.
- **What is wrong:** a) The sample at `07:202` shows `throw new Error('Authentication required but login failed')`. The code throws `Object.assign(new Error(...), { status: 401 })` (`client.ts:162`), and the comment above it says the status is what stops query retries and marks the API as failing (refs #613). b) The sample at `07:226` shows the 401 branch as `status === 401 && !hasRetried && !skipAuth && !isLoginRequest`. The code adds `!isPermissionDenied(httpError)` (`client.ts:238`), so a privilege refusal skips recovery (refs #344). Chapter 7 never names `isPermissionDenied`; only Flow 24 does (`call-flows.rst:3217`). c) `reLoginFor` now refuses to retry a password the server answered with 401 for `API_REQUEST.refusedLoginRetryMs` (5 minutes, `zmninja-ng-constants.ts:29`, commit 40de87e93). The user guide got two lines, but `refusedLoginRetryMs` appears nowhere under `docs/developer-guide/`. Flow 6 is indexed under "401s, refresh storms" and still reads as if every unauthenticated request attempts a login.
- **Why it matters:** these are the two samples a developer reads to debug a 401. The missing `status: 401` and the missing permission check are the two facts that decide whether React Query retries and whether a restricted account loops through refresh. The 5 minute wait explains a symptom ("I fixed the password on the server and the app still shows a login error") that the developer docs cannot currently explain.
- **Fix:** paste the two samples again from `client.ts`, or mark them simplified, which `agents/project/documentation.md:19` allows. Add one step to Flow 6 for the refused-login wait, naming `reLoginFor` and `API_REQUEST.refusedLoginRetryMs`, and one sentence in chapter 7 that links to Flow 24 for `isPermissionDenied`. Flow 24's step at `call-flows.rst:3217` is the in-repo example of the level of detail.
- **Verification:** the docs build. For a gate, see P10-4's Verification: a check that code blocks tagged with a file comment (`// api/client.ts, inside request(...)`) contain only lines that grep-hit that file would have been red on both samples.
- **Effort:** S (three sites)
- **Risk:** low
- **Contracts:** P10, Auth tokens

#### P10-4 Counts in the docs are stale: contracts, chapters, and "a few" flows

- **Severity:** LOW, confirmed
- **Site:** `docs/developer-guide/14-agent-development-model.rst:35` ("has eighteen of them"), `:99` ("18 contracts + project rules"), `:128` ("the eighteen contracts"); `docs/index.md:28` ("A 15-page guide (13 numbered chapters plus a call-flow walkthrough and a go2rtc integration deep-dive)"); `docs/developer-guide/index.rst:33` ("traces a few real user actions").
- **What is wrong:** `AGENTS.project.md` has 21 `###` contract headings between "Architecture contracts" and "Project rules". The developer guide toctree (`docs/developer-guide/index.rst:40-56`) lists 15 numbered chapters plus `call-flows` and `go2rtc-integration`, so 17 pages. `call-flows.rst` has 25 flows.
- **Why it matters:** chapter 14 is the page that explains the rule system to a new maintainer, and its first hard number is wrong. A reader who counts loses trust in the numbers that are right.
- **Fix:** replace the three counts with the current number, or remove the number ("its contracts"). On `docs/index.md:28`, drop the count and "deep-dive" and say what the guide covers.
- **Verification:** add one assertion to `app/src/tests/agents-contracts.test.ts`: count the `###` headings in the contracts section and fail when chapter 14 states a different number. It is red today (21 against 18). The same file already checks the word budget (`WORD_BUDGET = 4000`, `:155`), which is the pattern.
- **Effort:** S (five sites)
- **Risk:** low
- **Contracts:** M1, M2, P10

#### P10-5 README "Tests" badge points at a workflow that does not exist

- **Severity:** LOW, confirmed (badge); theoretical (permissions step)
- **Site:** `README.md:7`; `README.md:73-84`.
- **What is wrong:** the badge links to `actions/workflows/test.yml`. `.github/workflows/` has `ci.yml` (name "CI") and no `test.yml`, so the badge cannot render a status. Separately, `README.md:73-84` tells a fork owner to set the repository's workflow permissions to "Read and write". The release workflows now declare their own (`create-release.yml:8-9` and `build-macos.yml:14-15` say `contents: write`; `ci.yml:9-10` and `build-all.yml:17-18` say `contents: read`, from 7653b11b3), so my reading is that the step is no longer needed and works against that commit. I did not test it on a fork, hence theoretical.
- **Why it matters:** the badge row is the first thing on the GitHub page, and a broken badge reads as a failed build.
- **Fix:** point the badge at `ci.yml`, the same URL pattern as the four build badges on `README.md:3-6`. Test a tag push on a fork with default read-only permissions before removing the permissions section.
- **Verification:** `scripts/__tests__/workflow-permissions.test.mjs` already reads the workflow files. Add one case that every `actions/workflows/<name>.yml` in `README.md` exists. It is red today on `test.yml`.
- **Effort:** S (one line, one section)
- **Risk:** low
- **Contracts:** P10, M1

#### P10-6 Chapter 12 names a Swift property that does not exist

- **Severity:** LOW, confirmed
- **Site:** `docs/developer-guide/12-shared-services-and-components.rst:237` (`SSLTrustPlugin.trustedFingerprint`); compare `app/ios/App/App/SSLTrustPlugin.swift:22`.
- **What is wrong:** the doc says "The pinned fingerprint (`SSLTrustPlugin.trustedFingerprint`) is a static Swift variable". The code has `static var trustedFingerprints: [String: String]`, a map keyed by host, set by `setTrustedFingerprints`. The fix section below it also speaks of "the fingerprint", singular.
- **Why it matters:** this section is the brief for a known limitation (rich-push images on self-signed servers). Whoever picks it up needs to share a per-host map with the extension, which is a different App Group payload than one string.
- **Fix:** rename to `trustedFingerprints` and say it is a per-host map. `call-flows.rst` Flow 1 step 7 already describes the union over profiles and is the wording to follow.
- **Verification:** the identifier check described under P10-4 would catch this if it also read `.swift` files. Otherwise review.
- **Effort:** S (one site)
- **Risk:** none
- **Contracts:** P10, Native

#### P10-7 Flow 19 has 25 steps against the playbook's limit of 14

- **Severity:** LOW, confirmed
- **Site:** `docs/developer-guide/call-flows.rst:2123-2608` (Flow 19, "Asking the assistant a question"); rule at `agents/project/documentation.md:36`.
- **What is wrong:** the playbook says "Give 8 to 14 numbered steps". The other 24 flows have 8 to 14. Flow 19 has 25 steps over 486 lines, and it carries measurements ("~6.6 tok/s", "76MB", `:2318`) that belong to `agents/project/llm-models.md` by the domain playbook's own split.
- **Why it matters:** the chapter's promise is one user action read in one sitting. Flow 19 is three flows (backend selection, the tool loop, time-window interpretation), and the reader who wants one of them must read all of it.
- **Fix:** split it into two or three flows along those lines and move model measurements to `15-assistant.rst`, linking back. Flows 21, 22 and 23 are the in-repo example of one feature split by user action.
- **Verification:** add a step-count assertion beside the heading-style check in `app/src/tests/agents-contracts.test.ts` (count `#.` lines between `Flow N:` headings, fail outside 8 to 14). It is red today on Flow 19 only.
- **Effort:** M (one flow, but the symptom index at `call-flows.rst:36-82` and cross-references to "Flow 19" must move with it)
- **Risk:** medium for churn. Later flows are numbered, and renumbering breaks "see Flow 21" references. Append the new flows as 26 and 27 and do not renumber.
- **Contracts:** P10, M1

### Path to 10/10

Worth it:

- P10-1, P10-2 and P10-3. They are the only places where a reader is told something false about what ships or how auth behaves. Together they are about a dozen text sites.
- P10-4 and P10-5 with their gates. Each gate is one assertion in a test file that already reads the same inputs, and each is red today, so P2 is satisfied without a contrived failure.
- A doc-identifier gate. The script I used (backticked identifier must exist in tracked source, with an allow-list for the stated absences such as `useInfiniteQuery`) found one real miss in about 4,500 mentions. As a unit test beside `docs-screenshots.test.ts` it would hold the developer guide at that level with no reviewer effort. Include `.swift` and `.java` so P10-6 is covered.
- P10-6. One word.

Not worth it:

- Line anchors on the `source` links. `call-flows.rst:17-18` says the links point at `main` and the symbol name is the anchor. Line numbers would be wrong within a week.
- Renumbering chapters to close the gap at 08, or renumbering flows after a split. Every `:doc:` reference and every "Flow N" mention would change for no reader benefit.
- Documenting every Settings label. 52 of 179 short English strings under `settings.*` do not appear in the user guide, but the ones I read are status text ("Testing...", "No models found."), move-up and move-down buttons, or keys with no reader in `app/src` (`settings.auto_restart`, `settings.streaming_method` have zero uses).
- P10-7 if the maintainer finds Flow 19 useful as one piece. The playbook limit is the only thing it breaks, and the content is accurate.
- Sweeping the user guide for "now" phrasing (one case at `docs/user-guide/assistant.md:236`). It is one sentence.

## Pillar 11: Error handling and trust boundaries (8.4/10)

Scoring: Two confirmed MED (P11-1, P11-2) and three confirmed LOW. P11-4 is theoretical. P11-6 is listed as P2-7.

Repo: zmNinjaNg, branch main, commit 9c5340457. Read only. Paths are relative to `app/src` unless they start with `app/` or `agents/`.

Method: I listed all 365 `catch` sites outside tests, filtered to the 101 whose body neither logs, rethrows nor reports, and read each one that touches a server response, storage, a delete or a download. I also read every `JSON.parse` site, the three HTTP adapters, the Electron IPC handlers, and the delete and download paths end to end.

### Strengths verified

- Server responses go through one validator that logs the failing paths and a 500-character preview, then throws a typed error: `validateApiResponse`, `lib/zm/api-validator.ts:62-107`. 14 of 15 `api/` modules with fetch functions call it.
- One malformed row does not blank a list. `tolerantArray` (`lib/zm/schema-tolerance.ts:27-45`) drops the row and logs the count at WARN.
- Bulk delete handles partial failure. `useBulkDeleteEvents` (`hooks/useBulkDeleteEvents.ts:103-163`) uses `allSettled`, counts a 404 as deleted, names a permission refusal, reports "N deleted, M failed", and keeps a cache error from un-saying a server delete. The outer catch at :159 always toasts.
- A 404 on a write is read as "event gone" in both archive paths: `components/events/EventArchiveButton.tsx:61-66` and `pages/EventDetail.tsx:275-281`, as `agents/project/domain-context.md:66-69` requires.
- Profile delete cannot be blocked by an unreachable server. `deregisterPush` (`stores/profile.ts:74-88`) catches per profile and logs at WARN.
- Abort detection is by name, not class. `isAbortError` (`lib/is-abort-error.ts:10-16`) is used at 13 call sites, including the download task (`services/download.ts:466`) and the query error mapper (`lib/query/query-error.ts:52`).
- A timeout is kept apart from a user cancel on all three adapters: `lib/http/timeout.ts:17` (`TimeoutError`), `app/electron/main.cjs:114` and `lib/http/adapter-electron.ts:89-92`.
- "Unreachable" is detected structurally (no `status`, host stamped from the dialled URL): `lib/http.ts:208-214`, `lib/query/query-error.ts:51-54`. This matches `domain-context.md:312-317`.
- Refresh tokens never fall back to plaintext. `encryptedAuthStorage.setItem` (`stores/auth.ts:191-202`) drops the tokens and logs at ERROR when secure storage fails.
- The legacy log import deletes its file only after the import commits: `lib/log-file/migrate.ts:37-51`.
- Electron IPC checks its inputs where they reach the OS: `secure:encrypt` and `secure:decrypt` type-check (`app/electron/main.cjs:143-158`), and the stream host list is pattern-checked (`main.cjs:29`).
- The download web path does not fall back to a new tab after a cancel or an HTTP error status: `services/download.ts:261-269`.

### Findings

#### P11-1 A failed web download is marked completed

- **Severity:** MED, confirmed
- **Site:** `services/download.ts:256-287` (`downloadFileWeb` catch), `services/download.ts:462` (`downloadEventVideo` calls `completeTask`)
- **What is wrong:** Any error with no `status` and no caller abort takes the "direct link" fallback: the code opens the URL in a new tab and returns normally. The comment says "usually CORS", but the same branch catches an offline device and a refused connection. It would also catch a `TimeoutError` from `lib/http/timeout.ts:17`, but `downloadFileWeb` (`:217-238`) passes no timeout to `httpRequest` and `lib/http.ts` sets no default, so that case cannot happen on this path today. `downloadFile` then resolves, so the background task goes to completed and logs "Video download completed".
- **Why it matters:** The user sees a completed download in the task drawer and has no file. The new tab shows a browser error page at best.
- **Fix:** Keep the fallback, but make it report what it did. Have `downloadFileWeb` return `'saved' | 'handed-off'` and have `downloadEventVideo` finish a handed-off task with its own text. The structural test is already in the repo: `resolveQueryError` (`lib/query/query-error.ts:52`) separates "no status" from an abort the same way. The handed-off wording is a UX choice, so it needs approval under P7.
- **Verification:** New case in `services/__tests__/download.test.ts`: `httpRequest` rejects with a status-less `TypeError` (an offline fetch), expect the task not to reach `completeTask` with the saved text, and expect the handed-off outcome instead. Run it red first (P2).
- **Effort:** S (one file, two functions)
- **Risk:** Low. A real CORS failure still gets the new tab, and there the download may work, which is why handed-off is reported rather than failed. MED is arguable for the same reason.
- **Contracts:** I2, P2, P7, HTTP

#### P11-2 A native Keychain or Keystore failure is logged as "key not found"

- **Severity:** MED, confirmed
- **Site:** `lib/security/secureStorage.ts:144-148` (`getSecureValue`), `:217-220` (`removeSecureValue`), `:240-242` (`hasSecureValue`)
- **What is wrong:** On native, every error from `SecureStorage.get` is caught, logged at DEBUG as "Key not found", and turned into `null`. The callers already have handlers for a real failure, and those handlers can never run for a native read: `ProfileService.getPassword` (`services/profile.ts:25-28`, ERROR log) and `encryptedAuthStorage.getItem` (`stores/auth.ts:156-165`, whose comment says "Silence here made that look like 'no token was stored'"). `removeSecureValue` does the same on delete, with the message "already deleted?".
- **Why it matters:** A device where the Keystore read fails looks the same as a profile with no password. Bootstrap throws "Failed to decrypt password" (`services/profile-bootstrap.ts:55-56`) and logs it at WARN as "this might be OK if server does not require auth". The user gets an auth error and the log has no cause. On delete, a failed removal leaves the password in the Keychain after the profile is gone, with a DEBUG line as the only trace.
- **Fix:** In the three native catch blocks, log at ERROR with the plugin's error code and rethrow from `getSecureValue` and `removeSecureValue`. The callers' catches then work as written. The plugin exposes a `missingKey` code (`node_modules/@aparajita/capacitor-secure-storage/dist/esm/definitions.d.ts:12`); I did not confirm whether v8 `get()` rejects with it or returns null for an absent key, so check that on a device and keep "missing" quiet if it rejects. The web branch in the same function is the in-repo example: it logs "Failed to decrypt value" at ERROR (`secureStorage.ts:187`).
- **Verification:** Prerequisite: confirm on a device whether v8 `get()` rejects or returns null for a missing key. Then a new case in `lib/security/__tests__/secureStorage.test.ts`: the mocked plugin `get` rejects with a non-missing code, expect a rejection and an ERROR log. `stores/__tests__/auth.test.ts` then covers the caller. Red first. Two existing tests assert today's swallow and must change with the fix: `secureStorage.test.ts:390-396` (a plain `Error('Key not found')` maps to `null`) and `:407-410` (a removal error does not throw). Changing them trips the tamper gate and needs the maintainer's label.
- **Effort:** M (three catch blocks, a caller audit, two existing tests, one device check)
- **Risk:** Medium-High. A caller with no catch would start to throw. The readers in `services/profile.ts:21-41`, `stores/auth.ts:153-165`, `:195-200` and `:211` catch. These do not, and need a catch or a check before the rethrow lands: `lib/kioskPin.ts:36-37` (`verifyPin`) and `:53-54` (`clearPin`), `components/assistant/AskPanel.tsx:444` (inside a `void` async function, so the rejection goes unhandled), `components/settings/AssistantOllamaSection.tsx:106` and `:119`. `hooks/useOllamaHealth.ts:47` would mark the server down, which is acceptable.
- **Contracts:** I1, I2, I3, Auth tokens, Native

#### P11-3 Event-server websocket messages are cast, not validated

- **Severity:** LOW, confirmed (the code path), theoretical (a server that sends it)
- **Site:** `services/notifications.ts:428` (`_handleMessage`), `:460-496` (the `events` loop), `:497-499` (catch)
- **What is wrong:** `JSON.parse(event.data) as ZMNotificationMessage` is the only check. `message.events` is iterated without a shape test, so one null or non-object entry throws at `:462` and the rest of the batch is lost. The catch logs "Failed to parse notification message", which is the wrong cause. Each entry reaches `addEvent` (`stores/notifications.ts:438-471`) unchecked: `EventId` is compared with `>` and `===` (`:460-461`), and the push path stores a parsed integer (`services/pushNotifications.ts:607`), so a string id from the socket would not dedupe against the same event from a push. `Picture` is copied to `ImageUrl` at `:469-470` with no scheme check.
- **Why it matters:** This is the one server boundary with no schema. A dropped batch is a missed alarm.
- **Fix:** Parse with a Zod schema that coerces `EventId` and `MonitorId` to numbers and wraps `events` in `tolerantArray`, the same pattern as `api/developer-notices.ts:35` and `:56`. Move the per-event work out of the JSON catch so its log names the real failure.
- **Verification:** New case in `services/__tests__/notifications.test.ts`: a message with `events: [null, {valid}]`, expect one callback. A second case with a string `EventId`, expect a number. Red first.
- **Effort:** S (one schema, one function)
- **Risk:** Low. Check the ES wire types against a live server first (`agents/project/domain-context.md`), or the coercion could reject real messages.
- **Contracts:** I1, Notifications, P2

#### P11-4 Write calls discard the response body

- **Severity:** LOW, theoretical
- **Site:** `api/events.ts:444-446` (`deleteEvent`), `api/events.ts:455-459` (`setEventArchived`), `api/monitors.ts:106-120` (`updateMonitor`, used by `changeMonitorFunction`, `updateMonitorCapture`, `setMonitorEnabled`), `api/notifications.ts:108` (`deleteNotification`)
- **What is wrong:** These treat any 2xx as success. The comments say ZM answers `{"message":"Saved"}` (`api/monitors.ts:119`), and nothing reads it. The playbook already records two ZM endpoints that answer 200 with the fault in the body or with no body at all (`domain-context.md:58-61`, `:128`). I did not confirm that these four endpoints do the same on a failed save, which is why this is theoretical.
- **Why it matters:** If one of them does, bulk delete counts the event as deleted and removes it from the cache while the server still has it.
- **Fix:** First capture a failed-save response from a live server. If it is a 200, validate the body the way `triggerAlarm` does (`api/monitors.ts:203`, `AlarmStatusResponseSchema`, then throw on a bad status). If ZM answers with an error status, close this as a non-finding and add the fact to the playbook.
- **Verification:** A unit test per function with the captured failure body, red first.
- **Effort:** M (four functions, plus the live check)
- **Risk:** Low
- **Contracts:** I1, I2, M5

#### P11-5 QR import reports a type error as "invalid JSON" and passes a non-string password through

- **Severity:** LOW, confirmed
- **Site:** `services/qr-profile.ts:72-78` (`data.a`, `data.c`), `:87-90` (`data.u?.trim()`, `password: data.pw`), `:93-96` (catch)
- **What is wrong:** Only `n` and `p` are type-checked. A QR with `"u": 123` throws a `TypeError` at `.trim()`, and the catch reports `invalid_json` for JSON that parsed. `pw` has no check at all, so a number or object goes into the form state typed as a string.
- **Why it matters:** A QR code is user input from a camera, and the error the user reads points at the wrong problem.
- **Fix:** Replace the hand checks with one Zod object (`n`, `p` required strings; `a`, `c`, `u`, `pw` optional strings) and map the first issue path to the existing error codes. `api/developer-notices.ts:20-35` is the in-repo pattern.
- **Verification:** New cases in `services/__tests__/qr-profile.test.ts`: `{"n":"x","p":"h.tld","u":123}` expects a field error and not `invalid_json`; `"pw":{}` is rejected. Red first.
- **Effort:** S (one function)
- **Risk:** Low
- **Contracts:** I1, C1, P2

#### P11-7 A failed write of the auth blob is silent

- **Severity:** LOW, confirmed
- **Site:** `stores/auth.ts:204-206` (`encryptedAuthStorage.setItem`)
- **What is wrong:** `storage.setItem` sits in `try { } catch { /* */ }`. A quota error drops the persisted slices with no log. The secure-storage failure four lines up (`:201`) does log.
- **Why it matters:** Every cold start then re-authenticates from the stored password, and the log does not say why.
- **Fix:** Log at ERROR inside the catch, wrapped the same way as `:201`.
- **Verification:** New case in `stores/__tests__/auth.test.ts`: `setItem` throws, expect the ERROR log. Red first.
- **Effort:** S (one line)
- **Risk:** Low
- **Contracts:** Logging, Auth tokens

### Path to 10/10

Worth it:

- P11-1 and P11-2. Each one tells the user or the log that a failed operation succeeded or never happened.
- P11-3. One schema closes the last unvalidated server boundary.
- P11-5 and P11-7. Each is under an hour and has an existing pattern to copy.
- The live-server check in P11-4. Whichever way it comes out, it produces a playbook fact.

Not worth it:

- A schema for `getMonitorEventsSince` (`api/events.ts:315-320`) and `getConsoleEvents` (`:430-437`). The first is documented as deliberate, and both already degrade to empty.
- Validation of own-storage reads: the scrubber state in `pages/Timeline.tsx:104`, the legacy log lines in `lib/log-file/migrate.ts:31`, the refresh-token map in `stores/auth.ts:155`. The app wrote all three.
- A change to the order of steps in `deleteProfile` (`stores/profile.ts:322-371`). The password goes before the profile row, so a throw in between would leave a profile with no password, but the steps in between are synchronous store calls and two dynamic imports, and the recovery is to type the password again.
- A rewrite of the roughly 40 `error instanceof Error ? error.message : String(error)` sites. Both arms give a usable string for a `DOMException`.
- Arg validation on the Electron `http:request` handler (`app/electron/main.cjs:68`). The only caller is the app's own preload bridge.

## Pillar 12: Security (9.1/10)

Scoring: One confirmed MED (P12-1) and two confirmed LOW (P12-2, P12-6). P12-3, P12-4 and P12-5 are theoretical. This is the first run that assessed the pillar.

Repository `zmNinjaNg`, branch `main`, commit `9c5340457`. Read-only review.

Token and password storage, the log sanitizer, the HTML and link sinks, and the TLS pin flow hold up when read. The six findings below are one secret that outlives its profile, one partial password leak in the credential mask, and four hardening or accuracy gaps. None is HIGH.

How I checked: I read every cited file. For the two sanitizer findings I bundled `app/src/lib/log-sanitizer.ts` with the repo's own esbuild into my scratchpad and ran sample strings through it. Nothing in the repo was written.

### Strengths verified

- The access token stays in memory. `partialize` persists only the refresh token, the expiries, and version fields (`app/src/stores/auth.ts:647`, `useAuthStore`).
- The refresh token never enters the persisted blob. `encryptedAuthStorage.setItem` strips it and writes one map through secure storage (`app/src/stores/auth.ts:178-193`).
- No plaintext fallback. When secure storage throws, the tokens are dropped and the user logs in again (`app/src/stores/auth.ts:197-201`).
- The refresh token travels in a POST body, not a query string (`app/src/api/auth.ts:93`, `refreshToken`).
- Passwords and the assistant API key go to Keychain or Keystore on native (`app/src/lib/security/secureStorage.ts:90`, `setSecureValue`; `app/src/services/profile.ts:10`; `app/src/components/settings/AssistantOllamaSection.tsx:89`).
- Electron stores secrets through the OS keychain (`app/electron/main.cjs:143-158`, `secure:encrypt` and `secure:decrypt`), with type checks on every input and tests at `app/electron/__tests__/main.test.ts:311-365`.
- The web obfuscation path says what it is. The file header and the Settings text both state that the key sits next to the ciphertext (`app/src/lib/security/crypto.ts:7-13`, `app/src/lib/security/secureStorage.ts:316`).
- Every log sink gets sanitized input. `formatMessage` sanitizes the message, the context, and the args before the console, the store, and the saved log see them (`app/src/lib/logger.ts:249-251`). The stack trace is sanitized too (`app/src/lib/logger.ts:321`).
- The sanitizer redacts passwords outright and shortens tokens to five characters (`app/src/lib/log-sanitizer.ts:77`, `FULL_REDACT_KEYS`; `:93`, `redactToken`). My run confirmed it on an `https` URL with `?token=`, a legacy `?auth=` hash, a percent-encoded URL, an `Authorization` header object, and an `rtsp://user:pass@` path.
- The HTTP client logs form bodies as objects so `pass` is matched by key (`app/src/lib/http.ts:107-114`).
- Gates back the logging and HTTP contracts: no `console.` outside the logger (`app/src/tests/agents-contracts.test.ts:436`), no raw `fetch` or `axios` (`:458`), and a `// log-safe:` reason on every native log of a URL or raw error (`:793`).
- Android PiP logs an error code and a query-stripped message, never the stream URL (`app/android/app/src/main/java/com/zoneminder/zmNinjaNG/PipActivity.java:56`, `:103`).
- No HTML injection sink. The only `innerHTML` writes are an empty string or a static SVG (`app/src/contexts/PipContext.tsx:76`, `app/src/hooks/useGo2RTCStream.ts:316`, `app/src/components/events/Mp4EventPlayer.tsx:540`). There is no `dangerouslySetInnerHTML`, `eval`, or `new Function` in `app/src`.
- Links from outside the app pass a scheme allowlist that strips control characters first (`app/src/lib/safe-url.ts:16`, `isSafeLinkHref`), used at `app/src/lib/markdown.tsx:47` and `app/src/pages/DeveloperNotice.tsx:135`.
- The assistant cannot change anything on a server. `TOOLS` holds only the read-only tools, and no mutating API is imported (`app/src/lib/assistant/tools.ts:29`).
- Electron runs with `contextIsolation: true` and `nodeIntegration: false` (`app/electron/main.cjs:199-200`), and TLS trust starts off (`:62`).
- Electron validates the one renderer input that reaches a command-line switch (`app/electron/main.cjs:27`, `validStreamHosts`), tested at `app/electron/__tests__/main.test.ts:466`.
- Native TLS accepts a certificate that is system-valid or matches the pin for that host, so a pin does not weaken other hosts (`app/ios/App/App/SSLTrustPlugin.swift:363`; `app/android/app/src/main/java/com/zoneminder/zmNinjaNG/SSLTrustPlugin.java:278-302`).
- A changed certificate is detected and shown to the user instead of being re-pinned silently (`app/src/components/settings/NetworkSection.tsx:127-128`, `app/src/hooks/useCertTrustPrompt.ts:56`).
- Deleting a profile removes its password, session, auth slice, refresh token, query cache, and TLS trust (`app/src/stores/profile.ts:330`, `:348-349`, `:368`, `:393`). P12-1 is the one item it misses.
- The Capacitor webview cannot navigate off the app origin. No `allowNavigation` is set (`app/capacitor.config.ts:22-26`).
- Android exports only the launcher activity. `PipActivity` and the `FileProvider` are `exported="false"` (`app/android/app/src/main/AndroidManifest.xml:43`, `:50`).
- Download file names are reduced to `[a-zA-Z0-9-_]` before they reach `Filesystem.writeFile` (`app/src/services/download.ts:49`, `sanitizeFilename`).
- The dev proxy binds to `127.0.0.1` and skips TLS checks only behind `ZM_PROXY_INSECURE=1` (`app/proxy-server.js:131`, `:11`).
- The kiosk PIN is salted and hashed, kept in secure storage, and has an attempt cooldown (`app/src/lib/kioskPin.ts:15`, `app/src/stores/kioskStore.ts:61-64`).
- No signing key or `.env` is tracked. `git ls-files` shows only `.env.example` and the two Firebase client config files.

### Findings

#### P12-1 The assistant API key survives deletion of its profile

- **Severity:** MED, confirmed.
- **Site:** `app/src/stores/profile.ts:322` (`deleteProfile`) and `:404` (`deleteAllProfiles`). The key is written at `app/src/components/settings/AssistantOllamaSection.tsx:89` under `ASSISTANT.apiKeyStoragePrefix` (`app/src/lib/zmninja-ng-constants.ts:1254`).
- **What is wrong:** Both delete paths call `ProfileService.deletePassword(id)` and nothing else in secure storage. The only `removeSecureValue` for the `assistant-api-key-<profileId>` entry is the Clear button (`AssistantOllamaSection.tsx:106`), which needs the profile to still exist. `clearSecureStorage` has no caller outside tests.
- **Why it matters:** A bearer key for an OpenAI-compatible endpoint stays in Keychain, Keystore, or (web and Electron fallback) obfuscated localStorage after the user deleted the profile. The app then has no screen that can remove it. An iOS Keychain entry also outlasts an app uninstall.
- **Fix:** Remove the key in both delete paths next to `deletePassword`. `ProfileService.deletePassword` (`app/src/services/profile.ts:34`) is the pattern: one `removeSecureValue` in a try/catch that logs at WARN. Put the key name in one helper so `AssistantOllamaSection.tsx:38` (`apiKeyStorageKey`), `AskPanel.tsx:444` and `:505`, and `useOllamaHealth.ts:47` stop building the string four ways.
- **Verification:** New test in `app/src/stores/__tests__/profile.test.ts` (or the file that covers `deleteProfile`): store a key with the fake secure storage (`app/src/tests/fake-secure-storage.ts`), delete the profile, assert `getSecureValue` returns null. Same for `deleteAllProfiles`. Prove it red first (P2).
- **Effort:** S (2 delete sites, 4 key-name sites).
- **Risk:** Low. The delete path already tolerates a missing secure-storage key.
- **Contracts:** I2, P2, Auth tokens, Settings.

#### P12-2 The credential mask leaks the tail of a password that contains `@`

- **Severity:** LOW, confirmed.
- **Site:** `app/src/lib/security/url-credentials.ts:23` (`URL_CREDENTIAL_RE`), used by `sanitizeString` and `sanitizeLogMessage` (`app/src/lib/log-sanitizer.ts:250`, `:357`) and by the monitor settings dialog (`app/src/components/monitor-detail/MonitorSettingsDialog.tsx:82`).
- **What is wrong:** The password group is `[^\s/@]*`, so it stops at the first `@`. My run of the bundled sanitizer on `rtsp://admin:p@ssw0rd@10.0.0.5/live` returned `rtsp://admin:[REDACTED]@ssw0rd@10.0.0.5/live`.
- **Why it matters:** Camera passwords with an unencoded `@` are common in ZoneMinder `Path` values, because ffmpeg splits on the last `@`. Everything after the first `@` reaches the saved log and shows in the masked Source Path field. Users paste those logs into GitHub issues.
- **Fix:** Let the password group take `@` and backtrack to the last one before the first `/`: `([^\s/]*)@`. I ran that pattern against the cases in `url-credentials.test.ts` (two URLs in one string, `?mail=a:b@c.com`, `user@host` with no password, `host:8080/path?x=a@b`) and each kept its current result. `restoreUrlCredentials` (`:53`) reads the same regex, so the round trip stays consistent.
- **Verification:** Add the `p@ssw0rd` case to `app/src/lib/security/__tests__/url-credentials.test.ts` and one to `app/src/lib/__tests__/log-sanitizer.test.ts`. Both fail on the current regex. Add a round-trip case for `restoreUrlCredentials`. Add `http://u:p@h?next=a@b` as well: with no `/` after the host, `([^\s/]*)@` runs to the query's `@` and swallows the host, so the fix needs a stop at `?` and `#` too (`([^\s/?#]*)@`) or this case fails.
- **Effort:** S (1 regex).
- **Risk:** Low. The username group still excludes `/`, `@`, and `:`, which is what keeps a query-string `@` from matching. The one regression found is the query-without-path case under Verification.
- **Contracts:** Logging, I1, P2.

#### P12-3 Message-position redaction covers only `http(s)` URLs

- **Severity:** LOW, theoretical. No current call site leaks.
- **Site:** `app/src/lib/log-sanitizer.ts:348-363` (`sanitizeLogMessage`) and `:326-328` (`sanitizeObject`).
- **What is wrong:** The first argument of every log call gets userinfo masking, JSON-pair redaction, and a pass over `https?://` URLs. My run showed three shapes that pass through unchanged in that position: a `wss://…?token=` URL, a bare query string such as `nph-zms?mode=jpeg&token=…`, and `Authorization: Bearer …`. The same strings passed as an argument are redacted, because `sanitizeString` has a form-data branch the message path lacks. Separately, a sensitive key whose value is an array or a map (`{ tokens: [...] }`, `{ refreshTokens: { p1: … } }`) is treated as a container and its string members come out whole.
- **Why it matters:** The contract says no token reaches a log. Today that holds because all 37 interpolated log messages I listed carry `http` URLs or ids. The first go2rtc or event-server line that interpolates a `ws` URL into the message breaks it with no gate to notice.
- **Fix:** In `sanitizeLogMessage`, add one regex pass that redacts `[?&]<sensitive key>=<value>` anywhere in the string, built from `SENSITIVE_KEYS` the way `sanitizeString` already builds its test (`:269-271`). In `sanitizeObject`, when the key is sensitive and the value is an array or plain object of strings, redact the leaves.
- **Verification:** Three red tests in `app/src/lib/__tests__/log-sanitizer.test.ts`: a `wss` URL in the message, a bare query string in the message, and `{ tokens: ['…'] }`.
- **Effort:** S (1 file).
- **Risk:** Low to medium. A broad `key=value` pass can over-redact prose such as `auth=disabled`. Keep it to values after `?` or `&`.
- **Contracts:** Logging, P2.

#### P12-4 The Electron shell has no navigation guard and an open-scheme HTTP bridge

- **Note:** P7-4 carries the fix for parts a) and b). This finding keeps parts c) and d).
- **Severity:** LOW, theoretical. Each item needs a crafted link or a compromised renderer first.
- **Site:** `app/electron/main.cjs:266-272` (`setWindowOpenHandler`), `:68-78` (`http:request`), `:197-203` (`webPreferences`), and `app/electron-builder.json`.
- **What is wrong:** a) The window-open handler returns `{ action: 'allow' }` for every URL that is not `http(s)`, so a `file:`, relative, or `mailto:` target opens a second in-app window that inherits the preload. b) There is no `will-navigate` handler, so the main window can be navigated to a remote page that then holds `electronHttp`, `electronSecure`, and `electronSsl`. c) `http:request` passes `req.url` to `net.fetch` with no scheme check, and `net.fetch` reads `file:` URLs. d) `electron-builder.json` sets no `electronFuses`, so `ELECTRON_RUN_AS_NODE` and `--inspect` still work on the packaged app. Through `--inspect`, code can run inside the app and ask the OS keychain for the stored password. The `ELECTRON_RUN_AS_NODE` route is weaker than it sounds: `safeStorage` is not available in a plain node run.
- **Why it matters:** `webSecurity: false` (`:202`) already removes the same-origin barrier, so these guards are the remaining layer between one bad link and a page that can make credentialed LAN requests or decrypt stored secrets.
- **Fix:** a) Deny every window open, and call `shell.openExternal` only for `http:`, `https:`, and `mailto:`. b) Add `will-navigate` that calls `preventDefault()` unless the target is `DEV_SERVER_URL` or the packaged `index.html`. c) Reject a `url` whose scheme is not `http:` or `https:` and return the existing structured error envelope. `validStreamHosts` (`:27`) is the in-repo pattern for validating renderer input in main. d) Add `electronFuses` (`runAsNode: false`, `enableNodeCliInspectArguments: false`, `enableNodeOptionsEnvironmentVariable: false`) to `electron-builder.json`. electron-builder 26 reads that key, so no new dependency.
- **Verification:** New tests in `app/electron/__tests__/main.test.ts`, red first: a `file:` window open is denied and not sent to `shell.openExternal`; `will-navigate` to `https://example.com` is prevented; `http:request` with a `file:` URL returns `ok: false` and never calls `net.fetch`. The fuses get an assertion in `app/electron/__tests__/electron-builder-config.test.ts`. Then one manual pass on a packaged build: the Help link (`SidebarContent.tsx:50`) and a developer-notice link still open the system browser.
- **Effort:** M (4 sites, 2 test files, 1 manual pass).
- **Risk:** Medium for the fuses, since a wrong fuse stops the packaged app from starting and CI does not launch it. Low for the rest.
- **Contracts:** I1, I3, Native, HTTP, P2.

#### P12-5 Unused `getConfigs` would log `ZM_AUTH_HASH_SECRET` if it gained a caller

- **Severity:** LOW, theoretical.
- **Site:** `app/src/api/server.ts:319` (`getConfigs`); `app/src/lib/log-sanitizer.ts:57-71` (`WHITELIST_KEYS`).
- **What is wrong:** `getConfigs` fetches `/configs.json` whole and has no caller in `app/src`. The HTTP client logs every response body at DEBUG (`app/src/lib/http.ts:173-193`). The sanitizer matches on key names, and a config row is `{ Name, Value }`. My run on `{ Config: { Name: 'ZM_AUTH_HASH_SECRET', Value: '…' } }` returned it unchanged.
- **Why it matters:** That value signs ZoneMinder's auth hashes and tokens. One call to this function with HTTP logging on would put it in the saved log.
- **Fix:** Delete `getConfigs` (C2, dead code). The per-name fetches the app does use (`ZM_PATH_ZMS`, `ZM_GO2RTC_PATH`, `ZM_MIN_STREAMING_PORT`) return nothing secret. If a whole-table fetch is ever needed, pass `suppressLog` (`http.ts:60`).
- **Verification:** `npm run gates` (tsc proves nothing imports it). No new test.
- **Effort:** S (1 function, plus `ConfigsResponseSchema` and the `ConfigsResponse` type at `app/src/api/types.ts:471` and `:477`, which nothing else uses).
- **Risk:** None found.
- **Contracts:** C2, Logging.

#### P12-6 Comments in the TLS code state a guarantee the code does not give

- **Severity:** LOW, confirmed. Comment accuracy only; the behavior is the deliberate one.
- **Site:** `app/ios/App/App/SSLTrustPlugin.swift:29-30`; `app/android/app/src/main/java/com/zoneminder/zmNinjaNG/SSLTrustPlugin.java:67-68` and `:106-107`; `app/electron/main.cjs:59-61`.
- **What is wrong:** The Swift comment says the WebView delegate "never accepts without validation", and the Java comments say `onReceivedSslError` "never calls proceed() without validation". Both handlers accept any certificate for a host with no pin (`SSLTrustPlugin.swift:243-245`, `SSLTrustPlugin.java:370-374`), which is the trust-on-first-use rule the Native contract records. The Electron comment points at `src/lib/ssl-trust.ts applySSLTrustSetting`; the file is `src/lib/security/ssl-trust.ts` and the function is `applyTrustedCertificates`.
- **Why it matters:** The next person to touch this code reads a stricter rule than the one in force, and may build on it.
- **Fix:** Reword the three comments to say what the handlers do: a pinned host needs its pin, an unpinned host is accepted while trust is on. Fix the Electron path and name.
- **Verification:** None beyond review. The tamper gate may flag the native files; that is expected for a comment-only diff.
- **Effort:** S (3 files, comments only).
- **Risk:** None.
- **Contracts:** Native, P10.

### Path to 10/10

Worth it:

- P12-1. It is the only finding where a secret is kept against the user's stated intent, and the fix is two calls.
- P12-2. One regex, and it closes a leak that reaches pasted logs.
- P12-4 a) to c). Three small guards with unit tests in a file that already mocks `ipcMain` and `BrowserWindow`.
- P12-5. A deletion.
- P12-6. Comment edits, best folded into the next change that touches those files.
- P12-3. Cheap, and it turns "no call site leaks today" into something the sanitizer enforces.

Not worth it:

- P12-4 d) on its own schedule. The fuses protect against code already running as the user on the desktop, and a bad fuse breaks launch with no CI to catch it. Do it only together with a packaged-build smoke step.
- A Content Security Policy. `app/index.html` has none, but the app loads images, MJPEG, and WebSockets from hosts the user types at runtime, so a policy would need `img-src *` and `connect-src *` and would add little over the absence of HTML sinks.
- Removing `webSecurity: false` in Electron. Canvas snapshots and cross-origin streams from a server without CORS headers depend on it (`main.cjs:170-172`, `:201-202`).
- A slow hash for the kiosk PIN. It is one SHA-256 over a short PIN (`kioskPin.ts:15`), but the PIN is a screen lock on a device the attacker already holds, and the stored hash sits in the same secure storage as the server password.
- `android:allowBackup="false"`. Secrets live in Keystore-encrypted storage whose key does not leave the device, and the rest of the backup is profile URLs and settings users expect to restore.
- Redacting user names. `auth.ts:337` logs `Login attempt for user: <name>`; the name is not a secret and the line is useful in support logs.
- Scoping accept-any to profile hosts. That reverses a recorded maintainer decision (see section 4).

## Pillar 13: Instruction system overhead (8.6/10)

Scoring: Seven confirmed LOW. P13-1 is listed as P9-12 and P13-3 as P9-4.

Repo `/Users/arjun/fiddle/zmNinjaNg`, branch `main`, commit `9c5340457`. Read only. Numbers used below, all measured on this checkout:

- Always-loaded text: `AGENTS.md` 1020 words + `AGENTS.project.md` 1987 + `CLAUDE.md` 14 = 3021. The playbooks under `agents/` hold 12,208 words and load on demand.
- Local ESLint passes (`/usr/bin/time -p`, one run each): `eslint.a11y.config.js` 5.77s, `eslint.correctness.config.js` 13.89s, `scripts/lint-ratchet.mjs` 16.17s.
- Run ledger (`sh scripts/run-ledger.sh summary`): `28 runs since the start`, 27 of them stop-gate blocks, dated 2026-12-17 to 2026-12-19.
- CI, last 100 `ci.yml` runs (2026-09-23 to 2026-12-19): 92 success, 5 failure, 3 cancelled. `pr-gates.yml`, 29 runs since 2026-12-17: 3 failures (`pr-acceptance` once, `tamper` twice). `tamper.yml`: 1 run, `startup_failure`.

### Strengths verified

- The contract prose cannot drift from the code silently. `app/src/tests/agents-contracts.test.ts:74` (`every symbol and path named in Path/Gate lines exists`) resolves every backticked token on a `Path:` or `Gate:` line against the tree.
- The Never clauses a grep can settle are gated, 18 tests at `agents-contracts.test.ts:419-678`. The header at `:410-414` records that eleven contracts once cited this file while it only parsed prose, and that the rest "now say `Gate: review.` and mean it". The Polling gate checks its own regex on three fixtures before it scans (`:580-582`).
- The stop gate runs once per content, not once per stop. `scripts/stop-gate.sh:88-100` hashes the changed files into `gap-trap-green` and passes at once on a match. The ledger shows it blocks real things: `error TS2554` in `useBulkDeleteEvents.test.tsx`, `[A23] Aggregation: entity paths come from eventPath and monitorPath`, and the two quality ratchets.
- One counter feeds both the quality ratchet test and its `--update` script. `app/src/tests/quality-ratchet.test.ts:9-15` imports `currentCounts` from `app/scripts/quality-ratchet.mjs`, so the test and the baseline writer cannot disagree.
- `AGENTS.md` stays portable by gate (`agents-contracts.test.ts:118`), cited commit hashes must resolve (`:220`), and knowledge files may hold no IP or email (`:238`).
- An earlier duplicate was already removed: the `lint` job dropped its advisory `npm run lint` step because the ratchet "runs the same ESLint pass" (`.github/workflows/ci.yml:63-67`).
- The tamper gate has two recorded catches. On 2026-12-17 the `tamper` job failed on `gap-trap/refine-2026-12-17` and `gap-trap/update-2026-12-17`, both of which changed gate files.

### Findings

#### P13-2 `lint:a11y` and `lint:correctness` repeat what `lint:ratchet` already blocks

- **Severity:** LOW, confirmed by config (I did not add a scratch violation; this review is read only)
- **Site:** `app/eslint.config.js:22,24` (extends `reactHooks.configs.flat.recommended` and `jsxA11y.flatConfigs.recommended`); `app/scripts/lint-ratchet.mjs:77` (`const allowed = baseline[rule] ?? 0;`); `app/.lint-baseline.json` (no `jsx-a11y/*`, `react-hooks/purity` or `react-hooks/immutability` key); `.husky/pre-commit:12,19,25`; `app/package.json:24` (`gates`); `.github/workflows/ci.yml:80-133` (jobs `lint-a11y`, `lint-react-correctness`).
- **What is wrong:** The full config already runs every rule the two narrow configs run. `npx eslint --print-config src/App.tsx` gives `"react-hooks/purity":[2]`, `"react-hooks/immutability":[2]` and `"jsx-a11y/alt-text":[2]`. Those rules have no baseline entry, so the ratchet allows zero of each and fails on the first one. `npm run gates` therefore makes three full ESLint passes where one decides the same thing, CI installs dependencies in two extra jobs, and pre-commit makes two passes plus an advisory `lint-staged` pass. Three comments describe a state that no longer holds: `lint-ratchet.mjs:23` says `Runs in CI only` while `gates:fast` runs it in the stop hook; `.husky/pre-commit:5-12` and `ci.yml:63` call lint "advisory".
- **Why it matters:** `npm run gates` pays about 20 seconds (5.77s + 13.89s) for two passes that the 16.17s ratchet pass covers, and each PR pays two `npm ci` jobs. Pre-commit runs the two narrow passes but not the ratchet, so swapping them for the ratchet saves about 4 seconds per commit, not 20. The ledger shows the ratchet is the lint gate that fires in practice: 6 of the 27 stop blocks end in the ratchet's message.
- **Fix:** Keep `lint:ratchet` as the one lint gate. In `.husky/pre-commit`, replace the three ESLint lines with `npm run lint:ratchet`. P9-4 also rewrites this hook (run `gates:fast`, or reword the claim); decide the hook design once and do both in one edit. Drop the two entries from `gates`, delete the two CI jobs and the two config files, and remove `lint-a11y` and `lint-react-correctness` from the required checks. So that I3 still has a named floor, add a check in `lint-ratchet.mjs` that the baseline holds no `jsx-a11y/` key and neither React Compiler key; the script already has this shape in its slack check at `lint-ratchet.mjs:97-108`. Update `AGENTS.project.md:157` and the I3 gate line at `AGENTS.md:25` through the protocol.
- **Verification:** Before the change, add `<img src="x" />` to a scratch component and run `npm run lint:ratchet`; it must print `jsx-a11y/alt-text: 0 allowed, 1 found (+1)`. Prove the new floor check red by adding `"jsx-a11y/alt-text": 1` to a scratch baseline. Remove both in the same commit.
- **Effort:** M (hook, `package.json`, `ci.yml`, two configs, two instruction lines, branch protection)
- **Risk:** Low. The change touches protected paths, so it needs the `gate-change-approved` label from the maintainer, which depends on P9-12.
- **Contracts:** I3, C7, P3, M3

#### P13-4 Two gates assert that the auth store does not import the session registry

- **Severity:** LOW, confirmed
- **Site:** `app/src/tests/agents-contracts.test.ts:732-737` (`stores/auth.ts never statically imports services/sessions.ts`); `app/src/tests/no-circular-deps.test.ts:101` (`has no circular dependencies under app/src`); `AGENTS.project.md:47` (Sessions Never, last clause).
- **What is wrong:** `app/src/services/sessions.ts:20` imports `../api/store-gates`, and `app/src/api/store-gates.ts:11` imports `../stores/auth`. A static import of `services/sessions` in `stores/auth.ts` closes that loop, and the cycle walker reports it with the path. The narrower test's own comment says so: `a static import here would reintroduce it`.
- **Why it matters:** One invariant fails two tests and costs 17 words of always-loaded contract text. It is small, but it is the exact overlap this pillar scores.
- **Fix:** Delete the test at `:732-737`. Shorten the Sessions Never clause to drop the import sentence; the Service boundary contract already names `no-circular-deps.test.ts` as its gate. `no-circular-deps.test.ts` is the gate that survives.
- **Verification:** On a scratch branch add `import { getSession } from '../services/sessions';` to `stores/auth.ts` and run `npx vitest run src/tests/no-circular-deps.test.ts`; it must fail with the `services/sessions.ts > api/store-gates.ts > stores/auth.ts` path.
- **Effort:** S (one test, one clause)
- **Risk:** Low. A type-only import would no longer fail, and it forms no runtime cycle.
- **Contracts:** Sessions, Service boundary, M3

#### P13-5 Gate messages and about 50 source comments cite rule numbers that no longer exist

- **Severity:** LOW, confirmed
- **Site:** `app/src/tests/no-circular-deps.test.ts:2,103` (`AGENTS.md rule 28`); `app/src/tests/dependency-classification.test.ts:2` (`AGENTS.md rule 37`); 57 lines under `app/src` match `\brules? [0-9]{1,2}\b` (50 outside `app/src/tests`, 7 in the gate files themselves), for example `app/src/components/assistant/useAssistantHost.ts:6` (`rule 31`) and `app/src/lib/assistant/display.ts:4` (`rule 12`).
- **What is wrong:** `AGENTS.md` now identifies rules as I, P, C and M with a number. The ID gate at `agents-contracts.test.ts:919-936` reads `docs/developer-guide/*.rst` only, so the old numbers survive in code and in two failure messages.
- **Why it matters:** When the cycle gate fails, its message sends the agent to `AGENTS.md rule 28`, which is not there.
- **Fix:** Change the two gate messages to name the contract (`Service boundary`, and C1 for the dependency one). Leave the 50 non-test comments unless a file is already open for another reason; a sweep is churn for no prevented breakage.
- **Verification:** `grep -rn "rule [0-9][0-9]" app/src/tests` returns nothing.
- **Effort:** S (two files)
- **Risk:** None.
- **Contracts:** M4, Service boundary, C1

#### P13-6 Two contracts carry narrative that belongs in the domain playbook

- **Severity:** LOW, confirmed
- **Site:** `AGENTS.project.md:8-12` (Settings, 186 words, the longest contract); `AGENTS.project.md:98-102` (Scroll cue, 104 words); `app/src/tests/agents-contracts.test.ts:153-154` (`The files sit at ~2100`).
- **What is wrong:** The always-loaded files grew from about 2100 words on 2026-08-30 to 3021. The Settings Never clause tells the story of the merge loop ("loops every `useShallow` reader of the merge ... as soon as a key is added to that object; cache the repair by the persisted object's identity"), which M5 assigns to `agents/project/domain-context.md`; that file has no entry for it. The Scroll cue contract came in with the feature (#567, #568), `git log -- app/src/components/ui/more-below-cue.tsx` shows two commits and no fix chain, and `domain-context.md` records no incident. Three gates already cover it. The budget comment still describes the size as about 2100.
- **Why it matters:** The test comment at `:150-151` gives the reason itself: "instruction-following degrades with rule count, not file size". These two entries cost 285 words in every session.
- **Fix:** Move the loop narrative to a `domain-context.md` bullet with its commits and leave the rule and the gate in the contract. Cut Scroll cue to its Path, one Never clause and its Gate line. The Auth tokens pair is the pattern: the contract holds the rule (`AGENTS.project.md`, Auth tokens) and `domain-context.md:237-243` holds "Incidents behind them". Correct the `~2100` comment to the real count.
- **Verification:** `agents-contracts.test.ts:74` still passes (every named symbol and path exists), and `wc -w AGENTS.project.md` falls by about 150.
- **Effort:** S (two contracts, one playbook bullet, one comment)
- **Risk:** Low. No rule or gate is removed.
- **Contracts:** Settings, Scroll cue, M3, M5

#### P13-7 M4 has no gate, and the testing playbook restates always-loaded rules

- **Severity:** LOW, confirmed
- **Site:** `AGENTS.md:97` (M4); `AGENTS.project.md:140` against `agents/project/testing.md:100`; `AGENTS.project.md:138` against `testing.md:63`; `AGENTS.md` P2 against `testing.md:14-17`.
- **What is wrong:** M4 says other docs "link to rule IDs and never copy the text", and names no gate. `Only one npm run test:e2e per working tree` appears again as `Never run two web e2e suites in one checkout`. The `data-testid` rule and the proven-red rule appear in both places.
- **Why it matters:** A rule edited in one place leaves a stale second copy. The audit that M1 cites found every rule with no gate violated, and M4 is one of them.
- **Fix:** Delete `AGENTS.project.md:140`; `testing.md:100` states the rule with its reason, and the playbook table already sends e2e work there. Do not add a duplicate-text detector; say in M4 that its gate is review.
- **Verification:** The docs gates in `GT_DOCS_GATES_CMD` pass. (An earlier draft also merged a "shallow" rule written twice in `testing.md`; it is written once, at `:31`, and `:142-150` is the separate store-subscription regression section, so that merge is dropped.)
- **Effort:** S (two files)
- **Risk:** Low.
- **Contracts:** M4, M1, M3

#### P13-8 The run ledger records an unusable line for 8 of 27 stop blocks

- **Severity:** LOW, confirmed
- **Site:** `scripts/stop-gate.sh:128` (`grep -m 1 -E 'FAIL|not ok|error TS|^E  |Error:' || ... tail -n 1`); `app/scripts/lint-ratchet.mjs:110-118`.
- **What is wrong:** When no line matches the pattern, the ledger stores the last line of output. Six entries read `gate: deliberately and say why in the commit message.`, the last line of a red lint ratchet. Two read `gate:   isConnectionError: false`, which is vitest log noise, not ratchet output; the same fallback stored it. None names the rule or the test.
- **Why it matters:** The ledger exists so that refine can see which gates catch what (`scripts/run-ledger.sh:4-6`). For 30% of the blocks it cannot tell.
- **Fix:** `stop-gate.sh` is a gap-trap reference script that the config says to leave as it came, so change the repo's own script: make the first line that `lint-ratchet.mjs` prints on a regression start with `FAIL lint ratchet:` and carry the rule and counts. `vitest` output already has this shape (` FAIL  src/tests/quality-ratchet.test.ts > ...`).
- **Verification:** Add a case to `scripts/__tests__` that feeds the ratchet's regression output through the same `grep -m 1 -E` pattern and expects the rule name. It fails on today's output.
- **Effort:** S (one script, one test)
- **Risk:** Low. The script is a protected path and needs the approval label.
- **Contracts:** M2, C7

#### P13-9 One project rule has a gate it does not name, and one gate names a contract that does not exist

- **Severity:** LOW, confirmed
- **Site:** `AGENTS.project.md:144` (`Do not commit incidental native build-number bumps.`); `.husky/commit-msg:1`; `.github/workflows/ci.yml:20` (`native-version-guard`, a required check); `app/src/tests/agents-contracts.test.ts:627` (`Error handling: abort checks go through isAbortError`).
- **What is wrong:** `grep -n "check-native-version-bump\|native-version-guard" AGENTS.md AGENTS.project.md agents/*/*.md` returns nothing, so the rule reads as unenforced while a hook and a CI job enforce it. In the other direction, `isAbortError` and "Error handling" appear in no contract or playbook, so that gate's failure points at prose that is not there.
- **Why it matters:** The rule format says a rule a script could check but names no gate "is a defect here". An agent that trusts gated rules more than unenforced ones misjudges both.
- **Fix:** Append `Gate: scripts/check-native-version-bump.mjs (commit-msg hook, native-version-guard job).` to line 144, in the form the Project rules already use at `AGENTS.project.md:139`. Rename the test to say what it checks without a contract name.
- **Verification:** The docs gates pass; no new test.
- **Effort:** S (one line, one test title)
- **Risk:** None.
- **Contracts:** M1, M3

### Path to 10/10

Worth it:

- P9-12. A required check that never reports blocks or weakens every other gate.
- P13-2 with P9-4. One ESLint pass in place of three, two CI jobs and two config files removed, and the hook becomes a real lint gate.
- P13-4. One duplicate test and one clause deleted.
- P13-6. About 150 words leave every session with no rule lost.
- P13-9 and the two gate messages in P13-5. Seven lines in total.
- P13-8. The ledger is the evidence for the next review of this pillar.

Not worth it:

- A sweep of the 50 non-test `rule NN` comments in `app/src`. No gate reads them and no breakage follows from them.
- A gate for M4 that detects copied text. Review catches the few cases; a detector would need tuning.
- Gates for the project rules on 320px labels, `min-w-0` with `truncate`, and the GitHub attribution footer (`AGENTS.project.md:142-143,145`). Each is a heuristic over class strings or comment bodies.
- A gate for the Query UI states contract. `ErrorBanner` has 19 non-test uses in 17 files, and the two raw `error.message` renders I found (`app/src/components/RouteErrorBoundary.tsx:71`, `app/src/components/BackgroundTaskDrawer.tsx:137`) are not query states.
- A split of the `proven-red` CI job into three (`ci.yml:184-226` runs `test:scripts`, the mutation smoke and proven-red). The job name misleads when the script tests fail, but three jobs cost three installs.
- Removal of `the deleted singleton stays deleted` (`agents-contracts.test.ts:707`). `tsc` already rejects a call to a deleted function, but the test is four lines.
- Shorter copies of the native gate narratives. `agents/project/native.md:10,11,14` and the test comments at `agents-contracts.test.ts:487-494,740-748` say the same thing, but the playbook loads on demand.

## Non-findings

Things that look wrong and must stay. Each entry names the playbook line, contract or code comment that records the decision. The executor does not "fix" any of these.

### Pillar 1: Code clarity

- The error overlay in `LiveMonitorPlayer` is a direct `status.state` check and is not a member of `PlayerViewState`. The doc comment at `components/monitors/LiveMonitorPlayer.tsx:99-101` gives the reason (the overlay does not unmount the content layer), and `agents/project/domain-context.md:161` records the union as the carrier of `awaiting-frame` and `no-video`.
- `useEventFilters` calls `setShownSource`, `setShownProfileId`, and `show(...)` while rendering. It looks like a state write in render. The comment above it names React's "adjusting state when a prop changes" pattern and cites refs #556.
- The suspend effect at `components/events/ZmsEventPlayer.tsx:504-524` disables `react-hooks/exhaustive-deps` and lists only `suspended`. The comment at `:501-502` says `isPlaying` and `sendCommand` are read without being dependencies so that a normal play or pause does not re-run it.
- `showMjpegImg` depends on `mjpegStream.imgRef` and not on `mjpegStream` (`components/monitors/LiveMonitorPlayer.tsx:616-620`). The comment at `:608-615` explains the error loop the wider dependency caused.
- `hooks/useLiveActivityAllMode.ts:180` and `pages/LiveActivity.tsx:163` rebuild a Map in a selector. Both carry a `ponytail:` comment, so they are deliberate.
- Timeline keeps bare monitor ids in All mode (`hooks/useTimelineFilters.ts:50-52`, "the accepted v1 scope"), with the `ponytail:` note at `hooks/useScopedTimelineEvents.ts:11`.
- `pages/Timeline.tsx:450` closes an inline function call, but it is in a `const` assignment above the `return`, not in JSX.
- The long comment blocks in `LiveMonitorPlayer.tsx` (261 comment lines in 869) record failures that `agents/project/domain-context.md:152-163` also lists (blank MJPEG on occluded windows, visibility gated on `load`). They stay.

### Pillar 2: DRY and reuse

- N1. `components/monitors/ZmsProbeBanner.tsx:27` renders per-profile `ErrorBanner` rows with no retry button and is not a fifth copy of P2-1. It reports a probe result, not a failed query, and has nothing to refetch (file header, refs #603).
- N2. Montage keeps a single-mode cold-start error wall (`pages/Montage.tsx:640-648`) apart from the all-mode strips. The comment at `:634-639` records that as deliberate: one failed server must not hide the other servers' tiles, and single mode keeps the old wall.
- N3. The Events loading skeleton is not a candidate for a generic "pending returns skeleton" wrapper. `agents/project/domain-context.md:334-338`: "A changed query key arrives pending with no rows. If the page then returns its skeleton, open popovers and focused fields unmount... hold the last page yourself, as `useScopedEvents` does."
- N4. `MonitorDetail` and `EventDetail` stay two components on unkeyed routes. `agents/project/domain-context.md:351-357`: "Keying the route instead would remount the player and mint a fresh connkey on every step." Per-visit state resets from an effect on the id.
- N5. EventListView and Logs render every row and share no virtualized list component. `agents/project/domain-context.md:345-347`: virtualization with `@tanstack/react-virtual` "failed twice (blank rows, stale text). Do not re-attempt without a materially different approach."
- N6. The montage toolbar hides the group-by-server toggle while a template is applied (`pages/Montage.tsx:705`). The comment at `:683-686` gives the reason (refs #631); P2-2 must keep that condition.
- N7. `components/montage/MontageGridSections.tsx:68-71` joins `"{name}: {message}"` with a template string, not a locale key. The comment marks it as a deliberate match to Monitors; P2-1 keeps the join and moves it to one place.
- N8. The montage's rendered tile list is not reused as "the montage's monitors" by any shared helper, and must not be. `agents/project/domain-context.md:222-225`: "Four fixes came from using the rendered tiles as the montage's monitors."
- N9. `components/RouteErrorBoundary.tsx:71` shows `this.state.error.message`. An error boundary has no query and no status to resolve, and it shows the raw message only under `import.meta.env.DEV`, so production users never see it; it is outside the Query UI states contract's path.

### Pillar 3: Contract and rule adherence

- `app/src/services/notifications.ts:354` opens `new WebSocket(url)`. The HTTP contract forbids raw `fetch` or `axios`; the event server socket is the Notifications contract's own path ("reconnects outside the service's own backoff").
- Access tokens in stream and playback URLs. `domain-context.md:244-249`: "Do not 'fix' it out of stream or playback URLs; every feed and event replay breaks. The Auth tokens contract forbids refresh tokens there, not access tokens."
- `app/src/components/BackgroundTaskDrawer.tsx:137` and `app/src/components/settings/AssistantNativeSection.tsx:138` show a raw `error.message`. The comment at `AssistantNativeSection.tsx:134-137` records the choice: the native rejection message is already OS-localized and is shown as-is (refs #270).
- `app/src/pages/Logs.tsx:411,422` use `default` over `ghost`. `control-consistency.test.ts:27` exempts the segmented control by name: outline on each segment "would draw a box in a box".
- `app/src/pages/Logs.tsx:430` renders `ZM`. It is the product abbreviation, the same in every locale.
- `app/src/components/QRScanner.tsx:137,202` (`'Unknown error'`), `app/src/lib/assistant/agent.ts:430` and `server-scope.ts:186` (`'Tool failed'`). `QRScanner` only tests the string for substrings and then sets a locale key (`:147-149`); the assistant strings go to the model, not the screen.
- `getCurrentSession()` in `useMonitors.ts:64`, `useGroups.ts:84`, `useTimelineData.ts:65`, `Events.tsx:156`, `LiveActivity.tsx:78` and the other single-mode queries. Each is disabled in a group, because `useCurrentProfile` returns a null `currentProfile` for an aggregate. `LiveActivity.tsx:74` labels the block "Single mode: unchanged from before All mode existed".
- `useFreshAccessToken()` with no argument at `app/src/pages/Events.tsx:86` and `app/src/components/NotificationHandler.tsx:102`. `EventListView.tsx:95` and `EventMontageView.tsx:113` replace the token with the owner's when a `profileId` is set, and the toast at `NotificationHandler.tsx:216` builds a thumbnail only when `currentProfile` exists.
- `scope.settings.allModeNotifications` and `allModeBurstSeconds` at `NotificationHandler.tsx:316` and `useNotificationAllModeToasts.tsx:166,172`. The Settings contract makes allMode-prefixed keys "always the aggregate's own bucket".
- Native TLS accepts any certificate when no fingerprint is stored, and trust is global once one profile enables self-signed. The Native contract calls it deliberate, and `domain-context.md:426-428` records the maintainer decision.
- `app/src/lib/native-window-theme.ts:1` imports `SystemBars` statically. It comes from `@capacitor/core`, which the gate excludes at `agents-contracts.test.ts:473`, and `domain-context.md:293-304` says to drive the bars through that core plugin.
- `app/src/tests/no-circular-deps.test.ts:2` cites "AGENTS.md rule 28", a rule number from before the restructure. `out-of-scope.md` declines "Rewriting inert code comments that cite pre-restructure AGENTS.md rule numbers" (refs #285).
- `GO2RTC_FRAME_POLL_MS` and `GO2RTC_LIVENESS_CHECK_MS` in `LiveMonitorPlayer.tsx:429,528`, and the 1000 ms ticks in `AskPanel.tsx:373` and `LiveActivity.tsx:258`. They read a local video element or a clock and send no request; the Polling gate's comment at `agents-contracts.test.ts:555-556` excludes display ticks.
- `lib/security/ssl-trust.ts:104` and `lib/http/electron-stream-hosts.ts:31` import stores dynamically. The Service boundary contract covers `services/`; these are `lib/` modules.

### Pillar 4: Architecture and modularity

- A store that dynamically imports a service (`stores/notifications.ts:742`, `stores/profile.ts:78`). Sanctioned: "When the store later needs a runtime function out of the service, it uses a dynamic `import()` ... which is not a static edge" (`docs/developer-guide/03-state-management-zustand.rst:343-345`).
- `api/store-gates.ts:11-12` importing the auth and settings stores from `api/`. The Sessions contract names it: "wired to the store via `createStoreApiClient` (`app/src/api/store-gates.ts`), the sole caller of `createApiClient`".
- Pre-save probe flows that build clients outside the registry (`services/discovery.ts`, `pages/ProfileForm.tsx`). Sessions contract: "pre-save probe flows ... build clients directly for un-saved profiles".
- The query cache is not cleared on a profile switch. `lib/query/query-keys.ts:11-15` records why, and the Aggregation contract depends on it.
- `removeProfileQueries` and its siblings match with `queryKey.includes(profileId)` instead of a prefix (`stores/query-cache.ts:66-92`). Deliberate: one predicate covers every domain for a deleted profile, and the factory keeps the id at one position.
- AES-GCM in `localStorage` with the salt stored beside it (`lib/security/crypto.ts:8-9`). Playbook: "Web at-rest crypto is obfuscation, not confidentiality" (`agents/project/domain-context.md:242-243`).
- A profile with no credentials is marked authenticated without a login (`services/profile-bootstrap.ts:27-46`). Playbook: "A profile with no stored credentials never logs in" (`agents/project/domain-context.md:258`).
- Native TLS trust applied globally, including in aggregate mode (`services/profile-initialization.ts:236-237`). Playbook: "native TLS trust is deliberately global once any profile enables self-signed" (`agents/project/domain-context.md:427-428`).
- Remaining `ALL_PROFILES_ID` references in the rehydrate migration (`services/profile-initialization.ts:215`). Aggregation contract: allowed for "the rehydrate migration and existing legacy arms", count held by the quality ratchet.
- The third splash-hang failsafe in `App.tsx:182-198`. Its own comment says "Do not remove without restoring equivalent coverage"; P4-1's fix keeps it.
- The hand-written cycle walker instead of a library (`tests/no-circular-deps.test.ts:9-10`), per C1.

### Pillar 5: Test quality and automation trust

- Browser e2e does not run in CI and nothing runs it on a schedule. `agents/project/testing.md`, Platforms: "Nothing runs it on a schedule: CI's job skips (no reachable ZoneMinder) and `make_release.sh` asks". For the record: `app/.e2e-full-pass` on this machine reads `2026-11-22T13:01:48Z`, the 2.11.0 changelog commit is dated 2026-12-19, and 198 commits touched `app/src` in between. The stamp is local, so a full run elsewhere would not show.
- PTZ steps do nothing on the CI server. `agents/project/domain-context.md:378-379`: "Every monitor on the CI test server has `Controllable: 0`, so PTZ is untestable in CI; PTZ verification is manual."
- `workers: 1` everywhere (`app/playwright.config.ts:45`). `testing.md`: "The suite runs serially (`workers: 1`) everywhere, not only in CI."
- No hover-preview scenario. `testing.md`: "Do not add a hover scenario."
- Five events-filter scenarios fail on the demo server. `domain-context.md:435-437`: "bisect-proven pre-existing failures tracked in #342; treat new failures against that baseline, not zero."
- API-derived skips (`if (!(await serverHasEvents())) return;`, `if (!hasPTZ) return;`, `zoneCount === 0`). `testing.md`: "Capability-based e2e skips must derive from API or fixture data".
- `app/tests/features/.wip/` is excluded from runs (`playwright.config.ts:25`) and still counts as step references. `e2e-steps.test.ts` header: "those scenarios are staged, not deleted."
- The server-wide videoed-event count at `app/tests/steps/events.steps.ts:870-871` carries a `ponytail:` comment.
- proven-red skips e2e. `testing.md`: "That script skips e2e, which needs a server, so an e2e scenario is proven red by hand".
- Device suites (Android, iPhone, iPad) are manual. `AGENTS.project.md`, Project rules: "Device e2e (iOS, Android, Tauri) is manual-only; agents never auto-run it."
- The 32 grandfathered sleeps are not a rule breach by themselves. `testing.md`: "The quality ratchet holds the count of sleeps in `app/tests/steps/` and lists the files when it grows."

### Pillar 6: Runtime performance

- The event list and the logs list are not virtualized. `agents/project/domain-context.md:345-347`: virtualization with `@tanstack/react-virtual` "failed twice (blank rows, stale text). Do not re-attempt without a materially different approach."
- A token refresh quits and restarts every live stream (`hooks/useStreamLifecycle.ts:379-449`). `domain-context.md:86-88`: "A live connkey belongs to one profile, host and token. When any of them changes, mint a new key and remount the player."
- `Ondemand` monitors poll snapshots with `mode=jpeg&frames=1`, the expensive request (`hooks/useMonitorStream.ts:136-139`). `domain-context.md:120-121`: "Do not add a user switch that sends `mode=single` to `Ondemand`: it fills fast and then freezes."
- Single-server montage has no position-based stream gating. `domain-context.md:180-183`: the bound is a page, and "Position-based gating was built and removed".
- New-event counts and alarm state use one query per monitor (`hooks/useMonitorNewEvents.ts:4-6`). `domain-context.md:410-413`: the alarm-status endpoint "is single-monitor only (no batch form)", and aggregate surfaces cap and stagger instead.
- `MonitorDetail` and `EventDetail` carry no route `key`, so per-visit state resets from effects. `domain-context.md:355-357`: "Keying the route instead would remount the player and mint a fresh connkey on every step."
- The data-URL MJPEG rendering path exists only for WebKitGTK. `domain-context.md:94-98`: "Do not extend the workaround to other platforms."
- All-mode event paging keeps up to servers times limit events in memory and sorts them on the client. `hooks/useScopedEvents.ts:239-244` carries the `ponytail:` comment with the upgrade path.
- `handleLayoutChange` is an empty function (`components/montage/hooks/useMontageGrid.ts:411-416`). `domain-context.md:202-204` keeps `compactType: 'vertical'`, and the code comment says the grid fires this callback on every render, so persisting there would overwrite the layout.
- The timeline paint effect has no dependency array (`components/timeline/TimelineCanvas.tsx:255-343`). The comment at `:262-267` says this is deliberate: hover, playhead and the now-tick are render state, and only the bitmap reallocation is guarded. No playbook line covers it. P6-1 and P6-5 lower the cost of a paint and keep this design.
- Electron keeps stream-level reconnect on focus instead of background or occlusion process switches. `domain-context.md:152-154`: "tried and reverted".

### Pillar 7: Native platform integration

- TLS accepts any certificate for a host with no stored fingerprint, on both platforms (`SSLTrustPlugin.swift:231-234`, `SSLTrustPlugin.java:288-292`, `:370-375`). Native contract: "native TLS trust-on-first-use accepts any certificate when no fingerprint is stored, and trust is global once any profile enables self-signed (deliberate; see the all-profiles design spec)".
- The iOS WebView delegate cannot trust a self-signed certificate on an `<img>` or WSS subresource (`SSLTrustPlugin.swift:96-105`). native.md: "WKWebView hands server-trust challenges to the navigation delegate for main-frame navigation only."
- The iOS notification extension logs the full tokenized image URL (`NotificationService.swift:46`, `:61`, `:85`). out-of-scope.md: "Redacting the access token from the URLs the iOS notification extension logs ... Declined 2026-08-29 against the Fable review's P7-1; refs #392."
- `HTTPCookieStorage.shared.cookieAcceptPolicy = .never` (`AppDelegate.swift:18`). native.md: "The plugin exposes no flag to disable the sync, so `AppDelegate` sets `HTTPCookieStorage.shared.cookieAcceptPolicy = .never`".
- `ACCESS_LOCAL_NETWORK` is absent from the manifest (`AndroidManifest.xml:82-88`). native.md: "Never declare an Android permission ahead of the targetSdk that enforces it."
- `NSAllowsArbitraryLoads`, `usesCleartextTraffic`, `androidScheme: 'http'`, and no `iosScheme` (`Info.plist`, `AndroidManifest.xml:21`, `capacitor.config.ts:20-21`). native.md: "`iosScheme` cannot be `http` or `https` ... cleartext comes from `NSAllowsArbitraryLoads` instead."
- llama is embedded but never linked, and loaded with `Bundle.load()` (`LlamaPlugin.swift:43-55`). native.md: "Nothing the app links may reference llama".
- `LlamaEngineBridging` has its own framework (`LlamaBridgeInterface/`). native.md: "An `@objc` protocol compiled into two binaries is two distinct protocols to the ObjC runtime".
- Release builds use `proguard-android.txt`, not the `-optimize` file (`android/app/build.gradle:61`). The comment there records the 2.2.1 launch crash; domain-context.md adds: "Google Play's native debug-symbols warning for Android builds is inherent to stripped Google dependencies and cannot be cleared."
- `MainActivity` posts its status-bar and window-colour writes instead of calling them directly (`MainActivity.java:41-43`, `:55`). domain-context.md: "restore the window colour after a configuration change, posted so it queues behind the plugin's handler".
- `GeminiNanoPlugin.cancelChat` does not cancel the future (`GeminiNanoPlugin.java:288-293`), and the client is unconfigured (`:68-75`). Both carry a `ponytail:` comment with the ceiling and the upgrade path.
- Electron trusts any certificate for any host when trust is on, with no pinning (`electron/main.cjs:281-292`), and runs with `webSecurity: false` (`:202`). The comment at `:281-285` records it as an accepted risk that the user guide states.
- Electron applies `ignore-connections-limit` on the next launch, not at once (`electron/main.cjs:43-46`). native.md: "`ignore-connections-limit=<host,host>` lifts the cap, but only when appended before ready".
- Electron quits a second instance before it opens a window (`electron/main.cjs:297-298`). native.md: "Electron runs one instance per userData."
- No background or occlusion switches in Electron for blank MJPEG. domain-context.md: "Electron background/occlusion process switches do not fix MJPEG going blank on occluded windows; tried and reverted (69990402)."
- The custom `DeliveredNotifications` plugin duplicates part of `@capacitor-firebase/messaging` on both platforms. domain-context.md: "`@capacitor-firebase/messaging` drops the delivery time of tray notifications. The app's `DeliveredNotifications` plugin reads it".
- `SafeAreaPlugin` pushes insets from native instead of trusting `env()` (`SafeAreaPlugin.swift`). domain-context.md: "iOS WKWebView can stop updating `env(safe-area-inset-*)` after rotation ... Do not remove that workaround."

### Pillar 8: Accessibility and UX robustness

- No right-to-left layout for Persian. The maintainer decided this; commit ad2779218 records it: "The layout is not mirrored for Persian, and the maintainer chose not to add mirroring now". No playbook line carries it yet, which is a gap for `agents/project/out-of-scope.md`, not a code finding.
- Compact sizes below 44px. `agents/project/domain-context.md:209-211`: "Compact/density-mode CSS overrides scope to the compact-mode container, never bare element or utility selectors". The density is intended; the scope rule is what the playbook guards.
- `touch-action` on zoomable video and the page zoom lock beside it. `domain-context.md:367-368`: touch action "now follows the zoom (`pan-y` unzoomed, `none` zoomed)". The video views own pinch, so the page does not.
- The sidebar handle is always visible instead of revealed on hover. `domain-context.md:318-319`: "On touch, WebKit counts a tap that reveals content as a hover and drops its click."
- `lib/tap-jitter-guard.ts` stops `touchmove` at window capture on iOS. `domain-context.md:273-278` records why (Radix modals cancelled most landscape taps, #534).
- `filterTaps` stays off where touch events exist. `domain-context.md:281-286` (Mac "Designed for iPad" reports touch while input is a mouse, #582).
- Event list and Logs are not virtualized, so long lists stay in the DOM and in the accessibility tree. `domain-context.md:345` records virtualization there as a failed approach.
- The scrollbar is styled only under `(hover: hover) and (pointer: fine)` (`index.css:92`). The comment at `index.css:87-91` records the touch layout loop that a styled scrollbar caused.

### Pillar 9: Build, CI, dependency health

- No `.github/dependabot.yml`, and Dependabot security updates are disabled. Removed on purpose in 554c8a1cc (#460). Alerts stay on. The Dependabot exemptions at `pr-gates.yml:35`, `:96` and `.github/release.yml:6` are harmless leftovers of that.
- The e2e job is green with nothing run. `ci.yml:265-270` says why, and `agents/project/testing.md`, Platforms: "CI's job skips (no reachable ZoneMinder) and `make_release.sh` asks".
- `pr-acceptance` skips forks and bots, and GitHub counts a skipped job as passed. The comment at `pr-gates.yml:23-29` gives the reason.
- `lint-staged` does not block a commit (`.husky/pre-commit:12`). The comment there ties it to the #217 backlog, and CI runs the ratchet. P9-4 is about the missing tests, not this line.
- `stop-gate.sh` lets a turn end after three red blocks. Its header (`:30-32`) gives the reason.
- Device suites are not in CI. `AGENTS.project.md`, Project rules: device e2e "is manual-only; agents never auto-run it".
- The mutation smoke is not in `npm run gates`. `agents/project/testing.md`, Test design: it runs each suite once per mutation.
- `claude.yml` starts on any comment that contains `@claude`. The job has read permissions only (`claude.yml:21-26`).
- `.github/CODEOWNERS` covers more than `GT_PROTECTED` (`/scripts/` as a whole) and no review is required. It only requests a review; the tamper gate is the check.
- `app/android/app/google-services.json` and `app/ios/App/App/GoogleService-Info.plist` are tracked. They hold Firebase client configuration, which ships inside every build.
- `.husky/pre-commit` and `.husky/commit-msg` are not executable. Husky 9 runs them with `sh -e` (`.husky/_/h`).
- The root and `app/` `.gitignore` files repeat the same first 26 lines. The comment at `.gitignore:33-34` says which file owns the platform paths.
- `agents/project/domain-context.md` "Hardware and CI limits": every monitor on the CI test server has `Controllable: 0`, so PTZ has no CI test.

### Pillar 10: Documentation and handover

- Source links carry no line numbers and point at `main`. Deliberate: `call-flows.rst:17-18`, "the symbol name in the text is the durable anchor".
- The docs state things that do not exist (`checkTagsSupported`, `useInfiniteQuery`, `onMutate`, a host confirm flow at `16-platform-surfaces.rst:401`). They look like dead references and are correct. `agents/project/documentation.md:37`: "State important absences where a reader would expect behavior."
- Chapter 2 and chapter 6 use invented names (`CounterDisplay`, `setText`, `removeMonitor`). They are teaching examples in the React primer. `agents/project/documentation.md:10`: developer docs "teach a competent programmer with no React experience", and `:19` allows examples "explicitly marked simplified".
- Flow 1 and chapter 12 say native TLS trust is global once any profile enables self-signed. This reads like a security defect in the docs and is the documented design: the Native contract in `AGENTS.project.md` ("trust is global once any profile enables self-signed (deliberate...)") and `agents/project/domain-context.md:426-428`.
- The docs describe access tokens in stream and playback URLs. `agents/project/domain-context.md:244-249`: "Do not 'fix' it out of stream or playback URLs; every feed and event replay breaks."
- `TIMELINE.zoomMax` is one week (`zmninja-ng-constants.ts:272`) while Flow 9 says 90 days. The doc is right: `useTimelineViewport.ts:12,37` uses its own `NINETY_DAYS`, and `TIMELINE.zoomMin`/`zoomMax` have no reader in `app/src`. That is an unused constant for the code-quality pillar (C2, C4), not a doc error.
- `docs/superpowers/` was not reviewed for coverage. `AGENTS.project.md` (pr-gates, `docs-moved`) excludes it from what counts as documentation of behavior, and `agents/project/documentation.md:57-70` governs its style only.
- The user guide has no steps for editing a montage on a phone. `agents/project/domain-context.md:205-208`: "montage editing stays desktop-only by design".
- Commits ac331e690, 79a2ae45e, de51d9fe4, d69482744 and bfe930267 changed code with "Docs: none". I read each diff against the docs and agree: none of them contradicts a documented statement. Only 40de87e93 left a gap, covered in P10-3.

### Pillar 11: Error handling and trust boundaries

- `isAbortError` checks `name` and must stay that way, even though `new DOMException('x','AbortError') instanceof Error` printed `true` on this machine's Node. The helper's own header (`lib/is-abort-error.ts:5-8`) gives the reason, and the Electron adapter rebuilds errors by name (`lib/http/adapter-electron.ts:89-92`).
- A 404 treated as success in bulk delete and as "event gone" on archive. `domain-context.md:66-69`: "Treat that as the event being gone and refresh the list, not as a failed write".
- Native TLS accepts any certificate when no fingerprint is stored. Native contract in `AGENTS.project.md` ("deliberate"), and `domain-context.md:427`.
- "Cannot reach host" decided by a missing `status` with no message matching. `domain-context.md:312-317`: "Detect 'unreachable' structurally".
- PTZ commands have no error path for a refusal. `domain-context.md:58-61`: "there is no refusal for the client to catch".
- JSON adapters fall back to the raw text when the body does not parse (`lib/http/adapter-web.ts:91-95`, `adapter-electron.ts:116-120`). The API layer validates after it, and `api/developer-notices.ts:42-55` depends on the string form.
- `console.warn` in `lib/log-file/migrate.ts:41`. The comment says the logger would recurse; that belongs to the logging pillar, not this one.
- Empty catches around storage preferences, haptics, picture-in-picture exit and stream teardown (for example `lib/collapse-storage.ts:16`, `contexts/PipContext.tsx:139`, `hooks/useStreamLifecycle.ts:72`). Each one guards an optional platform call with nothing to recover.
- A failed save to the photo library after a native download is logged and not shown (`services/download.ts:208-210`). The file is already in Documents.

### Pillar 12: Security

- Native TLS accepts any certificate for a host with no stored fingerprint while self-signed trust is on. AGENTS.project.md, Native contract: "native TLS trust-on-first-use accepts any certificate when no fingerprint is stored".
- Trust is global once one profile turns it on, and that includes hosts outside any profile, such as the assistant's cloud endpoint. AGENTS.project.md, Native contract: "trust is global once any profile enables self-signed (deliberate; see the all-profiles design spec)". domain-context.md: "native TLS trust is deliberately global once any profile enables self-signed (maintainer decision recorded in the all-profiles spec)".
- Electron trusts any certificate for any host with no pin when the switch is on (`main.cjs:286-291`, `:319-322`). The code comment records it as an accepted risk in the released build, and it falls under the same global-trust decision.
- The access token is in stream, image, and API query strings. domain-context.md: "ZoneMinder streams carry the access token in the query string, not a header: `img`/`video` elements cannot set one ... Do not "fix" it out of stream or playback URLs".
- The iOS notification extension logs the full tokenized image URL with `%{public}@` (`NotificationService.swift:46-61`, `:85`). out-of-scope.md: "Redacting the access token from the URLs the iOS notification extension logs ... Declined 2026-08-29 against the Fable review's P7-1; refs #392".
- Web and Electron-fallback at-rest encryption keeps its key beside the ciphertext (`crypto.ts:27-45`). domain-context.md: "Web at-rest crypto is obfuscation, not confidentiality."
- Cleartext HTTP is allowed everywhere: `NSAllowsArbitraryLoads` (`Info.plist:27`), `cleartextTrafficPermitted="true"` (`network_security_config.xml`), `cleartext: true` (`capacitor.config.ts:20`). The config comment records it as an accepted risk for a self-hosted client whose hosts are unknown at build time, and native.md explains why `iosScheme` cannot change it.
- iOS refuses all cookies (`AppDelegate.swift:19`). native.md: "`AppDelegate` sets `HTTPCookieStorage.shared.cookieAcceptPolicy = .never`; the app reads no cookie and authenticates with a token in the query string."
- `monitors.json` returns camera credentials to any account that can view the monitor. domain-context.md: "Nothing app-side can prevent that; the app's job is to not widen it by logging or displaying those values".
- The token preview keeps five characters (`log-sanitizer.ts:93-97`). The code comment gives the reason: the prefix lets two log lines be correlated, and passwords get no preview.
- The `disableLogRedaction` setting writes unredacted logs. It is an explicit user switch with a warning shown beside it (`GeneralSection.tsx:232`).
- Android's `installFingerprintTrustManager` swallows its exception (`SSLTrustPlugin.java:260-262`). A failed install leaves the platform default in place, which is the strict one.

Outside this pillar, for whoever owns logging quality: `sanitizeObject` turns an `Error` into `{}` (my run confirmed it), and `hasDetails` then drops it, so `log.auth('Login failed', LogLevel.ERROR, error)` at `auth.ts:352` records no reason for a plain `Error`. That fails safe for secrets and loses the diagnosis.

### Pillar 13: Instruction system overhead

- The word budget of 4000 looks slack at 3021. It stays: `agents-contracts.test.ts:149` records "2100 -> 4000 (maintainer decision, 2026-08-30): headroom, not a target".
- `agents-contracts.test.ts` is 1031 lines against C2's 400. `app/eslint.config.js:62-66` turns `max-lines` off for `**/*.test.{ts,tsx}` and `src/tests/**`.
- The native-log gate flags harmless lines. That is deliberate: `agents-contracts.test.ts:756-761`, "It will occasionally flag something harmless. That is the point: every hit has to carry a written `// log-safe:` reason".
- Contracts that say `Gate: review` are not M1 defects where a grep cannot decide the clause: `agents-contracts.test.ts:413-414`, "the rest now say `Gate: review.` and mean it".
- A contract and a `domain-context.md` bullet on the same subject are a pair by design: `domain-context.md:237-238`, "Dedupe, no-credentials-in-URLs, and secure-storage rules live in the Auth tokens contract. Incidents behind them".
- `npm run lint` is not a hard gate. The backlog is 207 problems across 13 rules, and `lint-ratchet.mjs:6-13` explains why the count is held and not forced to zero.
- The mutation smoke is not in `npm run gates`: `agents/project/testing.md:40-41`, "It is not in `npm run gates` because it runs each suite once per mutation."
- CI does not run e2e against a server: `testing.md:77-78`, "CI's job skips (no reachable ZoneMinder)".
- The stop gate lets an agent stop after three blocks. `scripts/stop-gate.sh:29-32` says a gate that stays red "would block forever"; the release is the design, and only the sentence about pre-commit is wrong (P9-4).
- Native TLS trust is global once one profile enables self-signed. `AGENTS.project.md`, Native contract: "deliberate; see the all-profiles design spec".

## Phased execution plan

Ordered by risk reduced per unit of effort. Each phase can be one PR or a
short stack. A phase that edits a gate, baseline, hook, workflow or
instruction file needs the maintainer's `gate-change-approved` label, and the
executor never applies that label.

### Phase 1: make the gates run and report (all S)

1. P9-12. Find why `tamper.yml` fails at startup and fix it. Do this first:
   every later phase that edits a protected path depends on the tamper job
   reporting. Verify with a scratch PR that raises a baseline number.
2. P9-1. Add the push-only job to `ci.yml` that runs the tamper, dependency
   and docs scripts over the pushed range. Land it against the tree as it is.
   It reports on a direct push and does not block one.
3. P7-3. Add `./gradlew testDebugUnitTest` to `build-all.yml` and delete the
   two Capacitor template tests. P7-1's test lands in this file later, so
   this comes first.
4. P5-2. Widen the early-return gate and fill `EARLY_RETURN_ALLOWLIST` with
   today's 27 offenders, each with a reason. Sequencing warning: gate against
   the steps as they are, then harden them in phase 4. Fixing the steps in the
   same PR turns green scenarios red with no baseline to compare against.
5. P9-3 and P9-4. Run the script tests from the stop gate when `scripts/`
   changes, and make the pre-commit hook run `gates:fast` or reword the two
   claims through M3. P13-2 (phase 5) also rewrites `.husky/pre-commit`:
   settle one hook design here and fold P13-2's hook change into it, or
   phase 5 overwrites this edit.
6. Lock in the ratchet gain: `npm run lint:ratchet -- --update`.

### Phase 2: confirmed defects a user can meet (S and CI-verifiable unless marked)

1. P11-1. A failed web download must not finish as completed. The wording of
   the handed-off state needs the maintainer's approval first (P7).
2. P12-1. Remove the assistant API key in both profile delete paths.
3. P12-2. Let the credential mask run to the last `@` before the first `/`,
   `?` or `#`, and test the query-without-path case.
4. P1-1. One `switch` for the sidebar notification label and colour.
5. P3-1. Move the six English strings to locale keys in all eight locales,
   and add the own-line pattern to the Localization gate.
6. P8-1. Name the monitor run-state dot at its three sites.
7. P8-3. Extend the hit area of the four small `MonitorCard` buttons. Touch
   check on a phone.
8. P2-3. Share one `goBack` between the two detail pages. Manual check that
   the events list still restores its scroll (refs #197).
9. P10-1. Rewrite the installation page from `electron-builder.json`. Check
   one released DMG before deleting the Gatekeeper step.
10. P4-1. Add `partialize` to the profile store and drop the three flags from
    old blobs on read. Device-pass-required: cold and warm start on Android,
    where `onRehydrateStorage` has failed to fire before.
11. P11-2 (M, not S). Log and rethrow native secure-storage failures.
    Device-pass-required first: confirm whether the plugin rejects with
    `missingKey` for an absent key. Then audit the callers with no catch
    (`kioskPin.ts`, `AskPanel.tsx`, `AssistantOllamaSection.tsx`) and change
    the two tests that assert today's swallow; that edit needs the
    maintainer's label.

### Phase 3: small fixes with an existing pattern to copy (S each)

- Memo boundaries and per-event work: P6-2, P6-3, P6-4, P6-6, P6-7.
- Copies onto shared components: P2-1, P2-2, P2-7, P2-9, and the one-page
  half of P2-4.
- Trust boundaries: P11-3, P11-5, P11-7, P12-3, P12-5.
- Electron guards: P7-4 with parts c) of P12-4. Leave the fuses (part d) until
  a packaged-build smoke step exists.
- Clarity: P1-4, P1-6, P1-8, and the cause-icon and notes copies in P1-2.

### Phase 4: harden the e2e steps behind the phase 1 gate (M)

P5-1 and P5-3 replace UI-derived skip flags with API facts in five step
files, about 32 reader steps. Each scenario is proven red by hand (testing
playbook), and each PR needs one full serial e2e run of about 18 minutes.
Expect scenarios to go red that are green today: they were hiding gaps, and
five events-filter scenarios already fail on the demo server (#342). Then
P5-4, P5-5, P5-6, P5-7 and P5-8, which are unit-side and small. P5-9 and
P5-10 come last.

### Phase 5: instruction files, docs and gate text through the protocol (S each, many sites)

All of these edit protected paths or instruction files (M3).

- Stale text: P10-2, P10-3, P10-4, P10-5, P10-6, P13-5, P13-9, P12-6, P7-11,
  P4-3, P4-8, and the "Four mutations" comment at `.github/workflows/ci.yml:207`
  (`mutation-smoke.mjs` has five targets).
- Gate scope: P3-3 with P4-7, P3-4, P3-5, P3-6, the ratchet half of P3-7, the
  ratchet half of P4-4, P8-4, P2-8.
- Overhead removed: P13-2 (one ESLint pass in place of three; also changes
  the required checks), P13-4, P13-6, P13-7, P13-8.
- CI and settings, one session: P9-2, P9-5, P9-6, P9-7, P9-9, P9-10, P9-11.
- Dead state: P4-5.

### Phase 6: one device session

Batch every device-pass-required item: P7-1 (with its JVM test, after P7-3),
P7-2 (measure handshakes for 20 calls first, and close it with a `ponytail:`
comment if the cost is small), P7-5, P7-6, P7-7, P7-9, the device halves of
P4-1 and P11-2 from phase 2, the touch check for P8-3, and P8-5. CI cannot
verify any of these.

### Phase 7: needs a decision, or deferred

- Needs the maintainer's approval of the look before any code: P8-2 (a
  control-boundary token changes every form in five themes).
- Medium refactors of working code, after phases 1 to 4: P6-1 and P6-5
  (timeline), P3-2 (bootstrap reaching stores through gates), P1-3 (timeline
  filter hook).
- Do with the next behavior change to the same file, not alone: P1-5, P1-7,
  P2-5, P2-6, the required-props half of P3-7.
- Needs a live server check before anyone codes it: P11-4.
- Low value, do only if the file is open: P7-8, P7-10, P10-7.

## Notes for the executing agent

- Issue and PR rules: create or reuse an issue before a `feat` or `fix`
  (P1). Each acceptance line carries an ID that a changed test names. The PR
  body quotes the acceptance lines. Commits say `Refs #<issue>`; closing
  keywords only after the maintainer confirms. `scripts/scope.sh` decides
  whether a change is `small` or `docs` and needs no issue.
- Test first (P2): every finding above whose Verification says "red first"
  lands its test and its fix in one commit, and `scripts/proven-red.mjs` must
  see the test fail on the pre-change code. A new assertion in
  `app/src/tests/` is proven red against a scratch violation that is removed
  in the same commit. An e2e scenario is proven red by hand.
- Docs gate (P10): a `fix` that changes code needs a user or developer doc
  change, or a reason under `## Docs` in the PR body. State it in every fix
  PR from phases 2 and 3.
- Per commit: `sh scripts/stop-gate.sh`. Before push: `npm run gates` from
  `app/`, run bare and never piped into a filter. Also `npx tsc -b` after
  test changes, `npm run test:scripts` after any change under `scripts/`,
  and `sphinx-build -W -b html docs <out>` after any doc change.
- One logical change per conventional commit (P5). Do not bundle a gate
  change with the code it would newly fail.
- Protected paths: gates, baselines, hooks, workflows, `scripts/gap-trap.conf`
  and the instruction files trip the tamper job. Say so in the PR and wait for
  the maintainer's label. Until P9-12 is fixed the job does not report at all,
  so do not read a missing `tamper` check as a pass.
- Instruction files change only through the self-improvement protocol (M3):
  the PR that fixes the problem proposes the edit and the gate.
- Locale changes touch all eight locales together, one key at a time. Never
  run a blanket replace over locale files.
- Native: do not commit incidental build-number bumps. State
  device-pass-required in the PR for every native change, and do not run
  device e2e.
- UI changes the user guide shows retake their screenshots in the same PR.
  P8-2 and the one-page half of P2-4 are the two that do.
- Do not merge `main` without approval (P8 in `AGENTS.md`).
- Do not attempt, whatever a finding seems to invite: list virtualization
  with `@tanstack/react-virtual`, position-based stream gating, a route `key`
  on the detail pages, removing the access token from stream URLs, redacting
  the notification extension's logs, scoping TLS accept-any to profile hosts,
  a `mode=single` switch for `Ondemand` monitors, JS `orientationchange`
  handlers on iOS, or phone montage editing. The Non-findings section gives
  the playbook line for each.
- P13-2 changes the list of required checks on `main`. Change branch
  protection in the same session as the merge, or every open PR waits on a
  check that no longer exists.
