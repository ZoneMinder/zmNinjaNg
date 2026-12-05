/**
 * Alarm markers on the Timeline (refs #622): the hook fetches a window's
 * alarm frames per profile and pins each one to its event, unless the
 * toolbar switch is off, in which case nothing is fetched.
 *
 * Real profile, settings and auth stores and session registry; only the
 * HTTP client is fake (tests/profile-fixture).
 */
import { describe, expect, it, vi, afterEach } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';

vi.mock('../../api/store-gates', () => import('../../tests/fake-store-gates'));
vi.mock('../../lib/security/secureStorage', () => import('../../tests/fake-secure-storage'));

import { useTimelineAlarmFrames } from '../useTimelineAlarmFrames';
import { seedProfiles, resetProfileFixture, fakeApiClient, asProfileId } from '../../tests/profile-fixture';
import { installApiClient, resetFakeStoreGates } from '../../tests/fake-store-gates';
import { useSettingsStore } from '../../stores/settings';
import type { TimelineEvent } from '../../components/timeline/timeline-layout';

const START = Date.UTC(2026, 7, 10, 6, 0, 0);

function ev(id: string, startOffsetS: number): TimelineEvent {
  const startMs = START + startOffsetS * 1000;
  return { id, monitorId: '1', startMs, endMs: startMs + 600_000, cause: 'Continuous', alarmRatio: 0.1, notes: '' };
}

const framesBody = {
  frames: [
    { Frame: { EventId: '10', Delta: '1.5', Score: '40' } },
    { Frame: { EventId: '10', Delta: '30', Score: '90' } },
    { Frame: { EventId: '99', Delta: '2', Score: '50' } },
  ],
};

function wrapper({ children }: { children: React.ReactNode }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return React.createElement(QueryClientProvider, { client: queryClient }, children);
}

const range = { startDate: '2026-08-10T06:00:00Z', endDate: '2026-08-10T07:00:00Z' };

describe('useTimelineAlarmFrames', () => {
  afterEach(() => {
    resetProfileFixture();
    resetFakeStoreGates();
  });

  it('is on by default and pins each alarm frame to its event start plus delta', async () => {
    seedProfiles(['a']);
    const client = fakeApiClient({ '/frames/index': framesBody, '/servers.json': { servers: [] } });
    installApiClient(asProfileId('a'), client);
    const events = [ev('10', 0), ev('11', 600)];

    const { result } = renderHook(() => useTimelineAlarmFrames({ events, ...range }), { wrapper });

    expect(result.current.on).toBe(true);
    await waitFor(() =>
      expect(result.current.events[0].alarms).toEqual([
        { ms: START + 1500, score: 40 },
        { ms: START + 30_000, score: 90 },
      ])
    );
    expect(result.current.events[1].alarms).toBeUndefined();
    const framesCall = client.calls.find((c) => c.url.includes('/frames/index'));
    expect(decodeURIComponent(framesCall?.url ?? '')).toContain('TimeStamp >=:2026-08-10 06:00:00');
  });

  it('remembers the switch per profile when toggled off', () => {
    seedProfiles(['a']);
    installApiClient(asProfileId('a'), fakeApiClient({ '/frames/index': framesBody }));

    const { result } = renderHook(() => useTimelineAlarmFrames({ events: [ev('10', 0)], ...range }), { wrapper });
    act(() => result.current.toggle());

    expect(result.current.on).toBe(false);
    expect(useSettingsStore.getState().getProfileSettings(asProfileId('a')).timelineAlarmMarkers).toBe(false);
  });

  it('fetches no frames and leaves events bare while switched off', async () => {
    seedProfiles(['a']);
    useSettingsStore.getState().updateProfileSettings(asProfileId('a'), { timelineAlarmMarkers: false });
    const client = fakeApiClient({ '/frames/index': framesBody, '/servers.json': { servers: [] } });
    installApiClient(asProfileId('a'), client);

    const { result } = renderHook(() => useTimelineAlarmFrames({ events: [ev('10', 0)], ...range }), { wrapper });
    await new Promise((r) => setTimeout(r, 50));

    expect(result.current.events[0].alarms).toBeUndefined();
    expect(client.calls.some((c) => c.url.includes('/frames/index'))).toBe(false);
  });
});
