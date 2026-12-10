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

function ev(id: string, startOffsetS: number, alarmFrames = 5, cause = 'Continuous'): TimelineEvent {
  const startMs = START + startOffsetS * 1000;
  return {
    id, monitorId: '1', startMs, endMs: startMs + 600_000, cause,
    alarmRatio: alarmFrames / 100, alarmFrames, notes: '',
  };
}

const framesBody = {
  frames: [
    { Frame: { EventId: '10', Delta: '1.5', Score: '40' } },
    { Frame: { EventId: '10', Delta: '30', Score: '90' } },
    { Frame: { EventId: '99', Delta: '2', Score: '50' } },
  ],
};

let queryClient: QueryClient;
function wrapper({ children }: { children: React.ReactNode }) {
  queryClient ??= new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return React.createElement(QueryClientProvider, { client: queryClient }, children);
}

const framesUrls = (client: { calls: Array<{ url: string }> }) =>
  client.calls.filter((c) => c.url.includes('/frames/index')).map((c) => decodeURIComponent(c.url));

describe('useTimelineAlarmFrames', () => {
  afterEach(() => {
    queryClient?.clear();
    queryClient = undefined as unknown as QueryClient;
    resetProfileFixture();
    resetFakeStoreGates();
  });

  it('is on by default and pins each alarm frame to its event start plus delta', async () => {
    seedProfiles(['a']);
    const client = fakeApiClient({ '/frames/index': framesBody, '/servers.json': { servers: [] } });
    installApiClient(asProfileId('a'), client);
    const events = [ev('9', -600, 0), ev('10', 0), ev('11', 600), ev('12', 1200), ev('13', 1800, 0)];

    const { result } = renderHook(() => useTimelineAlarmFrames({ events }), { wrapper });

    expect(result.current.on).toBe(true);
    await waitFor(() =>
      expect(result.current.events[1].alarms).toEqual([
        { ms: START + 1500, score: 40 },
        { ms: START + 30_000, score: 90 },
      ])
    );
    expect(result.current.events[2].alarms).toBeUndefined();
    // Frames are keyed (EventId, FrameId) with no TimeStamp index, so the
    // query anchors on EventId; ids go in fixed buckets of 50.
    expect(framesUrls(client)).toEqual(['/frames/index/EventId >=:0/EventId <=:49/Score >:0.json']);
  });

  it('remembers the switch per profile when toggled off', () => {
    seedProfiles(['a']);
    installApiClient(asProfileId('a'), fakeApiClient({ '/frames/index': framesBody }));

    const { result } = renderHook(() => useTimelineAlarmFrames({ events: [ev('10', 0)] }), { wrapper });
    act(() => result.current.toggle());

    expect(result.current.on).toBe(false);
    expect(useSettingsStore.getState().getProfileSettings(asProfileId('a')).timelineAlarmMarkers).toBe(false);
  });

  it('fetches no frames and leaves events bare while switched off', async () => {
    seedProfiles(['a']);
    useSettingsStore.getState().updateProfileSettings(asProfileId('a'), { timelineAlarmMarkers: false });
    const client = fakeApiClient({ '/frames/index': framesBody, '/servers.json': { servers: [] } });
    installApiClient(asProfileId('a'), client);

    const { result } = renderHook(() => useTimelineAlarmFrames({ events: [ev('10', 0)] }), { wrapper });
    await new Promise((r) => setTimeout(r, 50));

    expect(result.current.events[0].alarms).toBeUndefined();
    expect(client.calls.some((c) => c.url.includes('/frames/index'))).toBe(false);
  });

  it('asks once per bucket that holds an alarmed event, newest first, two at a time', async () => {
    seedProfiles(['a']);
    const gates: Array<() => void> = [];
    const client = fakeApiClient({
      '/frames/index': () => new Promise((r) => gates.push(() => r({ frames: [] }))),
      '/servers.json': { servers: [] },
    });
    installApiClient(asProfileId('a'), client);
    // 70 has no alarms but shares 60's bucket; 10, 60 and 110 span three.
    const events = [ev('10', 0), ev('60', 600), ev('70', 900, 0), ev('110', 1200)];

    renderHook(() => useTimelineAlarmFrames({ events }), { wrapper });

    // Each frames request scans every frame row of its events, so piling
    // them onto the database at once timed them all out on a busy server.
    await waitFor(() => expect(framesUrls(client)).toHaveLength(2));
    await new Promise((r) => setTimeout(r, 20));
    expect(framesUrls(client)).toEqual([
      '/frames/index/EventId >=:100/EventId <=:149/Score >:0.json',
      '/frames/index/EventId >=:50/EventId <=:99/Score >:0.json',
    ]);
    act(() => gates.shift()!());
    await waitFor(() => expect(framesUrls(client)).toHaveLength(3));
    expect(framesUrls(client)[2]).toBe('/frames/index/EventId >=:0/EventId <=:49/Score >:0.json');
    act(() => gates.forEach((g) => g()));
  });

  // A profile switch unmounts the old Timeline; its queued blocks must not go
  // on to hit the old server for seconds afterwards.
  it('drops queued buckets once the Timeline unmounts', async () => {
    seedProfiles(['a']);
    const gates: Array<() => void> = [];
    const client = fakeApiClient({
      '/frames/index': () => new Promise((r) => gates.push(() => r({ frames: [] }))),
      '/servers.json': { servers: [] },
    });
    installApiClient(asProfileId('a'), client);

    const { unmount } = renderHook(
      () => useTimelineAlarmFrames({ events: [ev('10', 0), ev('60', 600), ev('110', 1200)] }),
      { wrapper }
    );
    await waitFor(() => expect(framesUrls(client)).toHaveLength(2));

    unmount();
    act(() => gates.splice(0).forEach((g) => g()));
    await new Promise((r) => setTimeout(r, 50));
    expect(framesUrls(client)).toHaveLength(2);
  });

  it('does not retry a frames request that failed', async () => {
    seedProfiles(['a']);
    queryClient = new QueryClient(); // library defaults, retries included
    const client = fakeApiClient({
      '/frames/index': () => Promise.reject(Object.assign(new Error('timeout'), { status: 0 })),
      '/servers.json': { servers: [] },
    });
    installApiClient(asProfileId('a'), client);

    renderHook(() => useTimelineAlarmFrames({ events: [ev('10', 0)] }), { wrapper });

    await waitFor(() => expect(framesUrls(client)).toHaveLength(1));
    await new Promise((r) => setTimeout(r, 1500));
    expect(framesUrls(client)).toHaveLength(1);
  });

  it('subdues Continuous bars while markers are on, and only those', () => {
    seedProfiles(['a']);
    installApiClient(asProfileId('a'), fakeApiClient({ '/frames/index': { frames: [] }, '/servers.json': { servers: [] } }));
    const events = [ev('10', 0, 0), ev('11', 600, 3, 'Motion')];

    const { result } = renderHook(() => useTimelineAlarmFrames({ events }), { wrapper });
    expect(result.current.events.map((e) => e.subdued)).toEqual([true, undefined]);

    act(() => result.current.toggle());
    expect(result.current.events.map((e) => e.subdued)).toEqual([undefined, undefined]);
  });

  it('leaves finished buckets alone on refresh and refetches only a bucket whose alarms grew', async () => {
    seedProfiles(['a']);
    const client = fakeApiClient({ '/frames/index': { frames: [] }, '/servers.json': { servers: [] } });
    installApiClient(asProfileId('a'), client);
    const before = [ev('10', 0, 5), ev('60', 600, 3)];

    const { rerender } = renderHook(({ events }) => useTimelineAlarmFrames({ events }), {
      wrapper,
      initialProps: { events: before },
    });
    await waitFor(() => expect(framesUrls(client)).toHaveLength(2));

    // The Timeline's auto-refresh invalidates its own queries.
    await act(() => queryClient.invalidateQueries({ queryKey: ['timeline-events'] }));
    rerender({ events: [...before] });
    await new Promise((r) => setTimeout(r, 20));
    expect(framesUrls(client)).toHaveLength(2);

    // Event 60 is still in progress and picked up two more alarm frames.
    rerender({ events: [ev('10', 0, 5), ev('60', 600, 5)] });
    await waitFor(() => expect(framesUrls(client)).toHaveLength(3));
    expect(framesUrls(client)[2]).toBe('/frames/index/EventId >=:50/EventId <=:99/Score >:0.json');
  });
});
