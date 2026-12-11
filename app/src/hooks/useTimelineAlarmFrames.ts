/**
 * Alarm markers for the Timeline (refs #622).
 *
 * On a monitor set to Record or Mocord, back-to-back 5-10 minute events cover
 * the whole day and the bars alone say nothing about when motion happened.
 * This hook asks each profile in scope for the alarm frames of its loaded
 * events whose AlarmFrames count is above 0, one request per fixed block of
 * event ids, and pins every frame to its event at `start + Delta`, which
 * needs no timezone handling because Delta is relative to the event.
 *
 * While markers are on, Continuous bars are drawn subdued so the alarm
 * ticks on them are what stands out.
 *
 * The toolbar switch is a profile setting, on by default. Off means the
 * frames query is disabled, so nothing is fetched.
 */

import { useCallback, useMemo, useRef } from 'react';
import { useQueries } from '@tanstack/react-query';
import { getAlarmFrames, type AlarmFrame } from '../api/frames';
import { getSession } from '../services/sessions';
import { useProfileScope } from './useProfileScope';
import { useCurrentProfile } from './useCurrentProfile';
import { useProfileStore } from '../stores/profile';
import { useSettingsStore } from '../stores/settings';
import { queryKeys } from '../lib/query/query-keys';
import { TIMELINE } from '../lib/zmninja-ng-constants';
import { createLimiter } from '../lib/async-pool';
import type { ProfileId } from '../api/types';
import type { AlarmMark, TimelineEvent } from '../components/timeline/timeline-layout';

// One gate for every frames request in the app: each scans all frame rows of
// its events, and a pile of them at once timed every one out on a busy server.
const framesLimit = createLimiter(TIMELINE.alarmFramesConcurrency);

/** ZoneMinder's cause for events from continuous (Record/Mocord) recording. */
const CONTINUOUS_CAUSE = 'Continuous';

export function useTimelineAlarmFrames({ events }: { events: TimelineEvent[] }) {
  const scope = useProfileScope();
  const singleId = scope?.profiles[0]?.id;
  const { settings } = useCurrentProfile();
  const currentProfileId = useProfileStore((state) => state.currentProfileId);
  const updateSettings = useSettingsStore((state) => state.updateProfileSettings);
  const on = settings.timelineAlarmMarkers;

  const toggle = useCallback(() => {
    if (!currentProfileId) return;
    updateSettings(currentProfileId, { timelineAlarmMarkers: !on });
  }, [currentProfileId, on, updateSettings]);

  // Fixed blocks of event ids that hold an alarmed event, per profile. Each
  // block's signature (alarmed events, total alarm frames) only changes while
  // one of its events is still in progress, so finished blocks never refetch.
  const buckets = useMemo(() => {
    const size = TIMELINE.alarmFramesBucketSize;
    const out = new Map<string, { pid: ProfileId; bucket: number; events: number; alarms: number }>();
    for (const ev of events) {
      const id = Number(ev.id);
      const pid = (ev.profileId ?? singleId) as ProfileId | undefined;
      if (!pid || !(ev.alarmRatio > 0) || !Number.isInteger(id)) continue;
      const bucket = Math.floor(id / size);
      const key = `${pid}:${bucket}`;
      const b = out.get(key) ?? { pid, bucket, events: 0, alarms: 0 };
      b.events += 1;
      b.alarms += ev.alarmFrames ?? 0;
      out.set(key, b);
    }
    // Newest first: useQueries starts in array order, so the limiter serves
    // the blocks nearest now before older ones.
    return [...out.values()].sort((a, b) => b.bucket - a.bucket);
  }, [events, singleId]);

  // Last data per block, shown while a block whose signature changed refetches.
  const lastByBucket = useRef(new Map<string, AlarmFrame[]>());

  const frames = useQueries({
    queries: buckets.map(({ pid, bucket, events: n, alarms }) => {
      const size = TIMELINE.alarmFramesBucketSize;
      const blockKey = `${pid}:${bucket}`;
      return {
        queryKey: queryKeys.timelineAlarmFrames(pid, bucket, `${n}:${alarms}`),
        // The signal aborts when the Timeline unmounts (a profile switch), so
        // blocks still queued behind the limiter never reach the old server.
        queryFn: async ({ signal }: { signal: AbortSignal }) => {
          const rows = await framesLimit(() => {
            signal.throwIfAborted();
            return getAlarmFrames(getSession(pid).client, String(bucket * size), String(bucket * size + size - 1), signal);
          });
          lastByBucket.current.set(blockKey, rows);
          return rows;
        },
        enabled: on,
        staleTime: Infinity,
        // A failed block is a slow server; retrying only adds load. The next
        // signature change or page visit asks again.
        retry: false,
        placeholderData: () => lastByBucket.current.get(blockKey),
      };
    }),
    combine: (results) => results.map((r) => r.data),
  });

  const withAlarms = useMemo(() => {
    if (!on) return events;
    // Event ids collide across servers, so frames are keyed by owning profile.
    const byEvent = new Map<string, AlarmFrame[]>();
    buckets.forEach(({ pid }, i) => {
      for (const f of frames[i] ?? []) {
        const key = `${pid}:${f.eventId}`;
        const list = byEvent.get(key);
        if (list) list.push(f);
        else byEvent.set(key, [f]);
      }
    });
    return events.map((ev) => {
      const found = byEvent.get(`${ev.profileId ?? singleId}:${ev.id}`);
      const subdued = ev.cause === CONTINUOUS_CAUSE;
      if (!found && !subdued) return ev;
      const alarms: AlarmMark[] | undefined = found?.map((f) => ({ ms: ev.startMs + f.delta * 1000, score: f.score }));
      return { ...ev, ...(alarms && { alarms }), ...(subdued && { subdued }) };
    });
  }, [on, events, buckets, frames, singleId]);

  return { events: withAlarms, on, toggle };
}
