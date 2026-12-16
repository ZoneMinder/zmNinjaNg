import { describe, expect, it } from 'vitest';
import type { Monitor } from '../../../api/types';
import { TEMPLATES } from '../templates';
import { COL_SUBDIVISION } from '../hooks/useMontageGrid';
import {
  cellTileIds,
  isEmptySlotId,
  lockedLayout,
  packSection,
  placeInCell,
  readTemplate,
  slotsFor,
  swapInSlots,
  templateKeyOf,
  unlockedLayout,
} from '../template-lock';

describe('readTemplate', () => {
  it('reads a stored template with its slots and lock', () => {
    const slots = ['1', '2', '', '4', '', ''];
    expect(readTemplate({ templateKey: 't2', templateSlots: slots, templateLocked: true })).toEqual({
      key: 't2',
      config: TEMPLATES.t2,
      slots,
      extras: [],
      locked: true,
    });
  });

  it('reads the extra tiles added to an unlocked template, dropping malformed and duplicate ids', () => {
    expect(readTemplate({ templateKey: 't3', templateExtras: ['7', 3, '7', '', '8'] as unknown as string[] })?.extras)
      .toEqual(['7', '8']);
    expect(readTemplate({ templateKey: 't3', templateExtras: 'x' as unknown as string[] })?.extras).toEqual([]);
  });

  it('pads short slot lists and trims long ones to the template cells', () => {
    expect(readTemplate({ templateKey: 't3', templateSlots: ['1'] })?.slots).toEqual(['1', '', '', '', '', '']);
    expect(readTemplate({ templateKey: 't3', templateSlots: ['1', '2', '3', '4', '5', '6', '7'] })?.slots)
      .toEqual(['1', '2', '3', '4', '5', '6']);
  });

  it('treats malformed stored values as no template or as empty slots', () => {
    expect(readTemplate(undefined)).toBeNull();
    expect(readTemplate({ templateKey: 'nope', templateSlots: [] })).toBeNull();
    expect(readTemplate({ templateKey: 42 as unknown as string })).toBeNull();
    expect(readTemplate({ templateKey: 't3', templateSlots: 'x' as unknown as string[] })?.slots)
      .toEqual(['', '', '', '', '', '']);
    expect(readTemplate({ templateKey: 't3', templateSlots: [7, null, '3'] as unknown as string[] })?.slots)
      .toEqual(['', '', '3', '', '', '']);
    expect(readTemplate({ templateKey: 't3', templateLocked: 'yes' as unknown as boolean })?.locked).toBe(false);
  });
});

describe('slot helpers', () => {
  it('finds a template key from its config', () => {
    expect(templateKeyOf(TEMPLATES.t6)).toBe('t6');
    expect(templateKeyOf({ cols: 1, rows: 1, cells: [] })).toBeNull();
  });

  it('gives each template cell one tile id, empty past the last monitor', () => {
    expect(slotsFor(TEMPLATES.t3, ['a', 'b'])).toEqual(['a', 'b', '', '', '', '']);
  });

  it('marks a cell empty when its monitor is not on screen', () => {
    const ids = cellTileIds(['a', 'gone', ''], new Set(['a']));
    expect(ids).toEqual(['a', 'empty-slot-1', 'empty-slot-2']);
    expect(ids.map(isEmptySlotId)).toEqual([false, true, true]);
  });

  it('puts a hidden monitor in a cell, so the old one drops out', () => {
    expect(placeInCell(['a', 'b', ''], 1, 'c')).toEqual(['a', 'c', '']);
  });

  it('trades cells when the picked monitor already has one', () => {
    expect(placeInCell(['a', 'b', ''], 0, 'b')).toEqual(['b', 'a', '']);
  });

  it('moves a monitor into an empty cell and leaves its old cell empty', () => {
    expect(placeInCell(['a', 'b', ''], 2, 'a')).toEqual(['', 'b', 'a']);
  });

  it('follows a swap between two tiles, including one outside the template', () => {
    expect(swapInSlots(['a', 'b', 'c'], 'a', 'c')).toEqual(['c', 'b', 'a']);
    expect(swapInSlots(['a', 'b', 'c'], 'b', 'z')).toEqual(['a', 'z', 'c']);
    expect(swapInSlots(['a', 'b', 'c'], 'y', 'z')).toEqual(['a', 'b', 'c']);
  });
});

describe('locked layout', () => {
  const t3 = TEMPLATES.t3;
  const cellIds = ['1', 'empty-slot-1', '2', 'empty-slot-3', 'empty-slot-4', 'empty-slot-5'];
  const camera = { Width: '1920', Height: '1080', Orientation: 'ROTATE_0' } as Monitor;
  const monitors = new Map([['1', camera], ['2', camera]]);

  // One grid row per template row: the page sets the grid's row height so
  // the rows fill the window.
  it('puts every cell, empty ones included, one grid row per template row, and nothing moves', () => {
    expect(lockedLayout(t3, cellIds).map(({ i, x, y, w, h, isDraggable, isResizable }) =>
      ({ i, x, y, w, h, isDraggable, isResizable }))).toEqual(t3.cells.map((cell, n) => ({
      i: cellIds[n],
      x: cell.x * COL_SUBDIVISION, y: cell.y, w: cell.w * COL_SUBDIVISION, h: cell.h,
      isDraggable: false, isResizable: false,
    })));
  });

  it('unlocks into the monitor cells sized by camera rows, as an unlocked template is, without the empty ones', () => {
    const layout = unlockedLayout(t3, cellIds, monitors, 1200, 0);
    const unit = layout[1].h / t3.cells[2].h;
    expect(unit).toBeGreaterThan(1);
    expect(layout.map(({ i, x, y, w, h, isDraggable }) => ({ i, x, y, w, h, isDraggable }))).toEqual(
      [0, 2].map((n) => {
        const cell = t3.cells[n];
        return {
          i: cellIds[n], x: cell.x * COL_SUBDIVISION, y: cell.y * unit, w: cell.w * COL_SUBDIVISION,
          h: cell.h * unit, isDraggable: undefined,
        };
      })
    );
  });
});

describe('packSection', () => {
  const at = (i: string, x: number, y: number, w = 1, h = 1) => ({ i, x, y, w, h });
  const rects = (items: ReturnType<typeof at>[]) => items.map(({ i, x, y, w, h }) => [i, x, y, w, h]);

  it("closes the holes left by the other servers' cells", () => {
    // Cells 7 to 10 of template 5, the second server's share in a group.
    expect(rects(packSection([at('a', 5, 1), at('b', 3, 2), at('c', 4, 2), at('d', 5, 2)], 6)))
      .toEqual([['a', 0, 0, 1, 1], ['b', 1, 0, 1, 1], ['c', 2, 0, 1, 1], ['d', 3, 0, 1, 1]]);
  });

  it('keeps the first server on the template, big cell included', () => {
    const items = [at('big', 0, 0, 3, 3), at('a', 3, 0), at('b', 4, 0), at('c', 5, 0), at('d', 3, 1), at('e', 4, 1)];
    expect(packSection(items, 6)).toEqual(items);
  });

  it('keeps the order of the tiles it was given and their sizes, wrapping at the last column', () => {
    expect(rects(packSection([at('low', 0, 5, 2, 2), at('top', 4, 1, 5, 1)], 6)))
      .toEqual([['low', 0, 1, 2, 2], ['top', 0, 0, 5, 1]]);
  });
});
