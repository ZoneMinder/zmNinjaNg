/**
 * Hook for monitor alarm control
 *
 * Handles alarm status polling, toggle with optimistic updates, and state management.
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { getAlarmStatus, triggerAlarm, cancelAlarm } from '../../api/monitors';
import { getSession, getCurrentSession } from '../../services/sessions';
import { log, LogLevel } from '../../lib/logger';
import { useBandwidthSettings } from '../../hooks/useBandwidthSettings';
import { useCurrentProfile } from '../../hooks/useCurrentProfile';
import { queryKeys } from '../../lib/query/query-keys';
import { ALARM_CONTROL } from '../../lib/zmninja-ng-constants';
import { parseAlarmState, isArmedState } from '../../lib/monitor/alarm-state';
import type { ProfileId } from '../../api/types';

interface UseAlarmControlOptions {
  monitorId: string | undefined;
  apiBaseUrl?: string;
  /** Owning profile for an /all/ deep route; defaults to the current profile. */
  profileId?: ProfileId;
}

interface UseAlarmControlReturn {
  isAlarmArmed: boolean;
  isAlarmLoading: boolean;
  isAlarmUpdating: boolean;
  hasAlarmStatus: boolean;
  displayAlarmArmed: boolean;
  alarmStatusLabel: string;
  alarmBorderClass: string;
  handleAlarmToggle: (nextValue: boolean) => Promise<void>;
}

export function useAlarmControl({ monitorId, apiBaseUrl, profileId }: UseAlarmControlOptions): UseAlarmControlReturn {
  const { t } = useTranslation();
  const bandwidth = useBandwidthSettings();
  const { currentProfile } = useCurrentProfile();
  const effectiveProfileId = profileId ?? currentProfile?.id;
  const [isAlarmUpdating, setIsAlarmUpdating] = useState(false);
  const [alarmToggleValue, setAlarmToggleValue] = useState(false);
  const [alarmPendingValue, setAlarmPendingValue] = useState<boolean | null>(null);

  const {
    data: alarmStatus,
    isLoading: isAlarmLoading,
    refetch: refetchAlarmStatus,
  } = useQuery({
    queryKey: queryKeys.monitorAlarmStatus(effectiveProfileId, monitorId),
    queryFn: () => getAlarmStatus((profileId ? getSession(profileId) : getCurrentSession()).client, monitorId!, apiBaseUrl),
    enabled: !!monitorId,
    refetchInterval: bandwidth.alarmStatusInterval,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: false,
  });

  // Parse alarm status
  const { isAlarmArmed, hasAlarmStatus, alarmState } = useMemo(() => {
    const state = parseAlarmState(alarmStatus);
    return {
      isAlarmArmed: isArmedState(state),
      hasAlarmStatus: state !== 'unknown',
      alarmState: state,
    };
  }, [alarmStatus]);

  // Border class based on alarm state
  const alarmBorderClass = useMemo(() => {
    if (alarmState === 'alarm') return 'ring-4 ring-orange-500/70';
    if (alarmState === 'alert' || alarmState === 'tape') return 'ring-4 ring-red-500/70';
    return 'ring-0';
  }, [alarmState]);

  const displayAlarmArmed =
    alarmPendingValue ?? (isAlarmUpdating ? alarmToggleValue : isAlarmArmed);

  const alarmStatusLabel = hasAlarmStatus
    ? displayAlarmArmed
      ? t('monitor_detail.alarm_armed')
      : t('monitor_detail.alarm_disarmed')
    : t('common.unknown');

  // Sync toggle value with actual alarm status
  useEffect(() => {
    if (!hasAlarmStatus) return;
    setAlarmToggleValue(isAlarmArmed);
    if (alarmPendingValue !== null && alarmPendingValue === isAlarmArmed) {
      setAlarmPendingValue(null);
    }
  }, [hasAlarmStatus, isAlarmArmed, monitorId]);

  // Clear pending value after timeout
  useEffect(() => {
    if (alarmPendingValue === null) return;

    const timeout = setTimeout(() => {
      setAlarmPendingValue(null);
    }, ALARM_CONTROL.pendingClearMs);

    return () => clearTimeout(timeout);
  }, [alarmPendingValue]);

  const handleAlarmToggle = useCallback(
    async (nextValue: boolean) => {
      if (!monitorId) return;

      const previousValue = alarmToggleValue;
      setAlarmToggleValue(nextValue);
      setAlarmPendingValue(nextValue);
      setIsAlarmUpdating(true);

      try {
        const client = (profileId ? getSession(profileId) : getCurrentSession()).client;
        if (nextValue) {
          await triggerAlarm(client, monitorId, apiBaseUrl);
        } else {
          await cancelAlarm(client, monitorId, apiBaseUrl);
        }
        await refetchAlarmStatus();
        setTimeout(() => {
          refetchAlarmStatus();
        }, ALARM_CONTROL.recheckDelayMs);
        toast.success(
          nextValue
            ? t('monitor_detail.alarm_armed_toast')
            : t('monitor_detail.alarm_disarmed_toast')
        );
      } catch (toggleError) {
        log.monitorDetail('Alarm toggle failed', LogLevel.ERROR, {
          monitorId,
          nextValue,
          error: toggleError,
        });
        setAlarmToggleValue(previousValue);
        setAlarmPendingValue(previousValue);
        toast.error(t('monitor_detail.alarm_failed'));
      } finally {
        setIsAlarmUpdating(false);
      }
    },
    [monitorId, apiBaseUrl, profileId, alarmToggleValue, refetchAlarmStatus, t]
  );

  return {
    isAlarmArmed,
    isAlarmLoading,
    isAlarmUpdating,
    hasAlarmStatus,
    displayAlarmArmed,
    alarmStatusLabel,
    alarmBorderClass,
    handleAlarmToggle,
  };
}
