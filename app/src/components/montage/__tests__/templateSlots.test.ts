import { describe, expect, it } from 'vitest';
import { asProfileId, type MonitorData } from '../../../api/types';
import { swapSlots, pickSlot, slotsFor, templateTiles, tilesInOtherSlots, fillEmptySlots } from '../templateSlots';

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

// refs #631: "Fill empty slots" keeps every slot whose camera shows and fills
// the rest in cell order (big first) by monitor id; in All mode by server
// name, then server id, then monitor id.
describe('fillEmptySlots', () => {
  const cam = (id: string, profileId?: string, profileChip?: string) => ({
    Monitor: { Id: id, Name: `Cam ${id}` } as MonitorData['Monitor'],
    Monitor_Status: null as unknown as MonitorData['Monitor_Status'],
    ...(profileId ? { profileId: asProfileId(profileId), profileChip } : {}),
  });
  const cells = [
    { i: 'big', x: 0, y: 0, w: 2, h: 2 },
    { i: 'right-0', x: 2, y: 0, w: 1, h: 1 },
    { i: 'right-1', x: 2, y: 1, w: 1, h: 1 },
  ];

  it('fills in cell order by numeric monitor id, 2 before 10', () => {
    expect(fillEmptySlots(cells, {}, [cam('10'), cam('3'), cam('2')]))
      .toEqual({ big: '2', 'right-0': '3', 'right-1': '10' });
  });

  it('orders All-mode cameras by server name, then server id, then monitor id', () => {
    const candidates = [
      cam('1', 'p-zeta', 'Shed'),
      cam('9', 'p-beta', 'Home'),
      cam('2', 'p-alpha', 'Home'),
      cam('1', 'p-beta', 'Home'),
    ];
    expect(fillEmptySlots(cells, {}, candidates))
      .toEqual({ big: 'p-alpha:2', 'right-0': 'p-beta:1', 'right-1': 'p-beta:9' });
  });

  it('keeps slots whose camera shows and does not place that camera twice', () => {
    expect(fillEmptySlots(cells, { 'right-0': '1' }, [cam('1'), cam('2'), cam('3')]))
      .toEqual({ big: '2', 'right-0': '1', 'right-1': '3' });
  });

  it('refills a slot whose camera is no longer a candidate (hidden, filtered, offline)', () => {
    expect(fillEmptySlots(cells, { big: '7', 'right-0': '1' }, [cam('1'), cam('4')]))
      .toEqual({ big: '4', 'right-0': '1' });
  });

  it('leaves extra cameras out when there are more cameras than slots', () => {
    expect(fillEmptySlots(cells, {}, [cam('1'), cam('2'), cam('3'), cam('4')]))
      .toEqual({ big: '1', 'right-0': '2', 'right-1': '3' });
  });

  it('leaves the last slots empty when there are fewer cameras than slots', () => {
    expect(fillEmptySlots(cells, {}, [cam('5')])).toEqual({ big: '5' });
  });

  it('returns the same map when there is nothing to fill', () => {
    const full = { big: '1', 'right-0': '2', 'right-1': '3' };
    expect(fillEmptySlots(cells, full, [cam('1'), cam('2'), cam('3'), cam('4')])).toBe(full);
    const partial = { big: '1' };
    expect(fillEmptySlots(cells, partial, [cam('1')])).toBe(partial);
  });
});
