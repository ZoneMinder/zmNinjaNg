# Fable review of branch pr-632 (montage templates), 2026-12-12

Reviewer: Claude (Fable 5.2), orchestrating nine Fable pillar agents, each
read-only with a fresh context and a written brief. The orchestrator re-read
the cited source for every finding below before publishing it. Findings that
two or three pillars reported are listed once, under the pillar named in
"Where duplicates went".

Scope: the branch diff only, `git diff 21dc4955...d7de3365`. That is PR #632
(issue #631): 80 commits, 30 files, 989 production lines added and 145
removed under `app/src`, 624 test lines added, 250 documentation lines added.
The branch adds fourteen montage templates to the Layout menu, a swap menu on
each tile in edit mode, and a stored `sizedAt` size that lets a layout be
rescaled instead of rebuilt. A defect that was already on `main` and that the
branch does not touch is out of scope; the ones the agents ran into are
listed under "Pre-existing defects seen on the way" and carry no score.

Excluded: everything outside the diff, locale file content beyond key parity,
and the two screenshot binaries beyond comparing them with the text beside
them.

Not assessed, because the diff holds no evidence for them: Pillar 7 (Native
platform integration), Pillar 9 (Build, CI, dependency health) and Pillar 13
(Instruction system overhead). The branch touches no native shell, workflow,
package manifest or instruction file.

Skipped by instruction: Pillar 12 (Security) was offered to the maintainer
and declined for this run. It is recorded as not assessed, not zero.

Repository state at review time: branch `pr-632`, clean working tree, HEAD
`d7de3365`, merge base with `main` `21dc4955`. PR #632 is cross-repository
(head owner `mr-graf`); 40 of the 80 commits are the contributor's and 40 are
the maintainer's. This report is an untracked file on that branch and was not
committed.

## Scorecard

| Pillar | Score | Verdict |
|---|---|---|
| 1. Code clarity | 9.1 | New modules are small and their comments give reasons; `useMontageGrid.ts` reads two width refs with different meanings side by side |
| 2. DRY and reuse | 8.8 | The shared menu and one icon component are reused well; six small copies, the swap menu rows and the "replace layout" tail among them |
| 3. Contract and rule adherence | 8.9 | No `AGENTS.project.md` contract is broken by the code; the PR body and the issue's acceptance lines describe a design the branch removed |
| 4. Architecture and modularity | 9.6 | New modules import downward only and the shared menu has no montage import; the rescale depends on data the stored size does not carry |
| 5. Test quality and automation trust | 8.4 | Hook math is tested on the real store with assertions that can fail; the template tables and the page's `sizedAt` load path can break with every test green |
| 6. Runtime performance | 9.4 | A swap or a template remounts no tile and a resize writes nothing to the store; three small costs in edit mode |
| 7. Native platform integration | not assessed | Not touched by the diff |
| 8. Accessibility and UX robustness | 8.1 | Names, pressed state and reduced motion hold; three lists grew with no height cap or scroll |
| 9. Build, CI, dependency health | not assessed | Not touched by the diff |
| 10. Documentation and handover | 8.5 | User guide, chapter 04 and both screenshots match the code; one developer-guide subsection was deleted for a feature that still exists |
| 11. Error handling and trust boundaries | 8.9 | The stored size is validated at its one reader and the row-unit math cannot divide by zero; a monitor that joins later lands inside the template |
| 12. Security | not assessed | Skipped by maintainer instruction |
| 13. Instruction system overhead | not assessed | Not touched by the diff |

Overall: 8.9, the mean of the nine scored pillars.

These scores are not comparable with the 2026-08-29 review (overall 6.7), which scored the whole repository. Pillars 1, 3, 5, 6 and 10
sit more than 1.0 above their 2026-08-29 numbers because the findings that
set those numbers (the conditional-pass onboarding e2e chains, the
`applySSLTrustSetting` citations, the eleven Gate lines that assert nothing,
the 4-space fork) are in code this diff does not touch.

Rubric notes. Each confirmed MED costs 0.5 and each confirmed LOW 0.2;
theoretical findings are listed and not counted. No finding is HIGH. One cap
was considered and not applied: `pr-acceptance` shows `skipping` on this PR,
because `ci.yml` runs it only when the head repository is this one. That is
a deliberate scope of the job, not a red or advisory gate, so Pillar 3 is not
capped at 6.0; the consequence is finding P3-1.

## Gates

| Command | Result | Raw counts |
|---|---|---|
| `npm run gates` from `app/`, run bare | exit 0 | `Test Files  432 passed \| 1 skipped (433)`, `Tests  5202 passed \| 2 skipped (5204)`, `✓ built in 25.39s`, `lint:a11y` and `lint:correctness` clean, `Lint backlog within baseline: 208 problems across 13 rules.` |
| `gh pr checks 632` on `d7de3365` | 9 pass, 1 skipping | `build`, `docs`, `lint`, `lint-a11y`, `lint-react-correctness`, `native-version-guard`, `proven-red`, `unit-tests` pass; `e2e-tests pass 10s` is the no-server skip; `pr-acceptance skipping` |

Not run: `npm run test:e2e -- montage.feature`. CI's e2e job skips for lack
of a ZoneMinder server, and `app/.e2e-full-pass` reads `2026-11-22T13:01:48Z`,
which is before this branch's spec was written. The new scenario therefore
has no recorded passing run. Run it before merge.

## Cross-cutting themes

1. The record around the code is behind the code. The contributor built a
   slot-based template mode; the maintainer's 40 commits replaced it with
   one-shot templates and a swap menu. The PR body, the acceptance lines it
   quotes from #631, half the commit history and one spec sentence still
   describe the first design (P3-1, P3-3, P10-6). The gate that reads the
   body does not run on fork PRs.

2. A template's shape is protected on some paths and not others.
   `applyTemplate` offsets extra monitors below the template, and a resize
   or reopen rescales instead of rebuilding. The two older paths that add a
   monitor later (the monitor-list effect and the restore effect) still place
   it at `y = 0`, and react-grid-layout's compaction then puts it inside the
   template (P11-1). The rescale also re-derives the row unit from whichever
   monitors are loaded now (P4-2, P11-2), and reads a width that can be 500 ms
   stale (P1-1).

3. Lists got longer and nothing bounds them. Fourteen template buttons were
   added to the phone sheet and to the desktop menu, and the swap menu lists
   every other tile. Neither `SheetContent` nor `DropdownMenuContent` has a
   maximum height or a scroll (P8-1, P8-2, P8-3). `MontageKebabMenu` already
   bounds the same kind of list by hand, and the swap menu did not copy it
   (P2-1).

4. The tests are strong where the math is and thin at the edges. The hook
   suite runs on the real settings store and checks drift across five widths.
   The 14 hand-typed cell tables have no invariant test, the page's `sizedAt`
   load wiring can be deleted with every test green, and the validator's
   reject branches have never failed a test (P5-2, P5-3, P5-4).

## Where duplicates went

| Reported as | Listed as | Reason |
|---|---|---|
| P5-1, P10-3 | P11-1 | One behavior bug; the test and the doc sentence are its verification |
| P10-1, P5-7 | P3-1 | One stale PR body; P1 is a process rule |
| P3-2 | P10-2 | Deleted doc subsection |
| P1-2 | P2-2 | Three copies of one tail |
| P1-5, P2-6 | P3-5 | Inline constants, Constants contract |
| P1-6, P4-4 | P8-5 | Translated label stored in `activeLayoutName` |
| P1-8 | P4-6 | Group wrappers in the shared menu |
| P3-6 | P8-3 and P2-1 | Swap menu bounds |
| P3-7 | P5-6 | e2e precondition |
| P4-3 | P2-7 | Local `SavedLayout` type |
| P4-5 | P6-2 | Store write inside a state updater |
| P11-3 | P5-4 | Untested validator branches |

Dropped: P1-7 (`t('montage.fill_width', 'Fill window')` keeps an inline
default). The line had one on `main` and the form is common in the code base,
so the branch did not introduce it.

## Pillar 1: Code clarity (9.1/10)

Strengths verified:

- Comments give the reason. `handleDragStop` says why a click must not
  persist (`useMontageGrid.ts:417-419`), `applyTemplate` says when the restore
  effect runs (`:371`), and `TileSwapMenu.tsx:34-35` and `:47-48` explain
  `no-drag` and the portal click.
- Height math moved out of the hook into `hooks/tileHeights.ts` as pure
  functions with docstrings (`calculateHeightUnits`, `templateRowUnits`,
  `rescaleLayout`).
- `showSwap` names the per-tile condition (`MontageGridSections.tsx:202`).
- No IIFE in JSX and no dead ternary in the files the branch touches.

### P1-1  Two width refs with different meanings are read side by side

- **Severity:** MED. The mixed read and the stale comment are confirmed in source. The wrong heights were traced and not reproduced.
- **Site:** `app/src/components/montage/hooks/useMontageGrid.ts:142-144` (`currentWidthRef`, `lastCalcWidthRef`), `:164-167` (`layoutSize`), `:221-227` (`fitStoredLayout`), `:316` (`handleApplyGridLayout`), `:359` (`applyTemplate`), `:444` (`handleResizeStop`), `:486` (`handleFillWidth`); `app/src/components/montage/hooks/useContainerResize.ts:53-57` (the observer).
- **What is wrong:** The ResizeObserver writes `currentWidthRef` at once and calls `handleWidthChange` only after `GRID_LAYOUT.resizeDebounceMs` (500 ms). `lastCalcWidthRef` is the width the in-memory layout was last fitted to. The branch made `lastCalcWidthRef` the `from` of every `rescaleLayout` and the `width` of every `sizedAt`, but its comment still says "used to skip trivial changes" and nothing skips on it. Builders size tiles from `currentWidthRef` and then stamp `sizedAt` from `lastCalcWidthRef`.
- **Why it matters:** A template, column preset, tile resize or Fill window applied inside the 500 ms after a window resize is built for the new width and stamped with the old one. The debounced `handleWidthChange` then rescales it a second time, and the stored `sizedAt` is wrong on the next open.
- **Fix:** Rename `lastCalcWidthRef` to `fittedWidthRef`, correct its comment, and have every builder size from the fitted width so what is built matches what `layoutSize()` stamps. `tileHeaderPxRef` and the comment on its effect (`useMontageGrid.ts:229-231`) are the in-repo example of a ref named for its role.
- **Verification:** New test in `hooks/__tests__/useMontageGrid.test.ts`, proven red first: set `currentWidthRef.current` to a new width without calling `handleWidthChange`, call `applyTemplate`, then `handleWidthChange(newWidth)`, and assert the t6 shape with the existing `expectTemplateShape` helper.
- **Effort:** S (one file, seven read sites).
- **Risk:** Low. A tile built inside the debounce is sized for the old width for at most 500 ms, then rescaled. Verifiable in CI.
- **Contracts:** P2, C2.

### P1-3  The stamping wrapper reuses the store action's name

- **Severity:** LOW, confirmed. No user-visible effect today.
- **Site:** `useMontageGrid.ts:124-126` (`updateStoredLayout`, the raw action), `:168-172` (`updateMontageGroupLayout`, the wrapper that adds `sizedAt`); `app/src/hooks/useMontageGroupState.ts` (a local of the same name that is the raw action); `app/src/pages/Montage.tsx:486` (`handleSaveLayout` builds `sizedAt: layoutSize()` by hand).
- **What is wrong:** `updateMontageGroupLayout` means "raw store write" in the store and in `useMontageGroupState`, and "write plus size stamp" inside the hook. The rule "every layout write records `sizedAt`" is enforced in the wrapper and again by hand in the page.
- **Why it matters:** A reader moving between the three files cannot tell which one stamps. See P4-1 for the write that would slip through.
- **Fix:** Keep the store action's name on the raw selector and name the wrapper for what it adds, for example `writeSizedLayout`. Give the hook a `snapshotLayout()` returning `{ layout, displayCols, sizedAt }` so the page stops assembling `sizedAt`, and drop `layoutSize` from the return. `handleApplyGridLayoutWithClear` (`Montage.tsx:465-468`) is the in-repo example of a wrapper named for what it adds.
- **Verification:** No behavior change. `npm run build`, the reopen and saved-copy cases in `useMontageGrid.test.ts`, and the `Montage.test.tsx` case that saves a layout with its `sizedAt`.
- **Effort:** S (two files, about ten call sites, mechanical).
- **Risk:** Low. CI-verifiable.
- **Contracts:** C2, Settings.

### P1-4  `margin` is a dead parameter carried into new code

- **Severity:** LOW, confirmed.
- **Site:** `app/src/components/montage/hooks/tileHeights.ts:30-45` (`calculateHeightUnits`), `:47-62` (`heightUnitsForAspect`, new), `:88` and `:118` (new calls); `useMontageGrid.ts:190`, `:213`, `:440-448`.
- **What is wrong:** All five call sites pass `0`. The functions take six and seven positional numbers, so a call reads `(map, id, w, gridWidth, 0, internalCols, headerPx)`. `heightUnitsForAspect` is also declared after its first use.
- **Why it matters:** The margin terms at `:55-59` look like live layout math. A reader checking a template row's height has to prove the margin is zero at every caller first.
- **Fix:** Drop `margin` and its three terms from both functions and move `heightUnitsForAspect` above `calculateHeightUnits`. `templateRowUnits(monitorMap, gridWidth, internalCols, headerPx)` at `tileHeights.ts:71-76` is the shape to aim for.
- **Verification:** No behavior change. The existing rotated-monitor and header-allowance blocks in `useMontageGrid.test.ts`, plus `npm run build`.
- **Effort:** S (two files, five call sites).
- **Risk:** Low. CI-verifiable.
- **Contracts:** C2.

Path to 10/10. Worth it: P1-1 with its red test; P1-3 and P1-4 as mechanical
follow-ups; fix the comments at `useMontageGrid.ts:139` and `:255` to name
all three writers of `skipRestoreRef` when P2-2 lands. Not worth it: deriving
the five `presets` rows from `COLUMN_ICONS` with a `map` (it needs computed
i18n keys the translation-keys gate cannot see); sharing the template option
markup between sheet and dropdown beyond P2-4; the small nits (the double
slice in `applyTemplate`, `id.replace('t', '')`, the stray indent at
`templates.ts:320`).

## Pillar 2: DRY and reuse (8.8/10)

Strengths verified:

- `GridLayoutControls` still renders `GridColumnsMenu` and adds templates
  through the existing `renderSheetExtras` and `renderMenuExtras` slots. The
  shared file gained one optional prop (`presetsLabel`) and a wider icon type.
- One drawing component serves the template thumbnails and the column preset
  icons (`columnsIcon`, `GridLayoutControls.tsx:39`, into `TemplateIcon`).
- The thumbnail and the applied layout read the same `cells`.
- `calculateHeightUnits` and `templateRowUnits` share `heightUnitsForAspect`.
- Extra tiles under a template reuse `buildDefaultLayout`
  (`useMontageGrid.ts:367`).

### P2-1  Swap menu rows do not reuse the monitor-row pattern of the visibility menu

- **Severity:** LOW, confirmed. The height half of this is P8-3.
- **Site:** `app/src/components/montage/TileSwapMenu.tsx:49-60` (`DropdownMenuContent` and the row); the existing pattern at `app/src/components/montage/MontageKebabMenu.tsx:101-121`; `ProfileChip` in `app/src/components/ui/profile-chip.tsx`.
- **What is wrong:** Both menus list the montage's monitors by name with the server beside it. `MontageKebabMenu` bounds its content with `max-w-[15rem] max-h-[min(60vh,24rem)] overflow-y-auto` and renders the server through `ProfileChip`. `TileSwapMenu` passes no size class and renders the server as a hand-written `<span>` with no `truncate`, no `title` and no maximum width.
- **Why it matters:** With no bounded width the name's `truncate` never engages; the comment at `MontageKebabMenu.tsx:96-100` records exactly that. The server label also looks different from every other monitor list while aggregating.
- **Fix:** Give the swap menu's content the bounds of `MontageKebabMenu.tsx:101` and render `<ProfileChip name={target.profileChip} className="ml-1.5" />` as `MontageKebabMenu.tsx:116-120` does.
- **Verification:** A unit test in a new `TileSwapMenu.test.tsx` that opens the menu with an aggregate target and asserts the chip renders inside the `ProfileChip` element, red first against the current span.
- **Effort:** S (one file, two edits).
- **Risk:** Low. `ProfileChip` caps its width, which shortens long server names in the menu. CI-verifiable for the chip; the truncation needs a browser look.
- **Contracts:** C1, I3, project rule on flex text.

### P2-2  Three copies of the "replace the layout and column count" tail

- **Severity:** LOW, confirmed for the duplication. The stale-flag bug it exposes is in the two copies that were on `main`; see "Pre-existing defects seen on the way".
- **Site:** `useMontageGrid.ts:318-325` (`handleApplyGridLayout`), `:337-345` (`handleLoadSavedLayout`), `:371-379` (`applyTemplate`, new).
- **What is wrong:** All three end with the same four steps: set `skipRestoreRef`, `setDisplayCols`, `setLayout`, then write `{ gridCols, workingLayout }`. The new copy sets the flag to `config.cols !== displayColsRef.current`; the two older copies set `true` unconditionally. The comments at `:139` and `:255` name only the two older writers.
- **Why it matters:** One flag with two write rules. The next writer has two precedents to copy and one of them leaves the flag set when the column count does not change.
- **Fix:** One local helper in the hook, `commitLayout(cols, nextLayout)`, holding the four steps with the conditional flag; the three callbacks call it. The wrapper at `useMontageGrid.ts:168` is the in-repo pattern for a local helper around a repeated write.
- **Verification:** New test in the group-switch block of `useMontageGrid.test.ts`: `handleLoadSavedLayout` with the current `gridCols`, rerender with a `groupKey` whose bucket has the same `gridCols` and a stored `workingLayout`, assert the layout equals the stored one. It should be red on `d7de3365`; if it is green, only the dedupe remains.
- **Effort:** S (one file, three sites).
- **Risk:** Medium. This is the restore path; the existing suite covers it and must stay green. CI-verifiable.
- **Contracts:** C1, P2.

### P2-3  The clamp to the grid width exists twice and the copies differ

- **Severity:** LOW, confirmed.
- **Site:** `tileHeights.ts:116,120` (`rescaleLayout`, new); `useMontageGrid.ts:211-212` (`recalcHeights`).
- **What is wrong:** `rescaleLayout` clamps `x` with the clamped width (`internalCols - w`). `recalcHeights` clamps `x` with the unclamped one (`internalCols - item.w`), which goes negative for a tile wider than the grid.
- **Why it matters:** `fitStoredLayout` picks one or the other by whether the layout has a `sizedAt`, so the same over-wide stored tile lands at a different `x` depending on when it was stored.
- **Fix:** Export one `clampToGrid(item, internalCols)` from `tileHeights.ts` and use it in both.
- **Verification:** New test: a stored layout with no `sizedAt` and a tile wider than the grid restores with `x >= 0`. Red first against `recalcHeights`.
- **Effort:** S.
- **Risk:** Low. CI-verifiable.
- **Contracts:** C1, P2.

### P2-4  Template buttons are written out twice, and the phone sheet copy has no group label

- **Severity:** LOW, confirmed.
- **Site:** `app/src/components/montage/GridLayoutControls.tsx:206-226` (sheet) and `:272-287` (dropdown).
- **What is wrong:** Both blocks map `TEMPLATE_ENTRIES` to the same content. The dropdown wraps them in `role="group" aria-label={t('montage.templates')}`; the sheet wraps them in a bare `<div className="grid grid-cols-4 gap-2">`.
- **Why it matters:** A screen reader user on a phone gets fourteen buttons with no announced set, where the desktop menu announces "Templates". A change to the thumbnail has two places to land.
- **Fix:** A file-local `TemplateThumb({ number, config })` for the shared content, and `role="group"` with the label on the sheet's wrapper. The wrapper split (`Button` in the sheet, `DropdownMenuItem` in the menu) stays.
- **Verification:** Extend `GridLayoutControls.test.tsx`: with `isMobile`, `getByRole('group', { name: 'Templates' })` contains the fourteen options. Red first.
- **Effort:** S.
- **Risk:** Low. CI-verifiable.
- **Contracts:** C1, I3.

### P2-5  The swap button copies the pin button's classes

- **Severity:** LOW, confirmed.
- **Site:** `TileSwapMenu.tsx:38`; `app/src/components/monitors/MontageMonitor.tsx:486-493` (pin button).
- **What is wrong:** `absolute bottom-1 ... z-30 rounded-full p-1.5 touch-manipulation ... bg-black/50 text-white/70 hover:bg-black/70 hover:text-white` appears in both. `left-9` on the swap button is the pin's width plus a gap, written as a literal with no comment. The pin stops `onPointerDown` and `onMouseDown`; the swap button stops only `onClick` and relies on `no-drag`.
- **Why it matters:** Restyling or resizing the pin leaves the swap button mismatched or overlapping.
- **Fix:** Export one class constant for the tile's edit-mode overlay button from `MontageMonitor.tsx` and use it in both.
- **Verification:** Cosmetic. `control-consistency.test.ts`, the swap cases in `Montage.test.tsx`, and `montage.feature`.
- **Effort:** S (two files).
- **Risk:** Low. CI-verifiable.
- **Contracts:** C1, C4.

### P2-7  `GridLayoutControls` keeps a private copy of the saved-layout type, without `sizedAt`

- **Severity:** LOW, confirmed.
- **Site:** `GridLayoutControls.tsx:64-68` (`interface SavedLayout`); `app/src/stores/settings.ts:126-131` (`MontageSavedLayout`).
- **What is wrong:** The branch added `sizedAt` to `MontageSavedLayout` and moved `Montage.tsx` onto it. The local `SavedLayout` has the other three fields only. It type-checks because `sizedAt` is optional and the object passes through untouched.
- **Why it matters:** If the component ever rebuilds the entry, `sizedAt` is dropped with no compile error, the saved layout takes the rebuild branch, and a saved template loses its shape.
- **Fix:** Delete the local interface and import `MontageSavedLayout`, as `Montage.tsx:14` does.
- **Verification:** `npm run build`.
- **Effort:** S.
- **Risk:** None. CI-verifiable.
- **Contracts:** C1.

Path to 10/10. Worth it: P2-1, P2-2, P2-4 (the `role="group"` half at
least), P2-7. P2-3 needs its own red test and can follow. Not worth it: P2-5
beyond a shared class constant (a shared button row means moving the pin out
of `MontageMonitor` or the swap into it); merging the sheet and dropdown
variants behind one renderer; generating `TEMPLATES` from a compact
description; moving the five older `[data-testid^="montage-monitor-"]`
locators in `montage.steps.ts` onto the new `montageTiles` helper.

## Pillar 3: Contract and rule adherence (8.9/10)

Strengths verified:

- Localization: five new keys and the reworded `fill_width` are in all eight
  locale files; `translation-keys.test.ts` passes.
- Aggregation: swap targets and their testids use `tileIdFor`, never a bare
  monitor id (`MontageGridSections.tsx:257-266`).
- Controls: column presets keep `default` over `outline` with `aria-pressed`
  (`GridColumnsMenu.tsx:124-125`); the swap button and the template
  thumbnails have `title` and `aria-label`.
- Every new interactive element has a kebab-case `data-testid` with the
  entity id as suffix.
- Settings and Stores: the hook selects one action from the store
  (`useMontageGrid.ts:124-126`); no key was added to the Settings page.
- The diff adds no `vi.mock` of the app's own modules and no
  `waitForTimeout`; `app/.lint-baseline.json` and `app/.quality-baseline.json`
  are not in the diff.
- `proven-red` passes in CI on `d7de3365`.

### P3-1  PR body and issue acceptance describe a design the branch no longer builds

- **Severity:** MED, confirmed. No runtime impact.
- **Site:** PR #632 body (`## Description`, `## Acceptance`, `## Changes Made`, `## Testing`); issue #631 `## Acceptance`; `.github/workflows/ci.yml:28-33` (`pr-acceptance`).
- **What is wrong:** Four of the seven acceptance lines name things the branch does not have: a per-slot monitor picker, a template mode that hides the scroll pad, hidden monitors filtered in a slot picker, and a "No template" item. `Changes Made` lists `TemplateGrid.tsx`, `TemplatePicker.tsx` and `TemplateSlotPicker.tsx` (none exist), a `fillMontageTemplateKeys` migration for `activeTemplate` and `templateSlots` (not in `settings.ts`), and "nine `montage.template*` keys" (the diff adds five keys). The spec the body links says the opposite of the body: "Nothing about the page changes mode". `gh pr checks 632` shows `pr-acceptance skipping`, because the job runs only when the head repository is this one.
- **Why it matters:** P1 makes the quoted acceptance lines the definition of done, and the body becomes the merge record. A reviewer cannot check four of the lines against this branch, and a reader who trusts the body looks for three files and a migration that were removed.
- **Fix:** Rewrite Description, Changes Made, Testing and Compatibility from the spec's What, How and Tests sections (`docs/superpowers/specs/2026-12-10-montage-templates.md`), which match the code. The maintainer edits #631's acceptance to the lines the branch meets (templates in the Layout menu, a template writes an ordinary layout, swap menu in edit mode, shape held through resize and reload), then the body quotes those.
- **Verification:** Each path under Changes Made answers to `ls`; the body's acceptance lines equal #631's; each acceptance line maps to a step in `app/tests/features/montage.feature:126-140` or a unit test the spec names.
- **Effort:** S (one PR body, one issue edit).
- **Risk:** None to code. The issue was written by the contributor, so changing its acceptance is the maintainer's call.
- **Contracts:** P1, P10, M2.

### P3-3  Commit history: two `wip` commits, 41 commits without the issue, about 55 commits of a removed design

- **Severity:** LOW, confirmed.
- **Site:** `git log 21dc4955..d7de3365`: `1312c8b5` and `81ac366c` (`wip(montage): ...`), `0700d1b8` (`Merge branch 'main' into pr-632`).
- **What is wrong:** `wip` is not a conventional type and the merge commit has none. 41 of the 80 commit messages never mention #631 (counted over full messages). Roughly the first 55 commits build and then remove the slot-based mode.
- **Why it matters:** Merged as is, `git log` and `git bisect` on `main` walk through commits of a feature that never shipped.
- **Fix:** Squash on merge with a message written from the spec. Keep the contributor and the maintainer as co-authors.
- **Verification:** After merge, `git log --first-parent main -1` shows one `feat(montage): ... (#632)` commit whose body references #631 without a closing keyword.
- **Effort:** S.
- **Risk:** Merging needs the maintainer's approval (P8).
- **Contracts:** P5, P1, P8.

### P3-4  New code calls a monitor a "camera"

- **Severity:** LOW, confirmed.
- **Site:** `app/src/components/montage/templates.ts:4-18` and the registry comments; `hooks/tileHeights.ts:2`, `:66-67`, `:82`, `:101`, and the local function `camera` at `:117`; `useMontageGrid.ts` (two comments); `stores/settings.ts` (the `MontageLayoutSize` comment); `hooks/__tests__/useMontageGrid.test.ts`.
- **What is wrong:** The glossary lists "camera" under Monitor's avoided words and applies to code identifiers and comments. The diff adds 49 lines under `app/src` (locales excluded) that use it, one of them an identifier.
- **Why it matters:** `rescaleLayout` mixes `monitorMap` and `camera(from, item.w)` in one function. The quality ratchet cannot see it, because it reads only `agents/`, `docs/developer-guide` and `AGENTS.project.md`.
- **Fix:** Replace with "monitor" in the comments and rename the local `camera` to `monitorHeight`.
- **Verification:** `git diff 21dc4955... -- app/src ':!app/src/locales' | grep -c "^+.*[Cc]amera"` gives `0`; `npm run gates`.
- **Effort:** S (five files, comments plus one rename).
- **Risk:** None. CI-verifiable.
- **Contracts:** Glossary (Monitor), M1.

### P3-5  Tile minimums and the default aspect are inline literals, each with one more copy

- **Severity:** LOW, confirmed.
- **Site:** `useMontageGrid.ts:365` (`minW: 1, minH: 50`, copied from `:197-198`); `tileHeights.ts:83` (`9 / 16`, beside `:15`, `:18`, `:24`).
- **What is wrong:** `applyTemplate` repeats `buildDefaultLayout`'s tile minimums, and `templateRowUnits` repeats the fallback aspect.
- **Why it matters:** A template cell and a default tile must agree on the resize floor, and two literals can drift with no test noticing.
- **Fix:** Add `tileMinW`, `tileMinH` and `defaultAspect` to `MONTAGE_GRID` in `app/src/lib/zmninja-ng-constants.ts`, next to `colSubdivision`, and read them at all sites.
- **Verification:** Existing `useMontageGrid.test.ts` stays green; `npm run gates`. No new test, since behavior does not change.
- **Effort:** S (six sites, two files plus the constants module).
- **Risk:** Low. CI-verifiable.
- **Contracts:** Constants, C4.

### P3-8  A template is laid out across all servers while the grid renders one section per server

- **Severity:** LOW, theoretical (read from the code, not run with an aggregate). Not counted.
- **Site:** `useMontageGrid.ts:354-378` (`applyTemplate`, `monitors.slice(0, config.cells.length)`); `MontageGridSections.tsx:293-295` (`sectionLayout`).
- **What is wrong:** `applyTemplate` assigns cells over the whole monitor list. With servers grouped, each section takes only its own tiles out of that layout, so the big cell can land in one section and its ring in another. The swap menu got a per-section rule; templates did not.
- **Why it matters:** The spec says server sections work on a template "as on any layout", and the user guide's Templates section says nothing about grouped servers.
- **Fix:** Decide first (P7). The small option is one sentence in `docs/user-guide/montage.md` under Templates, next to the existing swap-menu sentence about grouped servers.
- **Verification:** Manual, with an aggregate current and sections grouped. A unit test in `Montage.test.tsx` if behavior changes, proven red first.
- **Effort:** S for the sentence, M for per-section templates.
- **Risk:** Per-section templates would change how `applyTemplate` relates to the single stored `workingLayout`.
- **Contracts:** Aggregation, P7, P10.

Path to 10/10. Worth it: P3-1, P3-3 at merge time, P3-5, P3-4 by hand. Not
worth it: widening the ratchet's avoided-term scan to code comments (it would
count hundreds of existing hits and force a large baseline); per-section
templates as code unless the maintainer wants the feature; splitting
`useMontageGrid.ts` or `Montage.tsx` in this PR.

## Pillar 4: Architecture and modularity (9.6/10)

Strengths verified:

- `templates.ts` has no imports. `TemplateIcon.tsx` imports only the
  `TemplateConfig` type. `tileHeights.ts` imports constants,
  `lib/monitor/monitor-rotation` and two types, and every export is a pure
  function.
- `components/common/GridColumnsMenu.tsx` imports nothing from
  `components/montage`.
- `sizedAt` is optional on both persisted types (`settings.ts:130`, `:136`),
  so stored data needs no version bump, and a bucket without it takes the old
  rebuild branch in `fitStoredLayout`.
- All eight `workingLayout` writes in the hook go through the stamping
  wrapper. `lib/monitor/prune-deleted-monitors.ts` spreads the bucket, so it
  keeps `sizedAt`.
- Restoring does not write the rescaled layout back, so rounding does not
  compound across opens.
- The no-cycle gate (`no-circular-deps.test.ts`) passed in the gates run.

### P4-1  `workingLayout` and `sizedAt` are kept together only by a wrapper inside the hook

- **Severity:** LOW, theoretical. No current caller breaks the pair. Not counted.
- **Site:** `useMontageGrid.ts:168-172` (wrapper); `settings.ts:901-918` (store action `updateMontageGroupLayout`); `app/src/hooks/useMontageGroupState.ts` (`update`); `Montage.tsx:486` (`handleSaveLayout`).
- **What is wrong:** A stored layout is only meaningful with the size it was fitted for, but the store action accepts any `Partial<MontageGroupLayout>`. The page has a second write path, `useMontageGroupState().update`, typed with the same partial.
- **Why it matters:** A later writer that sends `workingLayout` through the store action or through `update` leaves the old `sizedAt` in place, and the next open scales the layout from the wrong width. Nothing fails to compile.
- **Fix:** Make the patch type in `stores/settings.ts` refuse `workingLayout` without `sizedAt`, so `tsc -b` enforces what the wrapper does today.
- **Verification:** `npm run build`. Prove it red with a `@ts-expect-error` line in `stores/__tests__/settings.test.ts` that patches `workingLayout` alone.
- **Effort:** S (one type; three call sites compile unchanged).
- **Risk:** Low. Type-only. CI-verifiable.
- **Contracts:** Settings, I1, M1.

### P4-2  Rescaling takes the template row unit from the monitors loaded now

- **Severity:** LOW, confirmed by the pillar agent running `rescaleLayout` on real inputs.
- **Site:** `tileHeights.ts:113-114` (`rescaleLayout` calling `templateRowUnits` for both sizes); callers `useMontageGrid.ts:224`, `:238-241`, `:402-405`; the monitor map comes from `cappedMonitors`, which is one page when paging is on (`Montage.tsx:196`).
- **What is wrong:** `MontageLayoutSize` stores width and header height. The row unit a template was built with also depends on the most common monitor aspect at apply time, and `rescaleLayout` recomputes that from whichever monitors are in the map when it runs.
- **Why it matters:** If the majority aspect differs between the write and the rescale, cells stop tiling by a row. On a t1-shaped layout rescaled from 1200 px to 1600 px with two 16:9 monitors replaced by 4:3 ones, the third right-hand cell starts at row 519 while the second ends at 520, and compaction pushes a tile down. The effect is a pixel or two and is not written back.
- **Fix:** Store the aspect the row unit was built from in `MontageLayoutSize` (one optional number), and have `rescaleLayout` use it for both sizes, falling back to today's behavior when it is absent. The pattern is `sizedAt` itself: optional field, guarded by `isLayoutSize`.
- **Verification:** New case in the template-shape block of `useMontageGrid.test.ts` that reopens the page with a different majority aspect and calls `expectTemplateShape`. Red first.
- **Effort:** S (type, `layoutSize`, `rescaleLayout`).
- **Risk:** Low. A second optional persisted field to guard. CI-verifiable.
- **Contracts:** Settings, I1, P2.

### P4-6  The shared menu changes markup for callers that did not ask for it

- **Severity:** LOW, confirmed. Cosmetic.
- **Site:** `app/src/components/common/GridColumnsMenu.tsx:120` and `:176` (`role="group"` wrappers), `:37` versus `:58` (`icon` widened, `customIcon` still `LucideIcon`); other callers `app/src/components/events/EventMontageGridControls.tsx:51` and `app/src/components/events/context/EventContextSequence.tsx:316`.
- **What is wrong:** The preset wrapper renders for every caller. The two events callers pass no `presetsLabel`, so they get a group with no name, and their phone sheet gains `pb-2` and a nested grid. The dropdown wrappers are plain divs where the menu kit exports `DropdownMenuGroup` (`components/ui/dropdown-menu.tsx:18`).
- **Why it matters:** A few pixels of extra space in the events sheets and an unnamed group for assistive technology.
- **Fix:** Render the wrapper only when `presetsLabel` is set, use `DropdownMenuGroup` for the two dropdown groups (here and at `GridLayoutControls.tsx:273`), and give `customIcon` the widened type.
- **Verification:** `npm run lint:a11y`, `GridColumnsMenu.test.tsx`, `GridLayoutControls.test.tsx`, and the events components' tests.
- **Effort:** S (two files).
- **Risk:** Low. CI-verifiable.
- **Contracts:** I3, C1.

### P4-7  `useMontageGrid.ts` is seven lines under the file-length cap

- **Severity:** LOW, theoretical. No gate fails today. Not counted.
- **Site:** `useMontageGrid.ts` (393 lint-counted lines, 348 on `main`; cap 400).
- **What is wrong:** The next layout feature pushes the file over the cap and raises the `max-lines` count in `app/.lint-baseline.json`.
- **Why it matters:** C7 says the baseline never grows, so the next change to this hook starts with a forced refactor.
- **Fix:** Move the pure pieces out the way this branch moved the height math: `isLegacyLayout`, `areLayoutsEqual` and the swap mapping into a sibling module.
- **Verification:** `npm run lint:ratchet`; existing `useMontageGrid.test.ts` stays green.
- **Effort:** S (two files).
- **Risk:** Import churn in tests that reach `isLegacyLayout` through the hook module.
- **Contracts:** C2, C7.

Path to 10/10. Worth it: P4-1 and P4-2 in one edit, since both touch
`MontageLayoutSize`; P4-6. Not worth it: P4-7 before the next layout
feature; moving `tileHeights.ts` out of `hooks/` or `templates.ts` into a
data folder (both sit in the montage domain folder, which is what C5 asks).

## Pillar 5: Test quality and automation trust (8.4/10)

Strengths verified:

- `useMontageGrid.test.ts` uses the real settings store, seeded through
  `getState()`, and mocks only `react-i18next`.
- `applyTemplate` is asserted on values: positions, the big cell at three
  row units, the stored copy, extra monitors below, fewer monitors than
  cells.
- `rescaleLayout` is tested for drift: the t6 layout goes through 800, 1437,
  633 and back to 1200 and must equal the applied layout.
- `swapTiles` has the positive case with persistence, pinned refused, and
  inert outside edit mode.
- The new e2e steps have no fixed sleeps and no conditional pass. The t6
  step fails with a message when fewer than six tiles exist.
- The pillar agent ran `useMontageGrid.test.ts` alone: `Tests  59 passed (59)`.

A plausible bug the suite would miss: P11-1.

### P5-2  The 14 template tables have no invariant test

- **Severity:** MED, confirmed.
- **Site:** `app/src/components/montage/templates.ts:54-379` (`TEMPLATES`); `useMontageGrid.test.ts` (`expectTemplateShape`). There is no `templates.test.ts`.
- **What is wrong:** No test checks that a template's cells stay inside `cols` x `rows`, do not overlap, cover the grid, or have unique ids. The tests that lay templates out build their expected values from the same `TEMPLATES` entry they apply, and only `TEMPLATES.t1` and `TEMPLATES.t6` are referenced by name in the hook suite.
- **Why it matters:** One wrong `x` among the hand-typed cells gives two overlapping tiles, compaction pushes one down, and the user sees a template that does not match its icon. Nothing in `npm run gates` would notice. The pillar agent checked all 14 tables with a throwaway script and they are clean today.
- **Fix:** One `it.each(Object.entries(TEMPLATES))` in a new `app/src/components/montage/__tests__/templates.test.ts` asserting: every cell in bounds, no two cells share a unit square, covered squares equal `cols * rows`, ids unique, `cells[0]` has the largest area.
- **Verification:** The tables are clean, so the test is green at birth. Prove it red against a scratch violation (shift one `x` in t9), then remove the scratch in the same commit, as `agents/project/testing.md` describes for gate assertions.
- **Effort:** S (one file).
- **Risk:** None. CI-verifiable.
- **Contracts:** P2, C6, M1.

### P5-3  The page drops or keeps `sizedAt` on load and no test can tell

- **Severity:** MED, confirmed.
- **Site:** `app/src/pages/Montage.tsx:493-496` (`handleLoadLayout`); `app/src/pages/__tests__/Montage.test.tsx:129` (load stub), `:324` (`handleLoadSavedLayout: vi.fn()`).
- **What is wrong:** `handleLoadLayout` passes `saved.sizedAt` as the third argument. The page test's stub loads `{ name: 'Wall', layout: [], displayCols: 3 }` with no `sizedAt`, the hook mock is an inline `vi.fn()` nobody holds, and the test asserts only `activeLayoutName`. Removing `saved.sizedAt` leaves every unit test green.
- **Why it matters:** Without the third argument a saved template reloads through `recalcHeights` and comes back with monitor heights, which is the ragged shape `sizedAt` exists to prevent.
- **Fix:** Hold the mock in a named binding as `applyTemplateMock` does in the same file, give the stub a `sizedAt`, and assert `toHaveBeenCalledWith([], 3, { width: 800, headerPx: 32 })`.
- **Verification:** The changed test, proven red by deleting the third argument in a scratch run.
- **Effort:** S (one test file).
- **Risk:** None. CI-verifiable.
- **Contracts:** P2, C6.

### P5-4  Malformed persisted `sizedAt` is never fed to the reload path

- **Severity:** LOW, confirmed for the gap; a user reaching it is theoretical.
- **Site:** `tileHeights.ts:92-96` (`isLayoutSize`); `useMontageGrid.ts:221-227` (`fitStoredLayout`).
- **What is wrong:** `isLayoutSize` is the only validation of a persisted field, and no test names it or seeds a bad value. The untested cases are `width: 0`, a negative or string width, `null`, and a missing or negative `headerPx`. Weakening the guard to `size?.width !== undefined` stays green.
- **Why it matters:** A bad `sizedAt` that gets past a weakened guard scales every tile by a wrong ratio on open.
- **Fix:** A table test over `isLayoutSize` in the style of the `isLegacyLayout` block, plus one hook case that seeds the applied layout with a bad `sizedAt`, reopens, and expects the same layout as a bucket with no `sizedAt`.
- **Verification:** The new cases, proven red against a scratch weakening of `isLayoutSize`.
- **Effort:** S.
- **Risk:** None. CI-verifiable.
- **Contracts:** I1, P2, C6.

### P5-5  The same-column-count branch of `applyTemplate` is untested

- **Severity:** LOW, theoretical (the mutation was not run). Not counted.
- **Site:** `useMontageGrid.ts:372` (`skipRestoreRef.current = config.cols !== displayColsRef.current`).
- **What is wrong:** Every fixture starts at `gridCols: 2` and applies t1 (4 columns) or t6 (7), so the comparison is always true.
- **Why it matters:** The line carries a comment because it is easy to get wrong, and it is the one branch in `applyTemplate` no test takes.
- **Fix:** A case that starts at `gridCols: 4`, applies t1, switches `groupKey`, and expects the other group's stored layout. P2-2's test covers the same rule once the helper is shared.
- **Verification:** The new case, proven red against `= true` in a scratch run.
- **Effort:** S.
- **Risk:** None.
- **Contracts:** P2.

### P5-6  The e2e scenario asks for two monitors and its t6 step needs six

- **Severity:** LOW, confirmed.
- **Site:** `app/tests/features/montage.feature:128`; `app/tests/steps/montage.steps.ts:427`.
- **What is wrong:** The scenario opens with `I should see at least 2 monitor in montage grid`, then the t6 step asserts `tops.length` is 6.
- **Why it matters:** On a server with two to five monitors the scenario fails at the t6 step, after the t1 steps passed, and the failure reads like a layout regression.
- **Fix:** Change the precondition to `at least 6 monitor`; the step already takes the count.
- **Verification:** `npm run test:e2e -- montage.feature`.
- **Effort:** S (one line).
- **Risk:** None.
- **Contracts:** P4, testing playbook (capability skips).

### P5-8  `TemplateIcon` output is never asserted for a template

- **Severity:** LOW, confirmed.
- **Site:** `app/src/components/montage/TemplateIcon.tsx`; `GridLayoutControls.tsx:224`, `:284`.
- **What is wrong:** The column preset icons have an assertion on their drawing. The template thumbnails have none, so an icon that draws the wrong config, or no cells, passes.
- **Why it matters:** The thumbnail is the only thing that tells the user which template is which; the label is a number.
- **Fix:** In the existing templates block of `GridLayoutControls.test.tsx`, assert the t3 option's `svg` has `TEMPLATES.t3.cells.length` rects.
- **Verification:** The new assertion, proven red by a scratch change to the icon.
- **Effort:** S.
- **Risk:** None. CI-verifiable.
- **Contracts:** C6.

Path to 10/10. Worth it: P5-2, P5-3, P5-6, and the test that comes with
P11-1. P5-4 and P5-8 are cheap and can ride along. Not worth it: a second
e2e scenario for reload persistence (the unit tier covers the store write
and the reopen, and the testing playbook says not to assert the same thing
in both tiers); rewriting `Montage.test.tsx` against the real
`useMontageGrid` (its mocks of own hooks predate the branch and are held by
the quality ratchet).

## Pillar 6: Runtime performance (9.4/10)

Strengths verified:

- A swap or a template does not remount tiles. Each tile's key is `tileId`
  and the children still come from `cappedMonitors` in the same order, so no
  stream is torn down.
- The swap button is a sibling of the tile's inner div, so entering or
  leaving edit mode does not move `MontageMonitor` in the tree.
- A window resize does not write the settings store. `handleWidthChange`
  only calls `setLayout`, and it sits behind the 500 ms debounce in
  `useContainerResize.ts:57`.
- `handleWidthChange` now has an empty dependency list, so the
  ResizeObserver is not re-attached.
- A click on a tile in edit mode no longer writes the store
  (`handleDragStop` returns when the item did not move). `main` wrote the
  compacted layout on every click.
- `COLUMN_ICONS` and `TEMPLATE_ENTRIES` are built once at module scope, and
  the 19 SVGs render only while the menu or sheet is open.

### P6-1  Swap targets are rebuilt for every tile on every render in edit mode

- **Severity:** LOW, confirmed.
- **Site:** `app/src/components/montage/MontageGridSections.tsx:260-267` (`renderTile`, the `targets` prop); `TileSwapMenu.tsx:28`.
- **What is wrong:** `renderTile` runs `cappedMonitors.flatMap(...)` once per tile, so one render in edit mode does n x n work: at 75 tiles, 5,625 `tileIdFor` and `isMonitorPinned` calls for menus that are almost all closed. `MontageGridSections` is not memoized, so this repeats on every `Montage` render while editing.
- **Why it matters:** Allocation on every event-count poll, pin toggle and drag stop while editing, on top of the stream decodes. It costs nothing outside edit mode.
- **Fix:** Build the target list once per render, next to `layoutByTileId` and `globalIndexByTileId` (`MontageGridSections.tsx:178-179`), per server section when sections are grouped. Pass the same array to every `TileSwapMenu` and let the menu skip its own `tileId` inside `DropdownMenuContent`, which renders only while open.
- **Verification:** The swap tests in `Montage.test.tsx` and the `montage.feature` swap scenario stay green; they cover which targets a menu lists, pinned and cross-server exclusions included.
- **Effort:** S (two sites).
- **Risk:** Low. The pinned and same-section filters must keep the same result. CI-verifiable.
- **Contracts:** C2.

### P6-2  `swapTiles` writes the settings store from inside a `setLayout` updater

- **Severity:** LOW, confirmed in code. The double write happens under StrictMode in development only.
- **Site:** `useMontageGrid.ts:520-531` (`swapTiles`); the same shape on `main` at `:450-460` (`handleResizeStop`) and `:472-493` (`handleFillWidth`).
- **What is wrong:** The store write is a side effect inside the updater. The app renders under `StrictMode` (`app/src/main.tsx:34`), which calls updaters twice in development, so each swap persists the whole settings store twice.
- **Why it matters:** The write is idempotent, so the cost today is a duplicate persist in development. The branch added a third copy of a pattern that breaks once a write stops being idempotent.
- **Fix:** Compute the next layout, then call `setLayout` and the store write side by side, as `handleDragStop` (`:420-431`) does. `swapTiles` needs the current layout for that, from a ref mirrored like `displayColsRef` (`:133-134`). Change all three sites together or none; fixing one of three makes the file less consistent.
- **Verification:** New test in the `swapTiles` block: render the hook inside `StrictMode`, swap once, assert one store write. Red first.
- **Effort:** S for `swapTiles`, M for all three.
- **Risk:** Low. A ref updated in an effect lags the state by one render. CI-verifiable.
- **Contracts:** Stores, P2.

### P6-3  `rescaleLayout` parses monitor aspect ratios four times per tile

- **Severity:** LOW, confirmed.
- **Site:** `tileHeights.ts:113-119` (`rescaleLayout`), `:78-80` (`templateRowUnits`), `:12` (`parseAspectRatioValue`).
- **What is wrong:** One `rescaleLayout` call runs the aspect regex about 4n times (300 at 75 tiles) where `recalcHeights` on `main` ran it n times.
- **Why it matters:** It mostly does not. The call sits behind the resize debounce, a fullscreen toggle or a layout load.
- **Fix:** None now. If it shows in a profile, parse each monitor's aspect once per call into a `Map`.
- **Verification:** The existing `rescaleLayout` cases cover the output.
- **Effort:** S.
- **Risk:** Low.
- **Contracts:** C2.

Path to 10/10. Worth it: P6-1. Not worth it: P6-3; P6-2 alone; one shared
swap menu for the whole grid (it needs its own anchoring, and after P6-1 the
per-tile cost is a closed menu root); merging the two store writes in
`handleApplyTemplate` (`handleLoadLayout` and
`handleApplyGridLayoutWithClear` on `main` do the same).

## Pillar 8: Accessibility and UX robustness (8.1/10)

Strengths verified:

- `lint:a11y` is clean in the gates run.
- `TemplateIcon` is decorative (`aria-hidden="true"`, `stroke="currentColor"`),
  so it follows the theme in light and dark.
- Every template item has `aria-label` and `title` in both surfaces.
- The swap trigger is a native `<button>` with `title` and `aria-label`, and
  returns `null` when there is nothing to swap with.
- After a swap the trigger stays mounted in its tile, so focus returns to it.
- The phone sheet's column presets keep `default` over `outline` with
  `aria-pressed`.
- Templates are constants, so applying one or swapping makes no request and
  works offline.

The three MED findings below rest on classes read in source. The pixel
heights are the pillar agent's arithmetic at a 16px root and were not
measured in a browser.

### P8-1  The phone Layout sheet is now taller than a short phone and does not scroll

- **Severity:** MED, confirmed by reading (heights computed, not measured).
- **Site:** `SheetContent side="bottom"` in `GridColumnsMenu.tsx:112`; the templates block in `GridLayoutControls.tsx:206-227`; `sheetVariants` in `app/src/components/ui/sheet.tsx:42-52`.
- **What is wrong:** The bottom sheet variant is `fixed ... bottom-0` with no `max-height` and no `overflow-y`. Before the branch its content was about 472px. The branch adds a "Columns" heading, a "Templates" heading and four rows of 44px template buttons, which brings it to about 736px, plus about 52px per saved layout.
- **Why it matters:** On a 640px or 667px tall phone the part that goes off screen is the title, the close button and the first column presets, and there is no way to scroll to them.
- **Fix:** Cap the sheet and let the body scroll: `max-h-[85dvh] flex flex-col` on the `SheetContent` and `min-h-0 overflow-y-auto` on the `grid gap-2 py-4` div at `GridColumnsMenu.tsx:116`. The dialog body at `app/src/components/ui/dialog.tsx:65` is the in-repo example.
- **Verification:** An e2e step tagged for phone viewports in `montage.feature` at 360x640: open the Layout sheet and assert `montage-grid-preset-1` and the sheet's close button are inside the viewport. Red on `d7de3365` first, by hand, since `proven-red.mjs` skips e2e.
- **Effort:** S (one file, two class lists).
- **Risk:** Low. `GridColumnsMenu` has two other callers; they get a scrolling sheet only when their content is too tall. Browser check required.
- **Contracts:** I3, P2.

### P8-2  The desktop Layout menu has no height cap

- **Severity:** MED, confirmed by reading (heights computed, not measured).
- **Site:** `DropdownMenuContent` in `app/src/components/ui/dropdown-menu.tsx:73` (`overflow-hidden`, no `max-h`); the templates grid in `GridLayoutControls.tsx:271-287`; `isMobile` is `window.innerWidth < 640` (`Montage.tsx:108`); `html.tv-mode { font-size: 20px }` (`app/src/index.css:415-417`).
- **What is wrong:** The menu was about 250px. With the "Columns" heading and seven rows of templates it is about 584px, plus 32px per saved layout. Radix flips the side but does not shrink the content, and `overflow-hidden` means nothing scrolls. A phone in landscape is wider than 640px, so it gets this menu in about 390px of height; TV mode scales it by 1.25.
- **Why it matters:** Templates near the bottom are off screen and cannot be reached by pointer. On TV the D-pad can move focus to an item the user cannot see.
- **Fix:** One class on the shared content: `max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-y-auto` in place of `overflow-hidden`. `MontageKebabMenu.tsx:101` already caps one menu by hand.
- **Verification:** An e2e step at 1024x500: open the Layout menu, scroll `montage-template-option-t14` into view, assert it is inside the viewport and applies. Red on `d7de3365` first, by hand.
- **Effort:** S (one site; it also fixes P8-3).
- **Risk:** Low to medium. Every dropdown gets the cap. Check the menus with a sub-menu; `SubContent` is portaled, so the parent's `overflow-y-auto` should not clip it. Browser check required.
- **Contracts:** I3, P2.

### P8-3  The swap menu lists every other tile with no height cap

- **Severity:** MED, confirmed by reading (heights computed, not measured).
- **Site:** `TileSwapMenu.tsx:49-62`; `targets` built from all of `cappedMonitors` (`MontageGridSections.tsx:260-267`); paging is off in edit mode (`pageSize: isEditMode ? MONITOR_PAGING.off : ...`, `Montage.tsx:196`).
- **What is wrong:** Edit mode puts every monitor on one page, so a 30-monitor montage gives each tile a 29-item menu, about 940px at 32px an item, on the same uncapped primitive as P8-2.
- **Why it matters:** Part of the list is off screen for every tile, and which monitors are missing depends on where the tile sits. The swap the user wants may not be reachable.
- **Fix:** The P8-2 change covers it. If P8-2 is not taken, put the cap on this menu alone, with the width bound from P2-1.
- **Verification:** A component test cannot see layout. Manual check on a montage with 30 or more monitors, plus the P8-2 scenario.
- **Effort:** S.
- **Risk:** Low. Browser check required.
- **Contracts:** I3.

### P8-4  Every swap button has the same name, with no monitor in it

- **Severity:** LOW, confirmed.
- **Site:** `TileSwapMenu.tsx:40-41` (`aria-label={t('montage.swap_with')}`); `swap_with` in the eight locale files.
- **What is wrong:** In edit mode a keyboard or screen reader user lands on N buttons that all read "Swap with…". Nothing says which tile each one moves.
- **Why it matters:** The user has to work out the source tile by elimination from the menu that opens.
- **Fix:** Pass the monitor name: `swap_with: "Swap {{monitor}} with…"`, as `montage.alarm_status` does with `"Alarm on {{monitor}}"`. `TileSwapMenu` needs a `name` prop; all eight locales change together.
- **Verification:** Change the query in the `Montage.test.tsx` swap cases to find the button by the monitor's name. Red first.
- **Effort:** S (one component, one call site, eight locale lines).
- **Risk:** Low. CI-verifiable.
- **Contracts:** I3, C3, Localization.

### P8-5  The Layout button keeps "T6" in the language it was applied in, and "T6" is its whole accessible name

- **Severity:** LOW, confirmed.
- **Site:** `Montage.tsx:472-475` (`handleApplyTemplate` stores the translated string in `activeLayoutName`); `GridLayoutControls.tsx:132` (`templateShortName`); `GridColumnsMenu.tsx:103` and `:166` (`aria-label={triggerLabel ? undefined : title}`).
- **What is wrong:** a) The button text is frozen at apply time: apply template 6 in English, switch to German, and the button still reads "T6" where the German short name is "V6". The field holds either the user's own text or app text and cannot say which. b) From the `sm` breakpoint up, the button's accessible name is the label alone, so a screen reader says "T6, button" and "Layout" is only the tooltip.
- **Why it matters:** a) is app text that does not follow the language setting; the spec chose it and chapter 04 documents it. b) names a control by a code the user has to already know.
- **Fix:** b) `aria-label={triggerLabel ? `${title}: ${triggerLabel}` : title}`, the same shape as the delete button's `` `${t('common.delete')}: ${saved.name}` `` in `GridLayoutControls.tsx`. a) needs a stored template id and a default in `mergeProfileSettings`; see the decisions list.
- **Verification:** b) A test in `GridLayoutControls.test.tsx` that finds the trigger by a name containing the Layout title. Red first.
- **Effort:** b) S. a) M.
- **Risk:** b) none. a) touches the Settings contract.
- **Contracts:** Localization, Settings, C3, I3.

Path to 10/10. Worth it: P8-2 (one class, fixes P8-3 and every later long
menu), P8-1, P8-4, P8-5 b). Not worth it: P8-5 a) unless someone reports it;
announcing a swap to a screen reader (drag, resize and pin announce nothing
either, so do it when edit mode as a whole gets announcements);
two-dimensional arrow keys in the template grid; a focus-ring class on the
swap button (it keeps the browser default, like the pin beside it).

## Pillar 10: Documentation and handover (8.5/10)

Strengths verified:

- The template count is fourteen in the code, the user guide, the spec and
  `layout-menu.jpg`.
- The user guide fixed a list that was wrong on `main`: the presets are now
  "1 to 5, or Custom", which matches `presets` in `GridLayoutControls.tsx`.
- Chapter 04's resize description matches `rescaleLayout` and
  `fitStoredLayout`; the row-unit description matches `templateRowUnits`.
- The swap paragraph matches `showSwap`, the target filter, `no-drag`,
  `swapTiles` and the early return in `handleDragStop`.
- Both screenshots were retaken and agree with their text; the shot list
  gained a `layout-menu` entry.
- No em-dash in any added doc line; the `docs` CI job passes.

The stale PR body is P3-1. The doc sentence about monitors added later is
covered by P11-1.

### P10-2  The developer guide lost its "Toolbar toggle" subsection while the feature is still there

- **Severity:** MED, confirmed.
- **Site:** `docs/developer-guide/04-pages-and-views.rst`, where "Templates" now starts; removed in commit `04be3e85`.
- **What is wrong:** The diff deletes the six-line "Toolbar toggle" subsection (`settings.montageShowToolbar`, i18n key `montage.toggle_toolbar`) and puts "Templates" in its place. The setting is still in `app/src/stores/settings.ts:197` and `:524`. After the branch, `montageShowToolbar` appears nowhere under `docs/developer-guide`.
- **Why it matters:** The developer guide no longer says where the montage toolbar's visibility is stored or which control flips it, and the user guide still tells people to use the eye icon.
- **Fix:** Restore the subsection next to "Templates", text as in `git show 21dc4955:docs/developer-guide/04-pages-and-views.rst`. Check its control list against the current toolbar while restoring.
- **Verification:** `sphinx-build -W -b html docs <out>`; `npm test` for the heading and em-dash gates.
- **Effort:** S (one site).
- **Risk:** None beyond the doc build.
- **Contracts:** P10.

### P10-4  Chapter 12 does not cover the new `GridColumnsMenu` props

- **Severity:** LOW, confirmed.
- **Site:** `docs/developer-guide/12-shared-services-and-components.rst:1846-1856`; `GridColumnsMenu.tsx:34-66`.
- **What is wrong:** The chapter's prop list names neither `presetsLabel` nor the widened `icon` type, and says the montage wrapper uses the extras "for saved layouts and the save action"; it now also renders the templates there.
- **Why it matters:** Two events components share this menu, and the chapter is where a developer checks its props before reusing it.
- **Fix:** Add `presetsLabel` and the icon type to the prop sentence, and "templates" to the extras sentence, following the existing sentence for `showGridColsAttr`.
- **Verification:** `sphinx-build -W`; grep each named prop in `GridColumnsMenu.tsx`.
- **Effort:** S.
- **Risk:** None.
- **Contracts:** P10.

### P10-5  The aspect-ratio snippet no longer matches the function the text names

- **Severity:** LOW, confirmed.
- **Site:** `docs/developer-guide/04-pages-and-views.rst:374-387`.
- **What is wrong:** The branch re-pointed the sentence to `tileHeights.ts` and kept the snippet. The snippet's line `videoPx + MONTAGE_GRID.cardHeaderHeightPx` is not in the code, which reads `videoPx + headerPx` (`tileHeights.ts:58`). The arithmetic also moved from `calculateHeightUnits` into `heightUnitsForAspect`.
- **Why it matters:** The documentation playbook says examples must grep-hit the code. The header allowance is a parameter (0 in fullscreen), which is the reason `rescaleLayout` exists; the snippet shows it as a constant.
- **Fix:** Use `videoPx + headerPx` in the snippet and say the arithmetic sits in `heightUnitsForAspect`, which `calculateHeightUnits` and `templateRowUnits` both call.
- **Verification:** Grep each snippet line in `tileHeights.ts`; `sphinx-build -W`.
- **Effort:** S.
- **Risk:** Line 927 of the same chapter repeats the old sum and is untouched by the branch; fixing it too is optional.
- **Contracts:** P10.

### P10-6  The spec still says "Fill Width" and "after the saved layouts"

- **Severity:** LOW, confirmed.
- **Site:** `docs/superpowers/specs/2026-12-10-montage-templates.md` (the What list, the Keeping the shape list, the Swap menu section).
- **What is wrong:** The spec names the button "Fill Width" twice; the branch's last commit renamed it "Fill window". It puts the templates "after the saved layouts"; they follow Save layout. The Swap menu section opens with the tap-to-swap version that was replaced.
- **Why it matters:** The PR body links this file as the spec, and it is the source for rewriting the body (P3-1).
- **Fix:** "Fill window" at both sites, "after Save layout", and shorten the history sentence to the reason for a button.
- **Verification:** `grep "Fill Width"` on the spec returns nothing.
- **Effort:** S.
- **Risk:** None.
- **Contracts:** P10.

### P10-7  User guide: the edit shot's alt text omits the swap button, and one new sentence says "All mode"

- **Severity:** LOW, confirmed.
- **Site:** `docs/user-guide/montage.md:100` (alt text), `:131`, `:66`.
- **What is wrong:** The alt text for `edit.jpg` lists handles, "a pin on each tile and the scroll pad"; the retaken image also shows a swap button beside each pin. Line 131 says "In All mode each entry also names its server", while the page says "While aggregating" elsewhere. The `layout-menu.jpg` alt says "Save layout"; the button reads "Save Layout".
- **Why it matters:** The alt text is what a screen reader user gets for the image, and it leaves out the control the paragraph is about.
- **Fix:** Add "a pin and a swap button on each tile" to the alt; change line 131 to "While aggregating, each entry also names its server"; "Save Layout" in the alt at line 66.
- **Verification:** `sphinx-build -W`; `docs-screenshots.test.ts` still passes.
- **Effort:** S.
- **Risk:** None.
- **Contracts:** P10, I3.

### P10-8  New file mentions in chapter 04 are not linked

- **Severity:** LOW, confirmed.
- **Site:** `docs/developer-guide/04-pages-and-views.rst:374`, `:454`, `:456`.
- **What is wrong:** `tileHeights.ts`, `templates.ts` and `TemplateIcon` appear as plain literals on first use. The same section links `TileSwapMenu.tsx`.
- **Why it matters:** The playbook's style rule says to link file mentions on first use, and the three files are new.
- **Fix:** Link each on first mention the way the `TileSwapMenu` mention does.
- **Verification:** `sphinx-build -W`.
- **Effort:** S.
- **Risk:** Links point at `blob/main`, so they 404 until the PR merges.
- **Contracts:** P10.

Path to 10/10. Worth it: P10-2; P10-4 to P10-7 in one docs commit. Not
worth it: a call-flow trace for "pick a template" (the playbook allows a new
trace only for a main journey, and chapter 04 walks the path); moving the
`TileSwapMenu` and `TemplateIcon` text to chapter 05; P10-8 before merge.

## Pillar 11: Error handling and trust boundaries (8.9/10)

The diff adds no `catch` body, no network call and no IPC. The trust
boundary it touches is persisted settings read back from storage.

Strengths verified:

- `isLayoutSize` (`tileHeights.ts:92`) takes `unknown` and rejects a
  missing, `null`, zero, negative, `NaN`, `Infinity` or string `width`. Both
  readers of a stored size go through `fitStoredLayout`.
- A rejected size falls back to `recalcHeights`, which is what `main` did
  for every layout.
- The scale in `rescaleLayout` divides by `templateRowUnits`, which ends in
  `Math.max(2, Math.ceil(unit))`, so it cannot divide by zero.
- A monitor with zero, missing or non-numeric `Width` or `Height` gets 9/16.
- Stored tile ids that no longer match a monitor are dropped before the
  rescale.
- `swapTiles` returns the previous layout when either id is absent, when
  both are the same tile, outside edit mode, with no profile, and when
  either tile is pinned.
- Every layout write is one synchronous `set`, and the wrapper attaches
  `sizedAt` to the same patch as `workingLayout`, so the two cannot be
  written apart.
- A saved layout survives a template or a swap: both write only
  `workingLayout` and `gridCols`.

### P11-1  A monitor that joins after a template is applied takes a template cell

- **Severity:** MED, confirmed. Two pillar agents each ran react-grid-layout 1.5.3's own `compact()` on the hook's output and got the same result. Not run in the app.
- **Site:** `useMontageGrid.ts:293-309` (monitor-list effect, `buildDefaultLayout` call at `:306`) and `:275` (restore effect); `buildDefaultLayout` starts tiles at `x: 0, y: 0` (`:193-194`); the spec's "Monitors added later land the same way"; `docs/user-guide/montage.md:91-92` ("and so do cameras added later").
- **What is wrong:** `applyTemplate` offsets its extra tiles by `below = config.rows * rowUnit` (`:366-368`). The two paths that add a monitor later do not: the new tile is appended at `y: 0`, on top of the big cell. With t1 and eight monitors plus one added tile, compaction puts the new tile at column 0, row 3 and moves `bottom-0` to row 4.
- **Why it matters:** Un-hiding a monitor from the kebab menu, a monitor created on the server, a second server answering late while aggregating, and a stored layout that lacks a current monitor all go through these two sites, and each one breaks the template's bottom row. The spec and the user guide say the tile lands below. The in-memory layout keeps the overlapping coordinates, so a swap right after persists them. No test covers it.
- **Fix:** Start late tiles below the existing layout at both sites: add the layout's bottom edge (`Math.max(0, ...items.map((item) => item.y + item.h))`) to each default tile's `y`, the way `applyTemplate` does with `below`. Do not reach for `preventCollision`; see Non-findings.
- **Verification:** New tests in `useMontageGrid.test.ts` under `applyTemplate`: apply t1 with eight monitors, rerender with a ninth, assert the ninth tile's `y` is at least `4 * rowUnit` and tiles one to eight are unchanged; the same assertion for a reopen with a stored template layout plus one unknown monitor. Both red on `d7de3365` first with `node scripts/proven-red.mjs`. The doc sentences then hold as written.
- **Effort:** S (two sites, one expression, two tests).
- **Risk:** Low. Vertical compaction pulls a tile up into free space, so plain column layouts render as before; the tests must cover a column layout too. CI-verifiable.
- **Contracts:** I1, P2, P7, P10.

### P11-2  A tile sized from its monitor stops following the monitor after the server changes it

- **Severity:** LOW, confirmed by reading.
- **Site:** `tileHeights.ts:119` (`rescaleLayout`), reached from `useMontageGrid.ts:224`.
- **What is wrong:** `rescaleLayout` decides a tile is monitor-sized by comparing its stored `h` to the height computed from the monitor as the server reports it now. If the monitor's resolution or orientation changed since the layout was written, the comparison fails, the tile is treated as a template cell, and its old height is scaled. On `main` every open rebuilt heights from the monitors, so the tile corrected itself.
- **Why it matters:** After a monitor is rotated or its resolution changes in ZoneMinder, its tile keeps the old shape on every reopen and letterboxes or crops, until the user resizes the tile, picks a column preset or uses Fill window. It affects any layout written under this version, templates or not.
- **Fix:** The cheap fix is to record it: a `ponytail:` comment at `tileHeights.ts:119` naming the ceiling, and one line in `agents/project/domain-context.md` under "Montage layout" through the self-improvement protocol (M3). The full fix shares P4-2's field: store per layout what the heights were built from.
- **Verification:** Review for the comment. For the full fix, a test that stores a column layout, changes one monitor's `Orientation`, reopens, and asserts the tile's `h` equals a freshly built height.
- **Effort:** S.
- **Risk:** None for the comment.
- **Contracts:** I1, M3, M5.

### P11-4  Applying a template with no monitors on screen wipes the working layout and applies nothing

- **Severity:** LOW, confirmed by reading.
- **Site:** `useMontageGrid.ts:354` (`applyTemplate`); `Montage.tsx:472` (`handleApplyTemplate`).
- **What is wrong:** `applyTemplate` guards only on `profileId`. The toolbar stays up when every monitor is hidden (`Montage.tsx:749` renders the empty state under it), so a template picked then writes `workingLayout: []` and the template's `gridCols`, and the page sets `activeLayoutName` to "T6". When monitors come back, the restore effect sees an empty stored layout and builds a plain column grid under a button that reads "T6". `handleApplyGridLayout` has the same gap on `main`.
- **Why it matters:** The user's hand-arranged working layout is replaced by an empty one, and the label claims a template that was never laid out.
- **Fix:** Return early in `applyTemplate` when `monitors.length === 0`, and have it return whether it applied so `handleApplyTemplate` skips the `activeLayoutName` write. The guard in `handleResizeStop` (`useMontageGrid.ts:438`, "stay inert rather than half-applying it") is the pattern.
- **Verification:** New hook test: `applyTemplate` with an empty monitor list writes nothing. New page test: the Layout button keeps its previous name. Red first.
- **Effort:** S (two sites).
- **Risk:** Low. CI-verifiable.
- **Contracts:** I2, P2.

### P11-5  One tap on a template replaces an unsaved layout, with no way back

- **Severity:** LOW, confirmed.
- **Site:** `GridLayoutControls.tsx:217` and `:277` (template buttons); `useMontageGrid.ts:376`.
- **What is wrong:** A template overwrites `workingLayout` and `gridCols` at once. A layout the user dragged into place and never saved is gone; saved layouts are untouched. A column preset and a saved-layout load do the same on `main`, but the branch adds fourteen icon-only buttons directly under Save layout, in the phone sheet too.
- **Why it matters:** I2 asks for a recovery path on a destructive operation. A mis-tap in a grid of small icons costs every drag and resize since the last save.
- **Fix:** An undo action on a toast that restores the previous `workingLayout`, `gridCols`, `sizedAt` and `activeLayoutName`; `app/src/hooks/useNotificationAllModeToasts.tsx` shows a sonner toast with an `action`. It is a UX choice and needs the maintainer's approval first (P7), and it should cover column presets as well or neither.
- **Verification:** New page test: apply a template, click the toast action, assert the bucket equals its prior value. Red first.
- **Effort:** M (hook returns the previous bucket, page toast, eight locale strings).
- **Risk:** Low. A new locale key in every locale.
- **Contracts:** I2, P7, C3.

Path to 10/10. Worth it: P11-1, P11-4, P11-2 as a comment and a playbook
line. Not worth it: the full fix for P11-2 before a user reports a stuck
letterbox; P11-5 unless the maintainer wants undo for presets too; an upper
bound on `sizedAt.width` (only a hand-edited blob can hold an absurd finite
width, and any column preset rebuilds the layout); guarding `rescaleLayout`
against `NaN` in a stored item (no code path writes it, and `recalcHeights`
on `main` has the same path).

## Non-findings

Things that look wrong and must stay.

- `isLayoutSize` validates `sizedAt` in `tileHeights.ts`, not in
  `mergeProfileSettings`. It returns a boolean at the single reader and
  repairs nothing. Moving it into the merge would mean rebuilding a nested
  object inside `montageByGroup`, which the Settings contract forbids.
- `handleLayoutChange` is an empty function, and the grid keeps
  `compactType: 'vertical'` with `preventCollision: false`. The domain
  playbook, Montage layout: the other values silently break resize handles,
  tried and reverted the same day (582b3a85, 1685ff90).
- The swap button has no phone variant and there is no tap-two-tiles
  gesture. The domain playbook: montage editing stays desktop-only by design
  (90a7e1da); do not re-attempt without a materially different approach. The
  spec records the tap gesture as tried and replaced.
- `TileSwapMenu` is a sibling of the tile's inner div, not a wrapper. The
  domain playbook: react-grid-layout clones every child with its own ref,
  which replaces a ref put on that element.
- The montage renders up to about 75 tiles with no virtualization and no
  position-based stream gating. Paging (`monitorsPerPage`) is the sanctioned
  bound; the IntersectionObserver approach is in the out-of-scope ledger
  (#507, #512 to #515).
- `rescaleLayout` decides whether a tile is monitor-sized by comparing
  heights. The spec's "Keeping the shape" section defines it that way. Its
  ceiling is P11-2.
- Template items show no pressed or checked state. The spec says a template
  is a one-shot starting layout, and the Controls contract covers pressed
  pairs only.
- `templates.ts` spells out every cell of 14 templates with no generator.
  The file header gives the reason, and a generator would have one caller.
- The sheet and dropdown variants use different elements (`Button` and
  `DropdownMenuItem`) for the same entry. That split is `GridColumnsMenu`'s
  design.
- `swapTiles` checks pins again although the button and the target list
  already filter them. The hook writes the layout, so its guard stays.
- `handleDragStop` returns early when the tile did not move. It is the
  spec's fix for a click persisting the compacted layout, and it has a test.
- With paging on, a template fills its cells from the current page only. A
  column preset builds from the same list on `main`.
- `Montage.test.tsx` mocks `useMontageGrid` and other own hooks. They
  predate the branch and are counted by the quality ratchet; the branch
  added none.
- The new scenario is tagged `@web` only, and device e2e is manual.
- `tilesBeforeSwap` is module-level state in the step file. The suite runs
  with one worker.
- Screenshot files are committed in the PR. The project rule requires
  retaking them with the UI change.
- The user guide says "camera". The glossary exempts user-facing copy.

## Pre-existing defects seen on the way

Out of scope and unscored. They are listed so nobody re-finds them.

- `handleApplyGridLayout` and `handleLoadSavedLayout` set
  `skipRestoreRef.current = true` unconditionally (on `main` at
  `useMontageGrid.ts:326` and `:345`). Applying the current column count, or
  loading a saved layout with it, leaves the flag set, and the next group
  switch skips its restore. Traced by two agents, not reproduced. P2-2's
  helper and test would settle and fix it.
- `recalcHeights` clamps `x` with the unclamped width (P2-3's older copy).
- Two numeric aspect helpers: `parseAspectRatioValue` (`tileHeights.ts`) and
  `computeNumericAspectRatio` (`MonitorHoverPreview.tsx:34-45`).
- The header comment of `useMontageGrid.ts` still says "fixed 12-column
  internal grid" and "1–5".
- `handleResizeStop` and `handleFillWidth` write the store inside a state
  updater (the pattern P6-2's new copy follows).
- The pin button has a `title` and no `aria-label`.
- Stale developer-guide lines the branch did not touch: the
  `currentProfileRef` snippet in chapter 04, the `index.ts` export list in
  chapter 05, "keyed by `Monitor.Id`" in `call-flows.rst`, and line 927 of
  chapter 04.

## Phased execution plan

Ordered by risk reduced per unit of effort.

Phase 0, before merge, no code:

1. P3-1. The maintainer amends #631's acceptance lines; the PR body is
   rewritten from the spec. Do this first: every later commit's `Refs #631`
   then points at acceptance lines that describe the feature.
2. Run `npm run test:e2e -- montage.feature` and record the result. The new
   scenario has no recorded passing run. Only one e2e run per working tree.
3. P3-3 at merge time: squash, both authors kept. Merging needs approval.

Phase 1, confirmed behavior defects, each with a test proven red first:

4. P11-1. Two sites, two tests. Its tests are the missing coverage the test
   pillar asked for, and the doc sentences then hold.
5. P8-2, which also fixes P8-3, together with P2-1 on the swap menu. Check
   every dropdown with a sub-menu in a browser afterwards.
6. P8-1. Check the two events sheets in a browser.
7. P11-4.
8. P1-1. Do it before P4-1 and P4-2, which touch the same stamp.

Phase 2, tests that guard what exists (gate against the code as it is; none
of these should turn red on the current branch except by scratch mutation):

9. P5-2, P5-3, P5-4, P5-6, P5-8.

Phase 3, cleanups with no behavior change, covered by existing gates:

10. P2-2 (its test settles the pre-existing stale-flag case; expect it red),
    then P2-3.
11. P2-4, P2-7, P3-4, P3-5, P1-3, P1-4, P4-6, P6-1.
12. P8-4 and P8-5 b) (eight locales change together for P8-4).
13. Docs in one commit: P10-2, P10-4, P10-5, P10-6, P10-7. Run
    `sphinx-build -W -b html docs <out>` before pushing.

Phase 4, needs the maintainer's decision first (P7):

14. P11-5: undo for templates and column presets, or neither.
15. P3-8: per-server templates when sections are grouped, or one sentence
    in the user guide.
16. P8-5 a): store the template id and translate at render, or leave the
    label as the spec chose it.
17. P4-2 with P11-2, and P4-1: widen `MontageLayoutSize` and tighten the
    patch type, or record the ceiling with a `ponytail:` comment and a
    domain-playbook line through the self-improvement protocol.

Deferred or not worth doing: P6-3; P6-2 unless all three sites change
together; P2-5 beyond a class constant; P4-7 until the next layout feature;
P5-5 once P2-2's test exists; P10-8 until after merge.

Device pass: none of these items is native. P8-1, P8-2 and P8-3 need a
browser at phone, short-window and TV sizes; jsdom has no layout.

## Notes for the executing agent

- Work on `pr-632`. It is a cross-repository PR branch; do not open a second
  PR for the same issue (P1). Commits carry `Refs #631`. No closing keyword
  until the maintainer confirms. Do not merge (P8).
- One logical change per conventional commit (P5). A fix and its test go in
  the same commit; a docs batch is its own commit.
- Every behavior change starts with a failing test (P2). For unit tests run
  `node scripts/proven-red.mjs <base> <head>` and check whether the red was
  an assertion or a missing symbol. For e2e, prove red by hand as
  `agents/project/testing.md` describes: stash the source file, `npx bddgen`,
  `npx playwright test --grep "<scenario name>"`, then pop the stash. A new
  gate-style test (P5-2) is proven red against a scratch violation that is
  removed in the same commit.
- Per commit, run the suites the change touches: `npx vitest run` on
  `src/components/montage` and `src/pages/__tests__/Montage.test.tsx`, plus
  `npx tsc -b` for test changes, since vitest does not type-check. Run
  `npm run gates` from `app/` once before pushing. Run gates bare, never
  through a pipe or an output wrapper.
- Locale changes update all eight files together (C3), and labels must fit
  320px.
- Do not raise `app/.lint-baseline.json` or `app/.quality-baseline.json`.
  `useMontageGrid.ts` is at 393 lint-counted lines against a cap of 400;
  P1-1, P11-1 and P2-2 add lines, so P2-2's helper or P4-7's move may have to
  land first to stay under it.
- Do not commit incidental native build-number bumps.
- UI changes that alter what the user guide shows retake the screenshot in
  the same commit. P8-1 and P8-2 change scroll behavior only and should not
  need new shots; look at `layout-menu.jpg` and `edit.jpg` after them anyway.
- Never change `compactType` or `preventCollision`, never add
  position-based stream gating, never add a phone or touch variant of the
  swap menu, and never move the `sizedAt` check into `mergeProfileSettings`.
  The Non-findings section gives the reason for each.
- Instruction files (`AGENTS.md`, `AGENTS.project.md`, `agents/**`) change
  only through the self-improvement protocol (M3). The domain-playbook line
  in P11-2 is proposed in the same PR as its `ponytail:` comment, for the
  maintainer to accept or reject.
- The Phase 4 items need an answer from the maintainer before any code.
