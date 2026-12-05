/**
 * Alarm markers for the Timeline (refs #622).
 *
 * On a monitor set to Record or Mocord, back-to-back 5-10 minute events cover
 * the whole day and the bars alone say nothing about when motion happened. This hook asks each
 * profile in scope for the window's alarm frames (one request per profile)
 * and pins every frame to its event at `start + Delta`, which needs no
 * timezone handling because Delta is relative to the event.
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
import { formatForServerInTz, resolveProfileTimezone } from '../lib/time';
import type { AlarmMark, TimelineEvent } from '../components/timeline/timeline-layout';

interface Options {
  events: TimelineEvent[];
  startDate: string;
  endDate: string;
}

export function useTimelineAlarmFrames({ events, startDate, endDate }: Options) {
  const scope = useProfileScope();
  const profiles = useMemo(() => scope?.profiles ?? [], [scope?.profiles]);
  const { settings } = useCurrentProfile();
  const currentProfileId = useProfileStore((state) => state.currentProfileId);
  const updateSettings = useSettingsStore((state) => state.updateProfileSettings);
  const on = settings.timelineAlarmMarkers;

  const toggle = useCallback(() => {
    if (!currentProfileId) return;
    updateSettings(currentProfileId, { timelineAlarmMarkers: !on });
  }, [currentProfileId, on, updateSettings]);

  // ponytail: one unpaged request for the whole window; a busy 24/7 day can
  // be several MB. Split the window by viewport if that shows up in practice.
  const framesByProfile = useQueries({
    queries: profiles.map((p) => ({
      queryKey: queryKeys.timelineAlarmFrames(p.id, startDate, endDate),
      queryFn: () => {
        const tz = resolveProfileTimezone(p.timezone);
        return getAlarmFrames(
          getSession(p.id).client,
          formatForServerInTz(new Date(startDate), tz),
          formatForServerInTz(new Date(endDate), tz)
        );
      },
      enabled: on,
    })),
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
    const singleId = profiles[0]?.id;
    return events.map((ev) => {
      const frames = byEvent.get(`${ev.profileId ?? singleId}:${ev.id}`);
      if (!frames) return ev;
      const alarms: AlarmMark[] = frames.map((f) => ({ ms: ev.startMs + f.delta * 1000, score: f.score }));
      return { ...ev, alarms };
    });
  }, [on, events, profiles, framesByProfile]);

  return { events: withAlarms, on, toggle };
}
