/**
 * useProfileChecks Hook (refs #603)
 *
 * Whether each of a profile's three addresses answers: the portal page, the
 * API (its monitor list, the same `queryKeys.monitors` query the pages hold)
 * and the stream path (useZmsProbes). Each check is undefined while it runs or
 * when it can't tell; a disabled or missing profile gets no checks.
 *
 * The Profiles page is where a broken address gets diagnosed, so every check
 * runs again on mount instead of showing a cached result (refs #613).
 */

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getMonitors } from '../api/monitors';
import { getSession } from '../services/sessions';
import { queryKeys } from '../lib/query/query-keys';
import { probePortal } from '../lib/zm/zms-probe';
import { ZMS_PROBE } from '../lib/zmninja-ng-constants';
import { useZmsProbes } from './useZmsProbes';
import type { Profile } from '../api/types';

/** `refused`: the server sent a frame the app could not load, usually the certificate (refs #629). */
export type ProfileCheck = { state: 'ok' } | { state: 'failed'; status: number } | { state: 'refused' } | undefined;

export interface ProfileChecks {
  portal: ProfileCheck;
  api: ProfileCheck;
  streaming: ProfileCheck;
}

export function useProfileChecks(profile: Profile | null | undefined): ProfileChecks {
  const active = !!profile && !profile.disabled;
  const ids = useMemo(() => (active && profile ? [profile.id] : []), [active, profile]);

  const portal = useQuery({
    queryKey: queryKeys.portalProbe(profile?.id, profile?.portalUrl ?? ''),
    queryFn: () => probePortal(profile!.portalUrl),
    enabled: active,
    staleTime: ZMS_PROBE.staleTimeMs,
    refetchOnMount: 'always',
    retry: false,
  });
  const monitors = useQuery({
    queryKey: queryKeys.monitors(profile?.id),
    queryFn: () => getMonitors(getSession(profile!.id).client, profile!.id),
    enabled: active,
    refetchOnMount: 'always',
  });
  const streams = useZmsProbes(ids, { fresh: true }).map((e) => e.result);

  const failedStream = streams.find((r) => r?.state === 'failed');
  const errorStatus = (monitors.error as { status?: number } | null)?.status;

  return {
    portal:
      portal.data?.state === 'ok' ? { state: 'ok' }
      : portal.data?.state === 'failed' ? { state: 'failed', status: portal.data.status }
      : undefined,
    // The error first: a failed refetch keeps the last good data alongside it,
    // and that data can come from an API URL the profile no longer uses.
    api: monitors.isError
      ? (errorStatus ? { state: 'failed', status: errorStatus } : undefined)
      : monitors.data ? { state: 'ok' } : undefined,
    streaming:
      failedStream?.state === 'failed' ? { state: 'failed', status: failedStream.status }
      : streams.some((r) => r?.state === 'refused') ? { state: 'refused' }
      // One answering path is enough: a second server the app can't reach
      // gives no status, which is no verdict either way.
      : streams.some((r) => r?.state === 'ok') ? { state: 'ok' }
      : undefined,
  };
}
