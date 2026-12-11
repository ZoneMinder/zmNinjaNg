import { describe, expect, it } from 'vitest';
import { swapSlots, pickSlot, otherPicksForSlot } from '../templateSlots';

describe('swapSlots', () => {
  it('swaps two occupied slots', () => {
    const slots = { a: 'mon-1', b: 'mon-2' };
    expect(swapSlots(slots, 'a', 'b')).toEqual({ a: 'mon-2', b: 'mon-1' });
  });

  it('moves an occupied slot into an empty one', () => {
    const slots = { a: 'mon-1' };
    expect(swapSlots(slots, 'a', 'b')).toEqual({ b: 'mon-1' });
  });

  it('clears the source when the target is empty', () => {
    const slots = { a: 'mon-1' };
    expect(swapSlots(slots, 'b', 'a')).toEqual({ b: 'mon-1' });
  });

  it('leaves the map untouched when both slots are empty', () => {
    expect(swapSlots({}, 'a', 'b')).toEqual({});
  });
});

describe('pickSlot', () => {
  it('stores the composite key for a profile + monitor', () => {
    expect(
      pickSlot({}, 'a', { profileId: 'p1' as never, monitorId: '5' }),
    ).toEqual({ a: 'p1:5' });
  });

  it('clears the slot when pick is null', () => {
    expect(pickSlot({ a: 'p1:5' }, 'a', null)).toEqual({});
  });

  it('does not touch other slots', () => {
    expect(pickSlot({ a: 'p1:5', b: 'p2:6' }, 'a', null)).toEqual({ b: 'p2:6' });
  });
});

describe('otherPicksForSlot', () => {
  const currentSlots = new Set(['a', 'b', 'c']);

  it('returns the picks of the other slots in the current template', () => {
    const slots = { a: 'p1:5', b: 'p2:6', c: 'p3:7' };
    const picks = otherPicksForSlot(slots, 'a', currentSlots, [], 'p1');
    expect(picks).toEqual([
      { profileId: 'p2', monitorId: '6' },
      { profileId: 'p3', monitorId: '7' },
    ]);
  });

  it('ignores slots that belong to another template', () => {
    const slots = { a: 'p1:5', old: 'p9:9' };
    const picks = otherPicksForSlot(slots, 'a', currentSlots, [], 'p1');
    expect(picks).toEqual([]);
  });

  it('filters out hidden monitors', () => {
    const slots = { a: 'p1:5', b: 'p2:6' };
    const picks = otherPicksForSlot(slots, 'a', currentSlots, ['6'], 'p1');
    expect(picks).toEqual([]);
  });

  it('degrades a bare id to the scope profile', () => {
    const slots = { a: '5', b: '6' };
    const picks = otherPicksForSlot(slots, 'a', currentSlots, [], 'p1');
    expect(picks).toEqual([{ profileId: 'p1', monitorId: '6' }]);
  });
});
