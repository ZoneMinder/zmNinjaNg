/**
 * Timeline Filters Hook
 *
 * Persists filter selections to the settings store.
 * Mirrors Events filter options (monitors, date range, object detection)
 * but stored independently under timelinePageFilters.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { useCurrentProfile } from './useCurrentProfile';
import { useProfileStore } from '../stores/profile';
import { useSettingsStore } from '../stores/settings';
import { formatLocalDateTime, withFreshQuickRange } from '../lib/time';

export interface UseTimelineFiltersReturn {
  selectedMonitorIds: string[];
  startDateInput: string;
  endDateInput: string;
  onlyDetectedObjects: boolean;
  causeFilter: string;
  activeQuickRange: number | null;
  setSelectedMonitorIds: (ids: string[]) => void;
  setStartDateInput: (date: string) => void;
  setEndDateInput: (date: string) => void;
  setOnlyDetectedObjects: (enabled: boolean) => void;
  setCauseFilter: (cause: string) => void;
  setActiveQuickRange: (hours: number | null) => void;
  /** Move an active quick range's window up to now; false when nothing moved. */
  refreshQuickRange: () => boolean;
  clearFilters: () => void;
  /** Clear only the date window and quick range, keeping monitors and cause. */
  clearDateRange: () => void;
  activeFilterCount: number;
}

function saveFilterField(profileId: string, field: string, value: unknown) {
  const store = useSettingsStore.getState();
  const current = store.getProfileSettings(profileId).timelinePageFilters;
  store.updateProfileSettings(profileId, {
    timelinePageFilters: { ...current, [field]: value },
  });
}

export function useTimelineFilters(): UseTimelineFiltersReturn {
  const { settings } = useCurrentProfile();
  // Persist against currentProfileId, which is the ALL sentinel in All mode
  // and a real profile id in single mode - the same bucket `settings` reads
  // back. Keyed off the current profile instead, every All-mode selection was
  // discarded on unmount, since All mode has no current profile (refs #337).
  // monitorIds stay bare ids in both modes, matching what the Timeline filter
  // panel selects from: its All-mode monitor list is flat and unwrapped, the
  // accepted v1 scope on ids colliding across servers (useScopedTimelineEvents).
  const currentProfileId = useProfileStore((state) => state.currentProfileId);

  // The `_set*` setters are raw React setters: they update state only and do
  // NOT save. Every user-driven change goes through the wrapped `set*` below.
  const [selectedMonitorIds, _setMonitorIds] = useState<string[]>([]);
  const [startDateInput, _setStartDate] = useState('');
  const [endDateInput, _setEndDate] = useState('');
  const [onlyDetectedObjects, _setOnlyDetected] = useState(false);
  const [causeFilter, _setCauseFilter] = useState('');
  const [activeQuickRange, _setActiveQuickRange] = useState<number | null>(null);

  const profileIdRef = useRef<string | null>(null);
  profileIdRef.current = currentProfileId;

  const setSelectedMonitorIds = useCallback((ids: string[]) => {
    _setMonitorIds(ids);
    if (profileIdRef.current) saveFilterField(profileIdRef.current, 'monitorIds', ids);
  }, []);

  const setStartDateInput = useCallback((date: string) => {
    _setStartDate(date);
    if (profileIdRef.current) saveFilterField(profileIdRef.current, 'startDateTime', date);
  }, []);

  const setEndDateInput = useCallback((date: string) => {
    _setEndDate(date);
    if (profileIdRef.current) saveFilterField(profileIdRef.current, 'endDateTime', date);
  }, []);

  const setOnlyDetectedObjects = useCallback((enabled: boolean) => {
    _setOnlyDetected(enabled);
    if (profileIdRef.current) saveFilterField(profileIdRef.current, 'onlyDetectedObjects', enabled);
  }, []);

  const setCauseFilter = useCallback((cause: string) => {
    _setCauseFilter(cause);
    if (profileIdRef.current) saveFilterField(profileIdRef.current, 'causeFilter', cause);
  }, []);

  const setActiveQuickRange = useCallback((hours: number | null) => {
    _setActiveQuickRange(hours);
    if (profileIdRef.current) saveFilterField(profileIdRef.current, 'activeQuickRange', hours);
  }, []);

  // Restore from persisted settings on mount / profile change
  const prevSettingsRef = useRef<string>('');
  const prevProfileRef = useRef<string | null>(null);
  useEffect(() => {
    if (!currentProfileId) return;
    const persisted = settings.timelinePageFilters;
    const settingsKey = JSON.stringify(persisted);
    const profileChanged = currentProfileId !== prevProfileRef.current;
    if (!profileChanged && settingsKey === prevSettingsRef.current) return;
    // Only the mount or a profile switch re-anchors: other runs echo what the
    // user just set.
    const saved = profileChanged ? withFreshQuickRange(persisted, formatLocalDateTime) : persisted;
    prevSettingsRef.current = settingsKey;
    prevProfileRef.current = currentProfileId;

    _setMonitorIds(saved.monitorIds);
    _setStartDate(saved.startDateTime);
    _setEndDate(saved.endDateTime);
    _setOnlyDetected(saved.onlyDetectedObjects);
    _setCauseFilter(saved.causeFilter ?? '');
    _setActiveQuickRange(saved.activeQuickRange ?? null);
  }, [currentProfileId, settings.timelinePageFilters]);

  // Auto-refresh on "past 8 hours" means the past 8 hours from now. A new range
  // changes the query key, which fetches it; on false the caller refetches.
  const refreshQuickRange = useCallback((): boolean => {
    const { startDateTime, endDateTime } = withFreshQuickRange(
      { startDateTime: startDateInput, endDateTime: endDateInput, activeQuickRange },
      formatLocalDateTime,
    );
    if (startDateTime === startDateInput && endDateTime === endDateInput) return false;
    setStartDateInput(startDateTime);
    setEndDateInput(endDateTime);
    return true;
  }, [startDateInput, endDateInput, activeQuickRange, setStartDateInput, setEndDateInput]);

  const clearFilters = useCallback(() => {
    setSelectedMonitorIds([]);
    setStartDateInput('');
    setEndDateInput('');
    setOnlyDetectedObjects(false);
    setCauseFilter('');
    setActiveQuickRange(null);
  }, [setSelectedMonitorIds, setStartDateInput, setEndDateInput, setOnlyDetectedObjects, setCauseFilter, setActiveQuickRange]);

  const clearDateRange = useCallback(() => {
    setStartDateInput('');
    setEndDateInput('');
    setActiveQuickRange(null);
  }, [setStartDateInput, setEndDateInput, setActiveQuickRange]);

  const activeFilterCount =
    (selectedMonitorIds.length > 0 ? 1 : 0) +
    (startDateInput ? 1 : 0) +
    (endDateInput ? 1 : 0) +
    (onlyDetectedObjects ? 1 : 0) +
    (causeFilter ? 1 : 0);

  return {
    selectedMonitorIds, startDateInput, endDateInput, onlyDetectedObjects, causeFilter, activeQuickRange,
    setSelectedMonitorIds, setStartDateInput, setEndDateInput, setOnlyDetectedObjects, setCauseFilter, setActiveQuickRange,
    refreshQuickRange, clearFilters, clearDateRange, activeFilterCount,
  };
}