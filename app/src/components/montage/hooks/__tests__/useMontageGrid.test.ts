import { describe, expect, it, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import type { Layout } from 'react-grid-layout';
import { COL_SUBDIVISION, isLegacyLayout, useMontageGrid } from '../useMontageGrid';
import { useSettingsStore } from '../../../../stores/settings';
import type { MonitorData } from '../../../../api/types';
import { asProfileId, ALL_PROFILES_ID } from '../../../../api/types';
import { TEMPLATES } from '../../templates';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

// Minimal but valid MonitorData fixture: just enough for calculateHeightUnits
const makeMonitor = (id: string, orientation = 'ROTATE_0'): MonitorData => ({
  Monitor: {
    Id: id,
    Name: `Monitor ${id}`,
    ServerId: '1',
    StorageId: '1',
    Type: 'Local',
    Function: 'Modect',
    Enabled: '1',
    LinkedMonitors: null,
    Triggers: '',
    Device: '',
    Channel: '0',
    Format: '0',
    V4LMultiBuffer: null,
    V4LCapturesPerFrame: '1',
    Protocol: null,
    Method: null,
    Host: null,
    Port: '80',
    SubPath: '',
    Path: null,
    Options: null,
    User: null,
    Pass: null,
    Width: '1920',
    Height: '1080',
    Colours: '4',
    Palette: '0',
    Orientation: orientation,
    Deinterlacing: '0',
    DecoderHWAccelName: null,
    DecoderHWAccelDevice: null,
    SaveJPEGs: '3',
    VideoWriter: '0',
    EncoderParameters: '',
    RecordAudio: '0',
    RTSPDescribe: '0',
    Brightness: -1,
    Contrast: -1,
    Hue: -1,
    Colour: -1,
    EventPrefix: 'Event-',
    LabelFormat: '%N - %d/%m/%y %H:%M:%S',
    LabelX: '0',
    LabelY: '0',
    LabelSize: '1',
    ImageBufferCount: '100',
    WarmupCount: '25',
    PreEventCount: '10',
    PostEventCount: '10',
    StreamReplayBuffer: '0',
    AlarmFrameCount: '1',
    SectionLength: '600',
    MinSectionLength: '10',
    FrameSkip: '0',
    MotionFrameSkip: '0',
    AnalysisFPSLimit: null,
    AnalysisUpdateDelay: '0',
    MaxFPS: null,
    AlarmMaxFPS: null,
    FPSReportInterval: '100',
    RefBlendPerc: '6',
    AlarmRefBlendPerc: '6',
    Controllable: '0',
    ControlId: null,
    ControlDevice: null,
    ControlAddress: null,
    AutoStopTimeout: null,
    TrackMotion: '0',
    TrackDelay: null,
    ReturnLocation: '-1',
    ReturnDelay: null,
    ModectDuringPTZ: '0',
    DefaultRate: '100',
    DefaultScale: '100',
    DefaultCodec: 'auto',
    SignalCheckPoints: '0',
    SignalCheckColour: '#0000BE',
    WebColour: 'red',
    Exif: '0',
    Sequence: null,
    ZoneCount: 0,
    Refresh: null,
    Latitude: null,
    Longitude: null,
    RTSPServer: '0',
    RTSPStreamName: '',
    Go2RTCEnabled: false,
    RTSP2WebEnabled: false,
    JanusEnabled: false,
    Importance: 'Normal',
    Deleted: false,
  },
  Monitor_Status: {
    MonitorId: id,
    Status: 'Connected',
    CaptureFPS: '5.00',
    AnalysisFPS: '5.00',
    CaptureBandwidth: '1024000',
  },
});

// Proportional (current) format: each default tile is one column wide
// (COL_SUBDIVISION units) and perRow == displayCols exactly.
const buildNewFormatLayout = (displayCols: number, count: number): Layout[] => {
  const w = COL_SUBDIVISION;
  return Array.from({ length: count }, (_, i) => ({
    i: `m${i}`,
    x: (i % displayCols) * w,
    y: Math.floor(i / displayCols) * 2,
    w,
    h: 2,
  }));
};

// Legacy fixed 12-column format: w = floor(12/cols), rightmost edge within 12.
const buildLegacyLayout = (displayCols: number, count: number): Layout[] => {
  const w = Math.max(1, Math.floor(12 / displayCols));
  const perRow = Math.floor(12 / w);
  return Array.from({ length: count }, (_, i) => ({
    i: `m${i}`,
    x: (i % perRow) * w,
    y: Math.floor(i / perRow) * 3,
    w,
    h: 3,
  }));
};

describe('isLegacyLayout', () => {
  it('treats an empty layout as non-legacy', () => {
    expect(isLegacyLayout([], 5)).toBe(false);
  });

  it('never flags single-column layouts (spaces coincide)', () => {
    expect(isLegacyLayout(buildLegacyLayout(1, 4), 1)).toBe(false);
  });

  it.each([2, 3, 4, 5, 6, 9])(
    'flags a legacy fixed-12 layout for %i columns',
    (cols) => {
      expect(isLegacyLayout(buildLegacyLayout(cols, 6), cols)).toBe(true);
    }
  );

  it('flags the older w=1 format', () => {
    const w1: Layout[] = Array.from({ length: 5 }, (_, i) => ({
      i: `m${i}`, x: i % 5, y: 0, w: 1, h: 3,
    }));
    expect(isLegacyLayout(w1, 5)).toBe(true);
  });

  it.each([2, 3, 4, 5, 6, 9])(
    'does not flag a current proportional layout for %i columns',
    (cols) => {
      expect(isLegacyLayout(buildNewFormatLayout(cols, 6), cols)).toBe(false);
    }
  );
});

describe('proportional columns (#220)', () => {
  const profileId = 'cols-profile';
  // 12 monitors: enough to fill more than one row for every tested column count.
  const monitors = Array.from({ length: 12 }, (_, i) => makeMonitor(`${i + 1}`));

  const renderWithCols = (cols: number) => {
    useSettingsStore.setState({ profileSettings: {} });
    useSettingsStore.getState().updateMontageGroupLayout(profileId, 'A', {
      gridCols: cols,
      workingLayout: [],
    });
    const settings = useSettingsStore.getState().getProfileSettings(profileId);

    type HookProps = Parameters<typeof useMontageGrid>[0];
    const { result } = renderHook(
      (props: HookProps) => useMontageGrid(props),
      { initialProps: { monitors, profileId: asProfileId(profileId), settings, isEditMode: false, groupKey: 'A' } }
    );
    act(() => { result.current.handleWidthChange(1200); });
    return result;
  };

  // The bug: 5 rendered 6 columns, 9 rendered 12. Assert the top row of the
  // default layout has exactly `cols` tiles for divisors and non-divisors alike.
  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])(
    'renders exactly %i columns in the first row',
    (cols) => {
      const result = renderWithCols(cols);
      const items = result.current.layout;
      expect(items.length).toBe(monitors.length);

      const minY = Math.min(...items.map((i) => i.y));
      const firstRow = items.filter((i) => i.y === minY);
      expect(firstRow.length).toBe(Math.min(cols, monitors.length));

      // Distinct x positions in the first row also equal the column count.
      const xs = new Set(firstRow.map((i) => i.x));
      expect(xs.size).toBe(Math.min(cols, monitors.length));
    }
  );

  it('rebuilds a legacy fixed-12 layout to the selected column count', () => {
    useSettingsStore.setState({ profileSettings: {} });
    // Stored as the old 5-column layout, which actually encoded 6 columns.
    useSettingsStore.getState().updateMontageGroupLayout(profileId, 'A', {
      gridCols: 5,
      workingLayout: buildLegacyLayout(5, 12).map((item, i) => ({ ...item, i: `${i + 1}` })),
    });
    const settings = useSettingsStore.getState().getProfileSettings(profileId);

    type HookProps = Parameters<typeof useMontageGrid>[0];
    const { result } = renderHook(
      (props: HookProps) => useMontageGrid(props),
      { initialProps: { monitors, profileId: asProfileId(profileId), settings, isEditMode: false, groupKey: 'A' } }
    );
    act(() => { result.current.handleWidthChange(1200); });

    const items = result.current.layout;
    const minY = Math.min(...items.map((i) => i.y));
    const firstRow = items.filter((i) => i.y === minY);
    expect(firstRow.length).toBe(5);
    expect(firstRow.every((i) => i.w === COL_SUBDIVISION)).toBe(true);

    // The rebuilt layout is persisted so it isn't re-migrated on next load.
    const persisted = useSettingsStore.getState()
      .getProfileSettings(profileId).montageByGroup?.['A']?.workingLayout;
    expect(persisted && isLegacyLayout(persisted, 5)).toBe(false);
  });
});

// Ported from the deleted src/pages/__tests__/Montage.test.tsx, which had its
// own copy of calculateHeightUnits. The copy drifted from the shipped one
// (Math.round for Math.ceil, no card-header term), so its numbers passed while
// describing a layout the app never rendered. These run through the hook.
describe('tile heights for rotated monitors', () => {
  const profileId = 'rotation-profile';

  // gridWidth 1200 over 2 display columns: each tile is 600px of video width.
  // The shipped formula adds MONTAGE_GRID.cardHeaderHeightPx (32) and rounds up
  // against GRID_LAYOUT.montageRowHeight (1), with margin 0.
  //   ROTATE_0:  600 * (1080/1920) = 337.5 + 32 -> ceil 370
  //   ROTATE_90: 600 * (1920/1080) = 1066.6 + 32 -> ceil 1099
  const heightsFor = (orientation: string, gridWidth = 1200) => {
    useSettingsStore.setState({ profileSettings: {} });
    useSettingsStore.getState().updateMontageGroupLayout(profileId, 'A', {
      gridCols: 2,
      workingLayout: [],
    });
    const settings = useSettingsStore.getState().getProfileSettings(profileId);
    const monitors = [makeMonitor('1', orientation)];

    type HookProps = Parameters<typeof useMontageGrid>[0];
    const { result } = renderHook(
      (props: HookProps) => useMontageGrid(props),
      { initialProps: { monitors, profileId: asProfileId(profileId), settings, isEditMode: false, groupKey: 'A' } }
    );
    act(() => { result.current.handleWidthChange(gridWidth); });
    return result.current.layout[0].h;
  };

  it('sizes an unrotated 1920x1080 tile to the video height plus the card header', () => {
    expect(heightsFor('ROTATE_0')).toBe(370);
  });

  it.each(['ROTATE_90', 'ROTATE_270'])('swaps the dimensions for %s', (orientation) => {
    expect(heightsFor(orientation)).toBe(1099);
  });

  it('keeps a rotated tile taller than the same monitor unrotated', () => {
    expect(heightsFor('ROTATE_90')).toBeGreaterThan(heightsFor('ROTATE_0') * 2);
  });

  it('scales the height with the grid width', () => {
    const wide = heightsFor('ROTATE_90', 1200);
    const narrow = heightsFor('ROTATE_90', 1000);
    // Video height is proportional to width; the fixed header term is the only
    // part that does not scale, so the ratio lands just under 1200/1000.
    expect(wide / narrow).toBeGreaterThan(1.15);
    expect(wide / narrow).toBeLessThan(1.2);
  });
});

describe('tile header allowance (#359)', () => {
  const profileId = 'header-profile';

  const setup = (tileHeaderPx: number) => {
    useSettingsStore.setState({ profileSettings: {} });
    useSettingsStore.getState().updateMontageGroupLayout(profileId, 'A', {
      gridCols: 2,
      workingLayout: [],
    });
    const settings = useSettingsStore.getState().getProfileSettings(profileId);
    const monitors = [makeMonitor('1', 'ROTATE_0')];

    type HookProps = Parameters<typeof useMontageGrid>[0];
    return renderHook(
      (props: HookProps) => useMontageGrid(props),
      { initialProps: { monitors, profileId: asProfileId(profileId), settings, isEditMode: false, groupKey: 'A', tileHeaderPx } }
    );
  };

  // gridWidth 1200 over 2 display columns: 600px of video width.
  // ROTATE_0: 600 * (1080/1920) = 337.5; +32 header -> ceil 370, no header -> 338.

  it('excludes the header from tile height when tileHeaderPx is 0 (fullscreen overlay header)', () => {
    const { result } = setup(0);
    act(() => { result.current.handleWidthChange(1200); });
    expect(result.current.layout[0].h).toBe(338);
  });

  it('recalculates heights when tileHeaderPx changes (fullscreen toggle)', () => {
    const { result, rerender } = setup(32);
    act(() => { result.current.handleWidthChange(1200); });
    expect(result.current.layout[0].h).toBe(370);

    const settings = useSettingsStore.getState().getProfileSettings(profileId);
    const monitors = [makeMonitor('1', 'ROTATE_0')];
    rerender({ monitors, profileId: asProfileId(profileId), settings, isEditMode: false, groupKey: 'A', tileHeaderPx: 0 });
    expect(result.current.layout[0].h).toBe(338);

    rerender({ monitors, profileId: asProfileId(profileId), settings, isEditMode: false, groupKey: 'A', tileHeaderPx: 28 });
    expect(result.current.layout[0].h).toBe(366);
  });
});

describe('group-switch re-init', () => {
  const profileId = 'test-profile';
  const monitors = [makeMonitor('10'), makeMonitor('20')];

  // Working layouts for each group. Legacy-format positions are rebuilt to the
  // group's column count on restore; the assertions below only check gridCols
  // and that every tile maps to a fixture monitor, which holds either way.
  const workingLayoutA: Layout[] = [
    { i: '10', x: 0, y: 0, w: 6, h: 2 },
    { i: '20', x: 6, y: 0, w: 6, h: 2 },
  ];
  const workingLayoutB: Layout[] = [
    { i: '20', x: 0, y: 0, w: 3, h: 2 },
    { i: '10', x: 3, y: 0, w: 3, h: 2 },
  ];

  beforeEach(() => {
    useSettingsStore.setState({ profileSettings: {} });
    const { updateMontageGroupLayout } = useSettingsStore.getState();
    updateMontageGroupLayout(profileId, 'A', {
      gridCols: 2,
      workingLayout: workingLayoutA,
    });
    updateMontageGroupLayout(profileId, 'B', {
      gridCols: 4,
      workingLayout: workingLayoutB,
    });
  });

  it('re-syncs gridCols and rebuilds layout when groupKey switches', () => {
    const settingsA = useSettingsStore.getState().getProfileSettings(profileId);

    type HookProps = Parameters<typeof useMontageGrid>[0];
    const initialProps: HookProps = {
      monitors,
      profileId: asProfileId(profileId),
      settings: settingsA,
      isEditMode: false,
      groupKey: 'A',
    };

    const { result, rerender } = renderHook(
      (props: HookProps) => useMontageGrid(props),
      { initialProps }
    );

    // Trigger layout build: first call sets hasWidth=true, which fires the restore effect
    act(() => { result.current.handleWidthChange(800); });

    // After the width is set, a second call recalculates heights (not required for this test)
    // gridCols should reflect group A's bucket
    expect(result.current.gridCols).toBe(2);

    // Layout should be non-empty and contain only monitor ids from the fixture
    const monitorIds = new Set(monitors.map((m) => m.Monitor.Id));
    expect(result.current.layout.length).toBeGreaterThan(0);
    for (const item of result.current.layout) {
      expect(monitorIds.has(item.i)).toBe(true);
    }

    // Switch to group B
    const settingsB = useSettingsStore.getState().getProfileSettings(profileId);
    rerender({ ...initialProps, groupKey: 'B', settings: settingsB });

    // Re-trigger width so the restore effect (which depends on [displayCols, hasWidth, groupKey])
    // can run again with the new groupKey in scope.
    act(() => { result.current.handleWidthChange(800); });

    // gridCols must now reflect group B's bucket
    expect(result.current.gridCols).toBe(4);

    // Layout must still be non-empty and all items correspond to fixture monitors
    expect(result.current.layout.length).toBeGreaterThan(0);
    for (const item of result.current.layout) {
      expect(monitorIds.has(item.i)).toBe(true);
    }
  });

  // Same column count in both groups, so only the group change runs the restore.
  it('[A29] loads the next group\'s stored layout after the current column count is applied again', () => {
    const S = COL_SUBDIVISION;
    const storedC: Layout[] = [
      { i: '20', x: 0, y: 0, w: S, h: 2 },
      { i: '10', x: S, y: 0, w: S, h: 2 },
    ];
    useSettingsStore.getState().updateMontageGroupLayout(profileId, 'C', { gridCols: 2, workingLayout: storedC });
    type HookProps = Parameters<typeof useMontageGrid>[0];
    const props: HookProps = {
      monitors,
      profileId: asProfileId(profileId),
      settings: useSettingsStore.getState().getProfileSettings(profileId),
      isEditMode: false,
      groupKey: 'A',
    };
    const { result, rerender } = renderHook((p: HookProps) => useMontageGrid(p), { initialProps: props });
    act(() => { result.current.handleWidthChange(800); });
    act(() => { result.current.handleApplyGridLayout(2); });

    rerender({ ...props, groupKey: 'C', settings: useSettingsStore.getState().getProfileSettings(profileId) });

    expect(result.current.layout.map(({ i, x }) => ({ i, x }))).toEqual([
      { i: '20', x: 0 },
      { i: '10', x: S },
    ]);
  });

  it('[A30] keeps an over-wide tile stored without sizedAt inside the grid', () => {
    const tooWide: Layout[] = [{ i: '10', x: 0, y: 0, w: 3 * COL_SUBDIVISION, h: 2 }];
    useSettingsStore.getState().updateMontageGroupLayout(profileId, 'D', { gridCols: 2, workingLayout: tooWide });
    const bucket = useSettingsStore.getState().getProfileSettings(profileId).montageByGroup.D;
    const settings = useSettingsStore.getState().getProfileSettings(profileId);
    const unsized = {
      ...settings,
      montageByGroup: { ...settings.montageByGroup, D: { ...bucket, sizedAt: undefined } },
    };
    type HookProps = Parameters<typeof useMontageGrid>[0];
    const { result } = renderHook((p: HookProps) => useMontageGrid(p), {
      initialProps: { monitors: [monitors[0]], profileId: asProfileId(profileId), settings: unsized, isEditMode: false, groupKey: 'D' },
    });
    act(() => { result.current.handleWidthChange(800); });

    expect(result.current.layout[0].x).toBe(0);
    expect(result.current.layout[0].w).toBe(2 * COL_SUBDIVISION);
  });
});

// All mode has no real profile, but the montage layout is a view preference:
// the ALL bucket owns it, keyed by the ALL_PROFILES_ID sentinel exactly like
// the group-by-server toggle. Editing must persist there rather than being
// inert (refs #337). Tiles are keyed by tileIdFor composites in All mode, so
// two servers sharing a raw monitor id cannot collide in one layout.
describe('All mode: editing persists into the ALL bucket', () => {
  const monitors = [
    { ...makeMonitor('10'), profileId: asProfileId('profile-a') },
    { ...makeMonitor('10'), profileId: asProfileId('profile-b') },
  ];

  const renderAllMode = () => {
    useSettingsStore.setState({ profileSettings: {} });
    type HookProps = Parameters<typeof useMontageGrid>[0];
    const { result } = renderHook(
      (props: HookProps) => useMontageGrid(props),
      {
        initialProps: {
          monitors,
          profileId: ALL_PROFILES_ID,
          settings: useSettingsStore.getState().getProfileSettings(ALL_PROFILES_ID),
          isEditMode: true,
          groupKey: 'A',
        },
      }
    );
    act(() => { result.current.handleWidthChange(800); });
    return result;
  };

  const storedLayout = () =>
    useSettingsStore.getState().getProfileSettings(ALL_PROFILES_ID)
      .montageByGroup['A']?.workingLayout;

  it('keys All-mode tiles by profileId:monitorId so two servers do not collide', () => {
    const result = renderAllMode();
    expect(result.current.layout.map((item) => item.i)).toEqual([
      'profile-a:10',
      'profile-b:10',
    ]);
  });

  it('persists a drag into the ALL bucket', () => {
    const result = renderAllMode();
    const before = result.current.layout;
    const moved = [{ ...before[0], x: before[0].x + 1 }, before[1]];

    act(() => { result.current.handleDragStop(moved, before[0], moved[0]); });

    expect(storedLayout()).toEqual(moved);
  });

  // Grouped by server, each section is its own grid, so a drag reports only
  // that server's tiles.
  it("keeps the other server's tiles when a drag reports one server section", () => {
    const result = renderAllMode();
    const before = result.current.layout;
    const moved = { ...before[0], x: before[0].x + 1 };

    act(() => { result.current.handleDragStop([moved], before[0], moved); });

    expect(storedLayout()).toEqual([moved, before[1]]);
    expect(result.current.layout).toEqual([moved, before[1]]);
  });

  it('applies and persists a resize into the ALL bucket', () => {
    const result = renderAllMode();
    const before = result.current.layout;
    const widened = { ...before[0], w: before[0].w + 4 };

    act(() => { result.current.handleResizeStop(before, before[0], widened); });

    expect(result.current.layout[0].w).toBe(widened.w);
    expect(storedLayout()?.[0].w).toBe(widened.w);
  });

  it('persists a column-count change into the ALL bucket', () => {
    const result = renderAllMode();

    act(() => { result.current.handleApplyGridLayout(3); });

    expect(result.current.gridCols).toBe(3);
    expect(
      useSettingsStore.getState().getProfileSettings(ALL_PROFILES_ID)
        .montageByGroup['A']?.gridCols
    ).toBe(3);
  });

  it('persists a saved-layout load into the ALL bucket', () => {
    const result = renderAllMode();
    const saved: Layout[] = [
      { i: 'profile-a:10', x: 0, y: 0, w: 2, h: 3 },
      { i: 'profile-b:10', x: 2, y: 0, w: 2, h: 3 },
    ];

    act(() => { result.current.handleLoadSavedLayout(saved, 2); });

    expect(storedLayout()?.map((item) => item.i)).toEqual([
      'profile-a:10',
      'profile-b:10',
    ]);
  });

  it('persists a fill-width into the ALL bucket', () => {
    const result = renderAllMode();
    // Half-width tiles, so fill-width has something to scale up.
    const narrow: Layout[] = [
      { i: 'profile-a:10', x: 0, y: 0, w: 1, h: 3 },
      { i: 'profile-b:10', x: 1, y: 0, w: 1, h: 3 },
    ];
    act(() => { result.current.handleLoadSavedLayout(narrow, 2); });

    act(() => { result.current.handleFillWidth(); });

    const maxRight = Math.max(...(storedLayout() ?? []).map((i) => i.x + i.w));
    expect(maxRight).toBe(2 * COL_SUBDIVISION);
  });
});

// refs #631: a template is a starting layout for the free-form grid.
// Monitors take its cells in montage order, the big cell first.
describe('applyTemplate', () => {
  const profileId = 'template-profile';
  const t1 = TEMPLATES.t1;

  const renderWith = (count: number) => {
    useSettingsStore.setState({ profileSettings: {} });
    useSettingsStore.getState().updateMontageGroupLayout(profileId, 'A', { gridCols: 2, workingLayout: [] });
    const monitors = Array.from({ length: count }, (_, i) => makeMonitor(`${i + 1}`));
    type HookProps = Parameters<typeof useMontageGrid>[0];
    const { result } = renderHook(
      (props: HookProps) => useMontageGrid(props),
      {
        initialProps: {
          monitors,
          profileId: asProfileId(profileId),
          settings: useSettingsStore.getState().getProfileSettings(profileId),
          isEditMode: false,
          groupKey: 'A',
        },
      }
    );
    act(() => { result.current.handleWidthChange(1200); });
    act(() => { result.current.applyTemplate(t1); });
    return result;
  };

  const stored = () => useSettingsStore.getState().getProfileSettings(profileId).montageByGroup.A;

  it('lays eight monitors out in the template cells and persists it', () => {
    const result = renderWith(8);
    const items = result.current.layout;
    const S = COL_SUBDIVISION;
    const small = items[1].h;

    expect(result.current.gridCols).toBe(t1.cols);
    expect(items.map(({ i, x, y, w }) => ({ i, x, y, w }))).toEqual(
      t1.cells.map((cell, index) => ({ i: `${index + 1}`, x: cell.x * S, y: cell.y * small, w: cell.w * S }))
    );
    // The big cell is three template rows, so exactly three small tiles tall.
    expect(items[0].h).toBe(3 * small);
    expect(stored().gridCols).toBe(t1.cols);
    expect(stored().workingLayout).toEqual(items);
  });

  it('puts monitors beyond the template below it, one column each', () => {
    const items = renderWith(10).current.layout;
    const bottom = Math.max(...items.slice(0, 8).map((item) => item.y + item.h));
    const extra = items.slice(8);

    expect(extra.map(({ i, x, w }) => ({ i, x, w }))).toEqual([
      { i: '9', x: 0, w: COL_SUBDIVISION },
      { i: '10', x: COL_SUBDIVISION, w: COL_SUBDIVISION },
    ]);
    extra.forEach((item) => expect(item.y).toBeGreaterThanOrEqual(bottom));
  });

  it('fills cells in order when there are fewer monitors than cells', () => {
    const items = renderWith(3).current.layout;
    expect(items.map(({ i, x, w }) => ({ i, x, w }))).toEqual([
      { i: '1', x: 0, w: 3 * COL_SUBDIVISION },
      { i: '2', x: 3 * COL_SUBDIVISION, w: COL_SUBDIVISION },
      { i: '3', x: 3 * COL_SUBDIVISION, w: COL_SUBDIVISION },
    ]);
  });
});

// A window resize scales the layout it has rather than rebuilding it; tiles
// sized from their camera must still come out at their camera's height.
describe('resizing a column layout', () => {
  const profileId = 'resize-profile';
  const S = COL_SUBDIVISION;
  const stored: Layout[] = [
    { i: '1', x: 0, y: 0, w: 2 * S, h: 10 },
    { i: '2', x: 2 * S, y: 0, w: S, h: 10 },
    { i: '3', x: 0, y: 10, w: S, h: 10 },
    { i: '4', x: S, y: 10, w: 2 * S, h: 10 },
  ];
  const monitors = [makeMonitor('1'), makeMonitor('2', 'ROTATE_90'), makeMonitor('3'), makeMonitor('4', 'ROTATE_270')];

  // A hook that first measures `width` builds every height from the camera.
  const renderAt = (width: number) => {
    useSettingsStore.setState({ profileSettings: {} });
    useSettingsStore.getState().updateMontageGroupLayout(profileId, 'A', { gridCols: 3, workingLayout: stored });
    type HookProps = Parameters<typeof useMontageGrid>[0];
    const { result } = renderHook((props: HookProps) => useMontageGrid(props), {
      initialProps: {
        monitors,
        profileId: asProfileId(profileId),
        settings: useSettingsStore.getState().getProfileSettings(profileId),
        isEditMode: false,
        groupKey: 'A',
      },
    });
    act(() => { result.current.handleWidthChange(width); });
    return result;
  };
  const heights = (items: Layout[]) => items.map(({ i, h }) => ({ i, h }));

  it('matches the camera heights at every width, there and back', () => {
    const result = renderAt(1200);
    for (const width of [900, 1437, 700, 1919, 1200]) {
      act(() => { result.current.handleWidthChange(width); });
      expect(heights(result.current.layout)).toEqual(heights(renderAt(width).current.layout));
    }
  });
});

// refs #631: a template's cells are sized from the template, one row
// unit per template row, so the cells line up whatever the cameras' aspect.
describe('template shape', () => {
  const profileId = 'template-shape-profile';
  type HookProps = Parameters<typeof useMontageGrid>[0];

  // Every third camera is rotated, so a cell's height cannot come from its camera.
  const orientations = (count: number) =>
    Array.from({ length: count }, (_, i) => (i % 3 === 2 ? 'ROTATE_90' : 'ROTATE_0'));

  const renderTemplate = (id: string, count: number | string[], width = 1200) => {
    useSettingsStore.setState({ profileSettings: {} });
    useSettingsStore.getState().updateMontageGroupLayout(profileId, 'A', { gridCols: 2, workingLayout: [] });
    const monitors = (typeof count === 'number' ? orientations(count) : count)
      .map((orientation, i) => makeMonitor(`${i + 1}`, orientation));
    const props: HookProps = {
      monitors,
      profileId: asProfileId(profileId),
      settings: useSettingsStore.getState().getProfileSettings(profileId),
      isEditMode: false,
      groupKey: 'A',
    };
    const hook = renderHook((p: HookProps) => useMontageGrid(p), { initialProps: props });
    act(() => { hook.result.current.handleWidthChange(width); });
    act(() => { hook.result.current.applyTemplate(TEMPLATES[id]); });
    return { ...hook, props };
  };

  // Each cell's top and height are whole multiples of one row unit: the
  // height of the template's first 1x1 cell.
  const expectTemplateShape = (id: string, items: Layout[]) => {
    const { cells } = TEMPLATES[id];
    const unit = items[cells.findIndex((cell) => cell.h === 1)].h;
    expect(items.slice(0, cells.length).map(({ y, h }) => ({ y, h })))
      .toEqual(cells.map((cell) => ({ y: cell.y * unit, h: cell.h * unit })));
  };

  it('lines the t6 right column and bottom row up with the big cell', () => {
    const { result } = renderTemplate('t6', 12);
    const [big, , , right2, right3, bottom0] = result.current.layout;

    expect(big.y + big.h).toBe(bottom0.y);
    expect(right2.y + right2.h).toBe(right3.y);
    expect(right3.y).toBe(bottom0.y);
    expectTemplateShape('t6', result.current.layout);
  });

  it('keeps the t6 shape through a narrower window and back, without drift', () => {
    const { result } = renderTemplate('t6', 12);
    const applied = result.current.layout;

    for (const width of [800, 1437, 633, 1200]) {
      act(() => { result.current.handleWidthChange(width); });
      expectTemplateShape('t6', result.current.layout);
    }
    expect(result.current.layout).toEqual(applied);
  });

  it('keeps the t6 shape when the tile header goes away in fullscreen', () => {
    const { result, rerender, props } = renderTemplate('t6', 12);
    rerender({ ...props, tileHeaderPx: 0 });
    expectTemplateShape('t6', result.current.layout);
  });

  it('keeps the t6 shape when the page opens again at another width', () => {
    const { result, props } = renderTemplate('t6', 12);
    act(() => { result.current.handleWidthChange(900); });
    const settings = useSettingsStore.getState().getProfileSettings(profileId);

    const reopened = renderHook((p: HookProps) => useMontageGrid(p), { initialProps: { ...props, settings } });
    act(() => { reopened.result.current.handleWidthChange(900); });

    expectTemplateShape('t6', reopened.result.current.layout);
    expect(reopened.result.current.layout).toEqual(result.current.layout);
  });

  it('keeps the t6 shape when a saved copy loads at another width', () => {
    const { result } = renderTemplate('t6', 12);
    const saved = { layout: result.current.layout, size: result.current.layoutSize() };
    act(() => { result.current.handleApplyGridLayout(2); });
    act(() => { result.current.handleWidthChange(900); });

    act(() => { result.current.handleLoadSavedLayout(saved.layout, TEMPLATES.t6.cols, saved.size); });
    expectTemplateShape('t6', result.current.layout);
  });

  // The resize observer moves currentWidthRef at once and calls
  // handleWidthChange only after its debounce.
  it('[A31] ends with the settled heights when a template lands inside the resize debounce', () => {
    const settled = renderTemplate('t6', 12, 700).result.current.layout;
    const { result } = renderTemplate('t6', 12, 1200);
    act(() => { result.current.currentWidthRef.current = 700; });
    act(() => { result.current.applyTemplate(TEMPLATES.t6); });
    act(() => { result.current.handleWidthChange(700); });

    expect(result.current.layout.map(({ i, h }) => ({ i, h })))
      .toEqual(settled.map(({ i, h }) => ({ i, h })));
  });

  it.each(['t1', 't11', 't14'])('sizes every %s cell from the template', (id) => {
    const { result } = renderTemplate(id, 20);
    expectTemplateShape(id, result.current.layout);
  });

  // t1 at 1200px is four 300px columns: a 16:9 one-column tile is
  // 300 * 9/16 + 32 -> 201 rows, a rotated one 300 * 16/9 + 32 -> 566.
  it.each([
    [['ROTATE_0', 'ROTATE_90', 'ROTATE_90'], 566],
    [['ROTATE_90', 'ROTATE_0'], 566],
    [['ROTATE_0', 'ROTATE_90'], 201],
  ])('takes the row unit from the most common aspect, first camera on a tie (%j)', (cameras, unit) => {
    const { result } = renderTemplate('t1', cameras);
    expect(result.current.layout[1].h).toBe(unit);
  });
});

// refs #631: the edit-mode swap menu trades two tiles' rectangles.
describe('swapTiles', () => {
  const profileId = 'swap-profile';
  // Tile 2 is rotated, so it is taller than tile 1 at the same width.
  const monitors = [makeMonitor('1'), makeMonitor('2', 'ROTATE_90'), makeMonitor('3')];

  const renderSwap = (isEditMode = true) => {
    useSettingsStore.setState({ profileSettings: {} });
    useSettingsStore.getState().updateMontageGroupLayout(profileId, 'A', {
      gridCols: 3,
      workingLayout: [
        { i: '1', x: 0, y: 0, w: 2 * COL_SUBDIVISION, h: 10 },
        { i: '2', x: 2 * COL_SUBDIVISION, y: 0, w: COL_SUBDIVISION, h: 10 },
        { i: '3', x: 0, y: 400, w: COL_SUBDIVISION, h: 10 },
      ],
    });
    type HookProps = Parameters<typeof useMontageGrid>[0];
    const { result } = renderHook(
      (props: HookProps) => useMontageGrid(props),
      {
        initialProps: {
          monitors,
          profileId: asProfileId(profileId),
          settings: useSettingsStore.getState().getProfileSettings(profileId),
          isEditMode,
          groupKey: 'A',
        },
      }
    );
    act(() => { result.current.handleWidthChange(1200); });
    return result;
  };

  const storedLayout = () =>
    useSettingsStore.getState().getProfileSettings(profileId).montageByGroup.A.workingLayout;
  const rect = (item: Layout) => ({ x: item.x, y: item.y, w: item.w, h: item.h });

  it('trades the two tiles whole rectangles, so the layout keeps its shape, and persists', () => {
    const result = renderSwap();
    const [one, two] = result.current.layout;

    act(() => { result.current.swapTiles('1', '2'); });
    const byId = new Map(result.current.layout.map((item) => [item.i, item]));

    expect(rect(byId.get('1')!)).toEqual(rect(two));
    expect(rect(byId.get('2')!)).toEqual(rect(one));
    expect(storedLayout()).toEqual(result.current.layout);
  });

  it('refuses to move a pinned tile', () => {
    const result = renderSwap();
    const before = result.current.layout;
    act(() => { result.current.togglePinMonitor('2'); });
    act(() => { result.current.swapTiles('1', '2'); });

    expect(result.current.layout).toEqual(before);
    expect(storedLayout()[0].h).toBe(10);
  });

  it('does nothing outside edit mode', () => {
    const result = renderSwap(false);
    const before = result.current.layout;
    act(() => { result.current.swapTiles('1', '3'); });
    expect(result.current.layout).toEqual(before);
  });
});

// A click on a tile in edit mode starts and stops an RGL drag without moving
// anything; that must not write RGL's compacted layout over the stored one.
describe('handleDragStop without movement', () => {
  it('persists nothing when the tile ends where it started', () => {
    const profileId = 'click-profile';
    const stored: Layout[] = [
      { i: '1', x: 0, y: 0, w: COL_SUBDIVISION, h: 10 },
      { i: '2', x: 0, y: 900, w: COL_SUBDIVISION, h: 10 },
    ];
    useSettingsStore.setState({ profileSettings: {} });
    useSettingsStore.getState().updateMontageGroupLayout(profileId, 'A', { gridCols: 1, workingLayout: stored });
    type HookProps = Parameters<typeof useMontageGrid>[0];
    const { result } = renderHook(
      (props: HookProps) => useMontageGrid(props),
      {
        initialProps: {
          monitors: [makeMonitor('1'), makeMonitor('2')],
          profileId: asProfileId(profileId),
          settings: useSettingsStore.getState().getProfileSettings(profileId),
          isEditMode: true,
          groupKey: 'A',
        },
      }
    );
    const compacted = [stored[0], { ...stored[1], y: 10 }];

    act(() => { result.current.handleDragStop(compacted, stored[0], stored[0]); });

    expect(useSettingsStore.getState().getProfileSettings(profileId).montageByGroup.A.workingLayout).toEqual(stored);
  });
});
