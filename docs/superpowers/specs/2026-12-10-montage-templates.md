# Montage template layouts

## Why

The montage grid is free-form: every tile is dragged and resized by hand, and
each layout the user wants has to be built from scratch. For the common case
of "one big camera plus a ring of small ones" that is a lot of work for a
result the app could produce itself (#631).

## What

A set of built-in template layouts on the montage page. A template is a fixed
grid of camera slots. The user picks one from the toolbar's Layout menu,
assigns a camera to each slot (one at a time, or every empty slot at once),
and can swap two slots by dragging one onto the other. Picking a column count
or a saved layout from the same menu returns to the free-form montage with
that choice applied.

## How

### Template definition

`app/src/components/montage/templates.ts` holds `TEMPLATES`, a map from a
short id (`t1` ... `t14`) to a `TemplateConfig`:

```ts
interface TemplateConfig {
  cols: number;
  rows: number;
  cells: TemplateCell[]; // { i, x, y, w, h } in grid units, larger slots first
}
```

Each cell says where it sits and how many grid units it spans.

### State

Two keys on each montage group bucket (`MontageGroupLayout` in
`stores/settings.ts`), so a template and its cameras are kept per group like
the free-form layout:

- `activeTemplate: string | null`
- `templateSlots: Record<templateId, Record<slotId, tileId>>`

The tile id is `tileIdFor(item)`: the bare monitor id in single mode,
`profileId:monitorId` in All mode, the same key `hiddenMonitorIds` and the
free-form layout use. Each template has its own slot map, so a pick in one
never changes another. Settings v14 fills both keys into buckets stored
before templates existed. `slotsFor` in `templateSlots.ts` reads a missing
map, or a value that is not an object, as empty.

### Tile pipeline

`useMontageTemplate` (beside `useMontageGrid`) resolves the active template
(an unknown id reads as none) and, while one is on, `Montage.tsx` feeds paging the visible tiles its slots name, in slot order,
instead of every visible tile (`templateTiles`). Paging is off for templates.
From there the slotted tiles go through the same All-mode stream budget,
new-event fan-out and viewport gating as free-form tiles. A slot whose camera
is hidden, outside the group filter, skipped as offline, or past the stream
budget has no tile and renders empty.

`MontageGridSections` renders `TemplateGrid` instead of react-grid-layout, and
each filled slot through the same `renderTile` as the free-form grid. The
optional second argument adds what only a slot tile has: Change camera in the
tile menu, the edit-mode drag handle (`TemplateDragHandle`, passed through
MontageMonitor's `titleIcon` header slot), and no pin.

### Free-form layout

`useMontageGrid` takes `activeTemplate`. While it is set, the restore and
monitor-list effects, the width handler and the header-height effect leave
`layout` alone, since `monitors` then holds only the slotted tiles. The
restore effect re-runs when the template is turned off and rebuilds the
layout from `workingLayout` at the current width.

The column presets and saved layouts rebuild `workingLayout` from the tiles
the grid hook holds, which in a template are only the slotted ones. Picking
one while a template is on goes through `useLayoutChoice`: it keeps the
choice in a ref, turns the template off, and applies the choice from the
effect that sees the template off, when the grid hook has every tile again.
Save layout and Fill Width are hidden while a template is on.

### Rendering

`TemplateGrid` lays the template's cells out with CSS Grid over `1fr` tracks,
one `span` per cell, filling the page below the toolbar (the page does not
scroll in template mode). An empty slot is a button that opens the picker.
Dropping a dragged tile's slot id (`TEMPLATE_SLOT_DRAG_TYPE`) on another
slot swaps the two (`swapSlots`).

### Pickers

`GridLayoutControls` (the Layout menu) lists the templates after the saved
layouts: a `DropdownMenuRadioGroup` on desktop, `aria-pressed` buttons in the
phone sheet. Each shows its number and a `TemplateIcon` generated from the
same `cells`, and is named "Template N" for screen readers. The menu's button
reads "Template N" while one is on, and no column preset shows as pressed.

`TemplateSlotPicker` is a `ui/dialog` listing the page's visible tiles,
grouped by server in All mode. Tiles already in another slot of the template
are disabled. "Autofill rest", above the camera list, writes `fillEmptySlots` in one go: slots
whose camera shows are kept; every slot that renders empty (no tile, or a
tile that isn't a candidate) gets, in cell order, the next candidate not
already in a slot, sorted by server name, server id, then monitor id as a
number. Leftover cameras stay out; leftover slots stay empty. Its content
stops `pointerdown` propagation: it renders inside
the pinch-zoom container, React carries portal events up the component tree,
and on a touchscreen device use-gesture's pinch handler captures the pointer
on every pointerdown it receives.
