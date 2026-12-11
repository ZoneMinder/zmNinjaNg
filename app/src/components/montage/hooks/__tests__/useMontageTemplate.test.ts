import { describe, expect, it, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useCallback } from 'react';
import type { Layout } from 'react-grid-layout';
import { useMontageGrid } from '../useMontageGrid';
import { useMontageTemplate, useLayoutChoice } from '../useMontageTemplate';
import {
  useSettingsStore,
  DEFAULT_MONTAGE_GROUP_LAYOUT,
  type MontageGroupLayout,
  type ProfileSettings,
} from '../../../../stores/settings';
import { asProfileId, type MonitorData } from '../../../../api/types';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const PROFILE = 'layout-choice-profile';
const GROUP = 'A';

// Only what the grid's height maths reads.
const monitor = (id: string) =>
  ({ Monitor: { Id: id, Name: `Cam ${id}`, Width: '1920', Height: '1080', Orientation: 'ROTATE_0' } }) as MonitorData;
const all = [monitor('1'), monitor('2'), monitor('3')];

const bucket = (): MontageGroupLayout =>
  useSettingsStore.getState().profileSettings[PROFILE]?.montageByGroup?.[GROUP] ?? DEFAULT_MONTAGE_GROUP_LAYOUT;

// The page's wiring, with the real store, template hook and grid hook: the
// template hook narrows the tiles, the grid hook sees only those.
function usePage() {
  const settings = useSettingsStore((state) => state.profileSettings[PROFILE]) as ProfileSettings;
  const current = settings.montageByGroup?.[GROUP] ?? DEFAULT_MONTAGE_GROUP_LAYOUT;
  const update = useCallback(
    (patch: Partial<MontageGroupLayout>) => useSettingsStore.getState().updateMontageGroupLayout(PROFILE, GROUP, patch),
    []
  );
  const template = useMontageTemplate(current, update, all);
  const grid = useMontageGrid({
    monitors: template.tileItems,
    profileId: asProfileId(PROFILE),
    settings,
    isEditMode: false,
    groupKey: GROUP,
    activeTemplate: template.activeTemplate,
  });
  const choice = useLayoutChoice({
    activeTemplate: template.activeTemplate,
    setActiveTemplate: template.setActiveTemplate,
    applyGridLayout: grid.handleApplyGridLayout,
    loadSavedLayout: grid.handleLoadSavedLayout,
    update,
  });
  return { ...choice, setWidth: grid.handleWidthChange };
}

// refs #631: while a template is on, the grid hook holds only the slotted
// tiles. A column count or saved layout picked then must wait until the
// template is off, or it persists a layout missing every other tile (I2).
describe('useLayoutChoice', () => {
  beforeEach(() => {
    useSettingsStore.setState({ profileSettings: {} });
    useSettingsStore.getState().updateMontageGroupLayout(PROFILE, GROUP, {
      gridCols: 2,
      activeTemplate: 't1',
      templateSlots: { t1: { big: '2' } },
    });
  });

  const mount = () => {
    const { result } = renderHook(() => usePage());
    // The page's container reports its width once it mounts.
    act(() => { result.current.setWidth(1200); });
    return result;
  };

  it('leaves the template, then lays out every tile in the picked column count', () => {
    const result = mount();

    act(() => { result.current.applyColumns(3); });

    expect(bucket().activeTemplate).toBeNull();
    expect(bucket().gridCols).toBe(3);
    expect(bucket().activeLayoutName).toBeNull();
    expect(bucket().workingLayout.map((item) => item.i).sort()).toEqual(['1', '2', '3']);
  });

  it('leaves the template, then loads a saved layout with every tile measured', () => {
    const result = mount();
    const saved: Layout[] = ['1', '2', '3'].map((i, index) => ({ i, x: index * 4, y: 0, w: 4, h: 1 }));

    act(() => { result.current.loadLayout({ name: 'Wall', layout: saved, displayCols: 3 }); });

    expect(bucket().activeTemplate).toBeNull();
    expect(bucket().activeLayoutName).toBe('Wall');
    const heights = bucket().workingLayout.map((item) => item.h);
    // Same camera shape, same width: a tile the grid hook could not see
    // would get the 200-unit fallback instead.
    expect(heights).toEqual([heights[1], heights[1], heights[1]]);
  });

  it('applies straight away when no template is on', () => {
    useSettingsStore.getState().updateMontageGroupLayout(PROFILE, GROUP, { activeTemplate: null });
    const result = mount();

    act(() => { result.current.applyColumns(1); });

    expect(bucket().gridCols).toBe(1);
    expect(bucket().workingLayout.map((item) => item.i).sort()).toEqual(['1', '2', '3']);
  });
});
