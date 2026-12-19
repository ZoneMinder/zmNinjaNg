# Montage templates and the swap menu

## Why

The montage grid is free-form: every tile is dragged and resized by hand, and
each layout the user wants has to be built from scratch. For the common case
of "one big monitor plus a ring of small ones" that is a lot of work for a
result the app could produce itself (#631). Rearranging an existing layout
has the same cost: putting a different monitor in the big tile takes two
drags and two resizes.

## What

- Fourteen templates in the toolbar's Layout menu, after the saved
  layouts. Picking one writes an ordinary free-form layout in the template's
  shape. Nothing about the page changes mode: edit, drag, resize, Fill
  Width, Save layout, saved layouts, paging, the All-mode stream cap,
  viewport gating and server sections work on it as on any layout.
- A swap menu in edit mode, in any free-form layout: each tile's swap
  button lists the other monitors, and picking one makes the two trade
  places.

## How

### Template definition

`app/src/components/montage/templates.ts` holds `TEMPLATES`, a map from a
short id (`t1` ... `t14`) to a `TemplateConfig`:

```ts
interface TemplateConfig {
  cols: number;
  rows: number;
  cells: TemplateCell[]; // { i, x, y, w, h } in template units, big cells first
}
```

`TemplateIcon` draws the cells as the menu thumbnail. `templateItems` turns
a template and a list of tile ids into grid items.

### Applying a template

`useMontageGrid` gains `applyTemplate(config)`:

- Display columns become `config.cols`, so one template unit is one display
  column (`COL_SUBDIVISION` grid columns).
- Monitors take the cells in montage order (the order the grid already uses
  for its tiles), cell `i` for monitor `i`, so the big cell gets the first
  monitor. With fewer monitors than cells the last cells are absent.
- A cell's `x`, `y`, `w` and `h` all come from the template. One template
  row is the height of a one-column tile of the aspect most common among the
  montage's monitors (the first monitor's on a tie, 9/16 with none), so a
  three-row cell is exactly three one-row tiles tall. A monitor's video
  letterboxes or crops inside its cell by the Fit setting; heights are not
  taken from the monitors, since a big cell (6x3 is 2:1) matches no monitor
  and the cells beside it would end at another height. The page scrolls.
- Monitors past the last cell get default one-column tiles below the
  template. Monitors added later land the same way, through the existing
  monitor-list effect.
- The result persists like a column preset (`gridCols` and
  `workingLayout`), and the page sets `activeLayoutName` to the template's
  short translated name ("T6"), so the Layout button reads that until a
  column count or another layout replaces it.

The menu shows no checked state for templates, since a template is a
one-shot starting layout. Save layout stays in the menu.

### Keeping the shape

A template's heights aren't its monitors', so nothing may rebuild them from
the monitors afterwards:

- A window resize or a header change (fullscreen) re-fits the layout with
  `rescaleLayout` instead of rebuilding it, scaling from the width it was last
  sized for. A tile at its monitor's height for the old size gets its
  monitor's height for the new one, which is what a rebuild would give, so the
  column grid is unchanged. Any other tile, and every tile's `y`, scales by
  the ratio of the new template row unit to the old, so template cells stay
  whole row units.
- Every layout write records `sizedAt` (`{ width, headerPx }`) on the group
  bucket, and a saved layout records it too. Opening the page and loading a
  saved layout re-fit the stored layout from that size. A layout with no
  `sizedAt`, stored before it existed, is rebuilt from its monitors as before.
- Paths that build a layout still size from the monitors: a column preset,
  a newly added monitor, a tile the user resizes, and Fill Width.

### Swap menu

A first version swapped by tapping one tile and then another. That gesture
had nothing on screen to suggest it, so it was replaced by a button.

`TileSwapMenu` puts a swap button next to the pin on every unpinned tile in
edit mode, outside fullscreen. Its menu lists the other unpinned tiles on
the grid in montage order, by monitor name, with the server name when an
aggregate is current. A pick calls `swapTiles(a, b)`. The button carries `no-drag` so the
grid does not start a drag on it, and the menu content stops clicks from
bubbling to the tile through the React tree.

`swapTiles` swaps `x`, `y`, `w` and `h` as they are and persists like a
drag, so a swap keeps the layout's shape, a template's included. Pinned
tiles cannot be swapped. `handleDragStop` returns early when the tile ends
where it started, so a press that moved nothing does not write the grid's
compacted layout.

### Template lock

Asked for on #631 (L1 to L8 in the comment there): a lock that keeps an
applied template's cells fixed. The bucket stores `templateKey`,
`templateSlots` (one tile id per cell) and `templateLocked`. Locked, the grid
shows the template's cells filling the window (one grid row per template
row, the row height set from the visible height) and nothing moves, a cell
whose monitor is gone shows empty, and monitors past the last cell are
hidden. Each tile's swap menu, and an empty cell's picker, lists every
visible monitor with a thumbnail; a pick changes `templateSlots`. Unlock
writes the cells as an ordinary layout and the hidden monitors stay hidden.
Any applied template shows only its cells' monitors plus `templateExtras`,
which edit mode's Add monitor menu adds to while unlocked. The lock survives
a column layout, so the next template applies locked.

Fill empty cells (refs #643): while locked, the Layout menu's Templates
section offers **Fill empty cells** when a cell is empty and a visible monitor
is in no cell. `fillEmptyCells` gives each empty cell the next such monitor
in montage order; user-hidden monitors are never used.

## Tests

- `useMontageGrid.test.ts`: template layout math (cell positions, big tile
  height, extra monitors below, fewer monitors than cells), the t6 shape
  (right column and bottom row level with the big cell) at apply, through
  resizes and back with no drift, in fullscreen, on reopening the page and on
  loading a saved copy, t1/t11/t14 cells in whole row units, the most common
  aspect choosing the row unit, a column layout matching freshly built
  camera heights across five widths and back, swap (whole rectangles traded,
  persisted, pinned refused, inert outside edit mode), and a drag that moved
  nothing writes nothing.
- `GridLayoutControls.test.tsx`: templates in the dropdown and the phone
  sheet apply the picked config and close the menu; Save layout is offered.
- `Montage.test.tsx`: the page names the layout after the template and saves
  a layout with its `sizedAt`;
  the swap menu calls `swapTiles` with the two picked ids, leaves pinned
  tiles out and gives them no button, and names the server for an aggregate.
- `montage.feature`: pick template 1, the first tile is about three times as
  wide as the second, Save layout is offered; pick template 6, its right
  column's last tile and its big cell end level with the bottom row, and the
  Layout button reads "T6"; in edit mode the first tile's swap menu
  swaps it with the second.
- `template-lock.test.ts`: reading stored slots, empty cells, picks, the
  locked layout, and the layout unlock keeps.
- `Montage.test.tsx` (locked template), `GridLayoutControls.test.tsx`
  (template lock): the slots recorded on apply and followed on a swap,
  hidden monitors, thumbnails in the swap menu, the empty cell picker, unlock,
  and the lock toggle and icon.
- `montage.feature`: lock template 3, only the cells' monitors show, no tile
  can be resized, the swap menu lists every other monitor with a thumbnail,
  unlock keeps the same monitors, a column layout shows them all, and the
  lock is still on for the next template.
