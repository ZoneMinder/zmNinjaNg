/**
 * Unit tests for monitor filtering utilities
 */

import { describe, it, expect } from 'vitest';
import {
  sortMonitors,
  filterEnabledMonitors,
  filterExcludedMonitors,
  getEnabledMonitorIds,
  isMonitorEnabled,
  filterMonitorsByGroup,
  buildGroupHierarchy,
  includedMonitorIdParam, toggleMonitorSelection, normalizeMonitorSelection, mergeGroupSelection, selectedMonitorCount } from '../filters';
import { NO_MONITORS_SELECTED } from '../../zmninja-ng-constants';
import type { MonitorData, GroupData } from '../../../api/types';

// Helper to create mock monitor data
const createMockMonitor = (id: string, deleted = false): MonitorData => ({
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
    Orientation: 'ROTATE_0',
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
    Deleted: deleted,
  },
  Monitor_Status: {
    MonitorId: id,
    Status: 'Connected',
    CaptureFPS: '5.00',
    AnalysisFPS: '5.00',
    CaptureBandwidth: '1024000',
  },
});

describe('filterEnabledMonitors', () => {
  it('returns all monitors when none are deleted', () => {
    const monitors = [
      createMockMonitor('1'),
      createMockMonitor('2'),
      createMockMonitor('3'),
    ];

    const result = filterEnabledMonitors(monitors);

    expect(result).toHaveLength(3);
    expect(result).toEqual(monitors);
  });

  it('filters out deleted monitors', () => {
    const monitors = [
      createMockMonitor('1', false),
      createMockMonitor('2', true),  // deleted
      createMockMonitor('3', false),
      createMockMonitor('4', true),  // deleted
    ];

    const result = filterEnabledMonitors(monitors);

    expect(result).toHaveLength(2);
    expect(result[0].Monitor.Id).toBe('1');
    expect(result[1].Monitor.Id).toBe('3');
  });

  it('returns empty array when all monitors are deleted', () => {
    const monitors = [
      createMockMonitor('1', true),
      createMockMonitor('2', true),
    ];

    const result = filterEnabledMonitors(monitors);

    expect(result).toHaveLength(0);
  });

  it('handles empty array', () => {
    const result = filterEnabledMonitors([]);

    expect(result).toHaveLength(0);
    expect(result).toEqual([]);
  });

  it('preserves monitor order', () => {
    const monitors = [
      createMockMonitor('5', false),
      createMockMonitor('2', true),
      createMockMonitor('9', false),
      createMockMonitor('1', false),
    ];

    const result = filterEnabledMonitors(monitors);

    expect(result).toHaveLength(3);
    expect(result[0].Monitor.Id).toBe('5');
    expect(result[1].Monitor.Id).toBe('9');
    expect(result[2].Monitor.Id).toBe('1');
  });
});

describe('filterExcludedMonitors', () => {
  const monitors = [
    createMockMonitor('1'),
    createMockMonitor('2'),
    createMockMonitor('3'),
    createMockMonitor('4'),
  ];

  it('returns all monitors when excluded list is empty', () => {
    const result = filterExcludedMonitors(monitors, []);

    expect(result).toHaveLength(4);
    expect(result).toEqual(monitors);
  });

  it('drops monitors whose Id is in the excluded list', () => {
    const result = filterExcludedMonitors(monitors, ['2', '4']);

    expect(result).toHaveLength(2);
    expect(result[0].Monitor.Id).toBe('1');
    expect(result[1].Monitor.Id).toBe('3');
  });

  it('returns empty array when all monitors are excluded', () => {
    const result = filterExcludedMonitors(monitors, ['1', '2', '3', '4']);

    expect(result).toHaveLength(0);
  });

  it('ignores excluded IDs that do not match any monitor', () => {
    const result = filterExcludedMonitors(monitors, ['999']);

    expect(result).toHaveLength(4);
    expect(result).toEqual(monitors);
  });

  it('preserves monitor order', () => {
    const ordered = [
      createMockMonitor('5'),
      createMockMonitor('2'),
      createMockMonitor('9'),
      createMockMonitor('1'),
    ];

    const result = filterExcludedMonitors(ordered, ['2']);

    expect(result.map((m) => m.Monitor.Id)).toEqual(['5', '9', '1']);
  });

  it('handles empty monitors array', () => {
    const result = filterExcludedMonitors([], ['1', '2']);

    expect(result).toHaveLength(0);
  });
});

describe('getEnabledMonitorIds', () => {
  it('returns IDs of enabled monitors', () => {
    const monitors = [
      createMockMonitor('1'),
      createMockMonitor('2'),
      createMockMonitor('3'),
    ];

    const result = getEnabledMonitorIds(monitors);

    expect(result).toEqual(['1', '2', '3']);
  });

  it('excludes IDs of deleted monitors', () => {
    const monitors = [
      createMockMonitor('1', false),
      createMockMonitor('2', true),  // deleted
      createMockMonitor('3', false),
      createMockMonitor('4', true),  // deleted
    ];

    const result = getEnabledMonitorIds(monitors);

    expect(result).toEqual(['1', '3']);
  });

  it('returns empty array when all monitors are deleted', () => {
    const monitors = [
      createMockMonitor('1', true),
      createMockMonitor('2', true),
    ];

    const result = getEnabledMonitorIds(monitors);

    expect(result).toEqual([]);
  });

  it('returns empty array for empty input', () => {
    const result = getEnabledMonitorIds([]);

    expect(result).toEqual([]);
  });

  it('preserves ID order', () => {
    const monitors = [
      createMockMonitor('10', false),
      createMockMonitor('5', true),
      createMockMonitor('3', false),
      createMockMonitor('15', false),
    ];

    const result = getEnabledMonitorIds(monitors);

    expect(result).toEqual(['10', '3', '15']);
  });

  it('handles string IDs correctly', () => {
    const monitors = [
      createMockMonitor('abc'),
      createMockMonitor('def'),
    ];

    const result = getEnabledMonitorIds(monitors);

    expect(result).toEqual(['abc', 'def']);
  });
});

describe('isMonitorEnabled', () => {
  const monitors = [
    createMockMonitor('1', false),
    createMockMonitor('2', true),   // deleted
    createMockMonitor('3', false),
  ];

  it('returns true for enabled monitor', () => {
    expect(isMonitorEnabled('1', monitors)).toBe(true);
    expect(isMonitorEnabled('3', monitors)).toBe(true);
  });

  it('returns false for deleted monitor', () => {
    expect(isMonitorEnabled('2', monitors)).toBe(false);
  });

  it('returns false for non-existent monitor', () => {
    expect(isMonitorEnabled('999', monitors)).toBe(false);
  });

  it('returns false for empty string ID', () => {
    expect(isMonitorEnabled('', monitors)).toBe(false);
  });

  it('handles empty monitor list', () => {
    expect(isMonitorEnabled('1', [])).toBe(false);
  });

  it('is case-sensitive for IDs', () => {
    expect(isMonitorEnabled('1', monitors)).toBe(true);
    expect(isMonitorEnabled('1', monitors)).toBe(true);
  });

  it('handles monitors with deleted = false explicitly', () => {
    const explicitMonitors = [
      createMockMonitor('1', false),
    ];

    expect(isMonitorEnabled('1', explicitMonitors)).toBe(true);
  });
});

describe('filterMonitorsByGroup', () => {
  const monitors = [
    createMockMonitor('1'),
    createMockMonitor('2'),
    createMockMonitor('3'),
    createMockMonitor('4'),
  ];

  it('returns all monitors when groupMonitorIds is empty', () => {
    const result = filterMonitorsByGroup(monitors, []);

    expect(result).toHaveLength(4);
    expect(result).toEqual(monitors);
  });

  it('filters monitors by group membership', () => {
    const result = filterMonitorsByGroup(monitors, ['1', '3']);

    expect(result).toHaveLength(2);
    expect(result[0].Monitor.Id).toBe('1');
    expect(result[1].Monitor.Id).toBe('3');
  });

  it('returns empty array when no monitors match', () => {
    const result = filterMonitorsByGroup(monitors, ['999', '888']);

    expect(result).toHaveLength(0);
  });

  it('handles single monitor filter', () => {
    const result = filterMonitorsByGroup(monitors, ['2']);

    expect(result).toHaveLength(1);
    expect(result[0].Monitor.Id).toBe('2');
  });

  it('handles empty monitors array', () => {
    const result = filterMonitorsByGroup([], ['1', '2']);

    expect(result).toHaveLength(0);
  });
});

describe('buildGroupHierarchy', () => {
  const mockGroups: GroupData[] = [
    {
      Group: { Id: '1', Name: 'Inside', ParentId: null },
      Monitor: [{ Id: '1' }, { Id: '2' }],
    },
    {
      Group: { Id: '2', Name: 'Outside', ParentId: null },
      Monitor: [{ Id: '3' }],
    },
    {
      Group: { Id: '3', Name: 'Downstairs', ParentId: '1' },
      Monitor: [{ Id: '4' }],
    },
    {
      Group: { Id: '4', Name: 'Upstairs', ParentId: '1' },
      Monitor: [{ Id: '5' }, { Id: '6' }],
    },
  ];

  it('returns empty array for empty groups', () => {
    const result = buildGroupHierarchy([]);

    expect(result).toHaveLength(0);
  });

  it('builds hierarchy with correct levels', () => {
    const result = buildGroupHierarchy(mockGroups);

    // Root groups first (sorted by name)
    expect(result[0].group.Group.Name).toBe('Inside');
    expect(result[0].level).toBe(0);

    // Children of Inside follow
    expect(result[1].group.Group.Name).toBe('Downstairs');
    expect(result[1].level).toBe(1);

    expect(result[2].group.Group.Name).toBe('Upstairs');
    expect(result[2].level).toBe(1);

    // Outside (root) after Inside and its children
    expect(result[3].group.Group.Name).toBe('Outside');
    expect(result[3].level).toBe(0);
  });

  it('includes monitor counts', () => {
    const result = buildGroupHierarchy(mockGroups);

    const inside = result.find((h) => h.group.Group.Name === 'Inside');
    expect(inside?.monitorCount).toBe(2);

    const outside = result.find((h) => h.group.Group.Name === 'Outside');
    expect(outside?.monitorCount).toBe(1);

    const downstairs = result.find((h) => h.group.Group.Name === 'Downstairs');
    expect(downstairs?.monitorCount).toBe(1);
  });

  it('handles groups with no monitors', () => {
    const groups: GroupData[] = [
      {
        Group: { Id: '1', Name: 'Empty', ParentId: null },
        Monitor: [],
      },
    ];

    const result = buildGroupHierarchy(groups);

    expect(result[0].monitorCount).toBe(0);
  });

  it('sorts root groups alphabetically', () => {
    const groups: GroupData[] = [
      { Group: { Id: '1', Name: 'Zebra', ParentId: null }, Monitor: [] },
      { Group: { Id: '2', Name: 'Alpha', ParentId: null }, Monitor: [] },
      { Group: { Id: '3', Name: 'Mango', ParentId: null }, Monitor: [] },
    ];

    const result = buildGroupHierarchy(groups);

    expect(result[0].group.Group.Name).toBe('Alpha');
    expect(result[1].group.Group.Name).toBe('Mango');
    expect(result[2].group.Group.Name).toBe('Zebra');
  });
});

describe('includedMonitorIdParam', () => {
  const monitors = [
    createMockMonitor('1'),
    createMockMonitor('2'),
    createMockMonitor('3'),
  ];

  it('returns undefined when nothing is excluded (fetch all)', () => {
    expect(includedMonitorIdParam(monitors, [])).toBeUndefined();
  });

  it('returns the included monitor IDs when some are excluded', () => {
    // So the server filter (and totalCount) covers only visible monitors.
    expect(includedMonitorIdParam(monitors, ['2'])).toBe('1,3');
  });

  it('returns undefined when the monitor list is not loaded yet', () => {
    expect(includedMonitorIdParam([], ['2'])).toBeUndefined();
  });

  it('returns undefined when every monitor is excluded', () => {
    expect(includedMonitorIdParam(monitors, ['1', '2', '3'])).toBeUndefined();
  });
});

describe('sortMonitors (refs #527)', () => {
  const s = (id: string, seq: string | null) =>
    ({ Monitor: { Id: id, Name: id, Sequence: seq } }) as unknown as MonitorData;

  it('orders by Sequence, numerically, with unsequenced monitors last in arrival order', () => {
    const list = [s('1', '10'), s('2', null), s('3', '2'), s('4', 'undefined'), s('5', '1')];
    expect(sortMonitors(list).map((x) => x.Monitor.Id)).toEqual(['5', '3', '1', '2', '4']);
  });

  it('returns a new array rather than reordering the one it was given', () => {
    const input = [s('1', '2'), s('2', '1')];
    sortMonitors(input);
    expect(input.map((x) => x.Monitor.Id)).toEqual(['1', '2']);
  });
});

// "All" is the empty selection, never a list of every id: a stuffed list sends
// MonitorId:1/MonitorId:2/... to the server and silently drops any monitor
// added later.
describe('toggleMonitorSelection', () => {
  const all = ['1', '2', '3'];

  it('unticking one monitor while all are shown keeps the others', () => {
    expect(toggleMonitorSelection([], '2', all)).toEqual(['1', '3']);
  });

  it('adds and removes a monitor from a partial selection', () => {
    expect(toggleMonitorSelection(['1'], '3', all)).toEqual(['1', '3']);
    expect(toggleMonitorSelection(['1', '3'], '1', all)).toEqual(['3']);
  });

  it('collapses to the empty selection once every monitor is picked', () => {
    expect(toggleMonitorSelection(['1', '2'], '3', all)).toEqual([]);
  });
});

describe('normalizeMonitorSelection', () => {
  it('turns a list covering every monitor into the empty selection', () => {
    expect(normalizeMonitorSelection(['3', '1', '2'], ['1', '2', '3'])).toEqual([]);
  });

  it('keeps a partial list, and ids of monitors no longer listed do not count toward all', () => {
    expect(normalizeMonitorSelection(['1', '9'], ['1', '2'])).toEqual(['1', '9']);
  });
});

describe('mergeGroupSelection', () => {
  // Grouped by server: the selection holds `${profileId}:${monitorId}` tokens.
  const all = ['a:1', 'a:2', 'b:1'];

  it('replaces only this server slice of a partial selection', () => {
    expect(mergeGroupSelection(['a:1', 'b:1'], 'a:', ['2'], all)).toEqual(['b:1', 'a:2']);
  });

  it('starts from every monitor when the selection is empty (all shown)', () => {
    expect(mergeGroupSelection([], 'a:', ['1'], all)).toEqual(['b:1', 'a:1']);
  });

  it('collapses to empty when the merge covers every server monitor', () => {
    expect(mergeGroupSelection(['b:1'], 'a:', ['1', '2'], all)).toEqual([]);
  });
});

// Unticking everything is a real choice, "no monitors", distinct from [] (all).
describe('no monitors selected', () => {
  const all = ['1', '2'];
  const NONE = NO_MONITORS_SELECTED;

  it('unticking the last picked monitor leaves none, not all', () => {
    expect(toggleMonitorSelection(['2'], '2', all)).toEqual([NONE]);
  });

  it('ticking a monitor from none picks just that one', () => {
    expect(toggleMonitorSelection([NONE], '1', all)).toEqual(['1']);
  });

  it('emptying every server slice of a grouped selection leaves none', () => {
    expect(mergeGroupSelection(['a:1'], 'a:', [], ['a:1'])).toEqual([NONE]);
  });

  it('counts only real monitor ids', () => {
    expect(selectedMonitorCount([NONE])).toBe(0);
    expect(selectedMonitorCount(['1', '2'])).toBe(2);
  });

  it('never stores the none marker alongside real ids', () => {
    expect(normalizeMonitorSelection([NONE, '1'], all)).toEqual(['1']);
  });
});
