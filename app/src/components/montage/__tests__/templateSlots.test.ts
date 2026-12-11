import { describe, expect, it } from 'vitest';
import { asProfileId, type MonitorData } from '../../../api/types';
import { swapSlots, pickSlot, slotsFor, templateTiles, tilesInOtherSlots } from '../templateSlots';

describe('slotsFor', () => {
  it('returns the named template\'s own map', () => {
    expect(slotsFor({ t1: { big: '5' }, t2: { big: '6' } }, 't2')).toEqual({ big: '6' });
  });

  it('reads a missing template, or a value that is not a map, as empty', () => {
    expect(slotsFor({}, 't1')).toEqual({});
    expect(slotsFor(undefined, 't1')).toEqual({});
    expect(slotsFor({ big: '5' } as never, 'big')).toEqual({});
  });
});

describe('swapSlots', () => {
  it('swaps two occupied slots', () => {
    expect(swapSlots({ a: '1', b: '2' }, 'a', 'b')).toEqual({ a: '2', b: '1' });
  });

  it('moves an occupied slot into an empty one', () => {
    expect(swapSlots({ a: '1' }, 'a', 'b')).toEqual({ b: '1' });
  });

  it('moves the target into the source when the source is empty', () => {
    expect(swapSlots({ a: '1' }, 'b', 'a')).toEqual({ b: '1' });
  });

  it('leaves the map untouched when both slots are empty', () => {
    expect(swapSlots({}, 'a', 'b')).toEqual({});
  });
});

describe('pickSlot', () => {
  it('stores the tile id as given', () => {
    expect(pickSlot({}, 'a', 'p1:5')).toEqual({ a: 'p1:5' });
    expect(pickSlot({}, 'a', '5')).toEqual({ a: '5' });
  });

  it('clears only the named slot when the pick is null', () => {
    expect(pickSlot({ a: 'p1:5', b: 'p2:6' }, 'a', null)).toEqual({ b: 'p2:6' });
  });
});

describe('tilesInOtherSlots', () => {
  it('returns every tile id except the edited slot\'s own', () => {
    expect([...tilesInOtherSlots({ a: '5', b: '6', c: 'p3:7' }, 'a')]).toEqual(['6', 'p3:7']);
  });
});

describe('templateTiles', () => {
  const monitor = (id: string, profileId?: string): MonitorData & { profileId?: ReturnType<typeof asProfileId> } => ({
    Monitor: { Id: id, Name: `Cam ${id}` } as MonitorData['Monitor'],
    Monitor_Status: null as unknown as MonitorData['Monitor_Status'],
    ...(profileId ? { profileId: asProfileId(profileId) } : {}),
  });
  const cells = [
    { i: 'big', x: 0, y: 0, w: 2, h: 2 },
    { i: 'right-0', x: 2, y: 0, w: 1, h: 1 },
    { i: 'right-1', x: 2, y: 1, w: 1, h: 1 },
  ];

  it('lists the slotted tiles in slot order, skipping slots whose tile is absent', () => {
    const tiles = [monitor('1'), monitor('2'), monitor('3')];
    const shown = templateTiles(cells, { 'right-1': '1', big: '3', 'right-0': '9' }, tiles);
    expect(shown.map((t) => t.Monitor.Id)).toEqual(['3', '1']);
  });

  it('matches All-mode tiles by profileId:monitorId', () => {
    const tiles = [monitor('1', 'home'), monitor('1', 'shed')];
    const shown = templateTiles(cells, { big: 'shed:1' }, tiles);
    expect(shown.map((t) => t.profileId)).toEqual(['shed']);
  });
});
