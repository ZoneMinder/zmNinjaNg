# Montage fixed templates and click-to-swap

## Why

The montage grid is free-form: every tile is dragged and resized by hand, and
each layout the user wants has to be built from scratch. For the common case
of "one big monitor plus a ring of small ones" that is a lot of work for a
result the app could produce itself (#631). Rearranging an existing layout
has the same cost: putting a different monitor in the big tile takes two
drags and two resizes.

## What

- Fourteen fixed templates in the toolbar's Layout menu, after the saved
  layouts. Picking one writes an ordinary free-form layout in the template's
  shape. Nothing about the page changes mode: edit, drag, resize, Fill
  Width, Save layout, saved layouts, paging, the All-mode stream cap,
  viewport gating and server sections work on it as on any layout.
- Click-to-swap in edit mode, in any free-form layout: tap a tile, tap
  another, and the two trade places.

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
- A cell's `x` and `w` come from the template. Its `y` is the template row
  times the height of a one-unit tile, so vertical compaction packs the
  tiles in the template's order. `recalcHeights` sets each height from the
  monitor's aspect, as in the column grid, and the page scrolls. Mixed aspect
  ratios make the shape approximate.
- Monitors past the last cell get default one-column tiles below the
  template. Monitors added later land the same way, through the existing
  monitor-list effect.
- The result persists like a column preset (`gridCols` and
  `workingLayout`), and the page clears `activeLayoutName`.

The menu shows no active or checked state for templates, since a template is
a one-shot starting layout. Save layout stays in the menu.

### Click-to-swap

`MontageGridSections` keeps the selected tile. In edit mode a tap selects a
tile (a ring, `aria-pressed`, and a "Click another monitor to swap" toast),
a tap on a second tile calls `swapTiles(a, b)`, and a tap on the selected
tile or Escape cancels. Leaving edit mode clears the selection. Tiles stay
focusable in edit mode, and Enter or Space picks the same way.

In edit mode react-grid-layout starts a drag on every press and keeps the
release, and on touch it cancels the click. A tap is therefore read from the
grid's `onDragStart` and `onDragStop`: a drag that ended in its starting
cell within `MONTAGE_GRID.swapTapSlopPx` (8 px) of where it started. A press
on the tile's own controls is not a pick.

`swapTiles` swaps `x`, `y` and `w`, recomputes both heights from their
monitors, and persists like a drag. Pinned tiles cannot be picked or swapped.
`handleDragStop` returns early when the tile ends where it started, so a tap
does not also write the grid's compacted layout.

## Tests

- `useMontageGrid.test.ts`: template layout math (cell positions, big tile
  height, extra monitors below, fewer monitors than cells), swap (places
  traded, heights per monitor, persisted, pinned refused, inert outside edit
  mode), and a drag that moved nothing writes nothing.
- `GridLayoutControls.test.tsx`: templates in the dropdown and the phone
  sheet apply the picked config and close the menu; Save layout is offered.
- `Montage.test.tsx`: the page clears the active layout name on a template;
  tap, keyboard, Escape and moved-press cases for click-to-swap.
- `montage.feature`: pick template 1, the first tile is about three times as
  wide as the second, Save layout is offered, and two clicks in edit mode
  swap the first two tiles.
