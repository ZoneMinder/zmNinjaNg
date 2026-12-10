# Montage template layouts

## Why

The montage grid is free-form: every tile is dragged and resized by hand, and
each layout the user wants has to be built from scratch. For the common case
of "one big camera plus a ring of small ones" that is a lot of work for a
result the app could produce itself.

## What

Add a set of built-in template layouts to the montage page. A template is a
fixed grid of camera slots. The user picks one from a dropdown in the toolbar,
assigns a camera to each slot, and can swap two slots by dragging one onto the
other. A "No template" item returns to the normal free-form montage.

## How

### Template definition

`app/src/components/montage/templates.ts` holds `TEMPLATES`, a map from a
short id (`t1` ... `t14`) to a `TemplateConfig`:

```ts
interface TemplateConfig {
  cols: number;
  rows: number;
  position: TemplatePosition; // informational
  cells: TemplateCell[];      // { i, x, y, w, h } in grid units
}
```

The coordinates are explicit: each cell says where it sits and how many grid
units it spans. `buildTemplateLayout` is a one-line copy of `cells` to
`Layout[]`. This replaced the earlier arithmetic that only worked for a ring
around a top-left big camera.

### Rendering

`TemplateGrid` lays the cells out with CSS Grid (`gridTemplateColumns` and
`gridTemplateRows` over `1fr` tracks, one `span` per cell), so every cell
scales proportionally when the container is resized.

### Picking a template

`TemplatePicker` is a Radix `DropdownMenu` attached to the existing
"Templates" toolbar button. Each item shows the template id and a small
`TemplateIcon`, which is generated from the same `cells` array (so it cannot
drift from the real layout). The first item, "No template", calls
`onSelect(null)`.

### Interaction

- Clicking a slot with a camera opens that monitor, the same as clicking a
  tile in the normal montage. An empty slot opens the camera picker.
- In edit mode, dragging a tile's header onto another slot swaps the two
  cameras.
- The "..." menu on a tile in a slot offers "Change camera".
- Hidden cameras are filtered out of the slot picker and do not render in a
  slot.

### Compatibility

The normal (non-template) montage is untouched: it still uses the free-form
react-grid-layout, still renders every monitor, and still respects the
saved layouts. The template is an opt-in mode on top of it.
