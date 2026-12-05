/**
 * Alarm markers for the Timeline (refs #622).
 *
 * On a monitor set to Record or Mocord, back-to-back 5-10 minute events cover
 * the whole day and the bars alone say nothing about when motion happened.
 * This hook asks each profile in scope for the alarm frames of its loaded
 * events (one request per profile, over the id range of the events whose
 * AlarmFrames count is above 0) and pins every frame to its event at
 * `start + Delta`, which needs no timezone handling because Delta is relative
 * to the event.
 *
 * The toolbar switch is a profile setting, on by default. Off means the
 * frames query is disabled, so nothing is fetched.
 */

import { useCallback, useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';
import { getAlarmFrames, type AlarmFrame } from '../api/frames';
import { getSession } from '../services/sessions';
import { useProfileScope } from './useProfileScope';
import { useCurrentProfile } from './useCurrentProfile';
import { useProfileStore } from '../stores/profile';
import { useSettingsStore } from '../stores/settings';
import { queryKeys } from '../lib/query/query-keys';
import type { ProfileId } from '../api/types';
import type { AlarmMark, TimelineEvent } from '../components/timeline/timeline-layout';

export function useTimelineAlarmFrames({ events }: { events: TimelineEvent[] }) {
  const scope = useProfileScope();
  const profiles = useMemo(() => scope?.profiles ?? [], [scope?.profiles]);
  const singleId = profiles[0]?.id;
  const { settings } = useCurrentProfile();
  const currentProfileId = useProfileStore((state) => state.currentProfileId);
  const updateSettings = useSettingsStore((state) => state.updateProfileSettings);
  const on = settings.timelineAlarmMarkers;

  const toggle = useCallback(() => {
    if (!currentProfileId) return;
    updateSettings(currentProfileId, { timelineAlarmMarkers: !on });
  }, [currentProfileId, on, updateSettings]);

  // Id range of each profile's alarmed events. Event ids rise with start
  // time, so this is the loaded window without the quiet events at its ends.
  const ranges = useMemo(() => {
    const out = new Map<ProfileId, { min: number; max: number }>();
    for (const ev of events) {
      const id = Number(ev.id);
      const pid = (ev.profileId ?? singleId) as ProfileId | undefined;
      if (!pid || !(ev.alarmRatio > 0) || !Number.isFinite(id)) continue;
      const r = out.get(pid);
      out.set(pid, r ? { min: Math.min(r.min, id), max: Math.max(r.max, id) } : { min: id, max: id });
    }
    return out;
  }, [events, singleId]);

  // ponytail: one unpaged request for the whole id range; a busy 24/7 day can
  // be several MB. Request only the visible time range if that shows up.
  const framesByProfile = useQueries({
    queries: profiles.map((p) => {
      const r = ranges.get(p.id);
      const min = String(r?.min ?? '');
      const max = String(r?.max ?? '');
      return {
        queryKey: queryKeys.timelineAlarmFrames(p.id, min, max),
        queryFn: () => getAlarmFrames(getSession(p.id).client, min, max),
        enabled: on && r !== undefined,
      };
    }),
    combine: (results) => results.map((r) => r.data),
  });

  const withAlarms = useMemo(() => {
    if (!on) return events;
    // Event ids collide across servers, so frames are keyed by owning profile.
    const byEvent = new Map<string, AlarmFrame[]>();
    profiles.forEach((p, i) => {
      for (const f of framesByProfile[i] ?? []) {
        const key = `${p.id}:${f.eventId}`;
        const list = byEvent.get(key);
        if (list) list.push(f);
        else byEvent.set(key, [f]);
      }
    });
    if (byEvent.size === 0) return events;
    return events.map((ev) => {
      const frames = byEvent.get(`${ev.profileId ?? singleId}:${ev.id}`);
      if (!frames) return ev;
      const alarms: AlarmMark[] = frames.map((f) => ({ ms: ev.startMs + f.delta * 1000, score: f.score }));
      return { ...ev, alarms };
    });
  }, [on, events, profiles, framesByProfile, singleId]);

  return { events: withAlarms, on, toggle };
}
