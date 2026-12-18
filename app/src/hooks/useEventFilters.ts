/**
 * Event Filters Hook
 *
 * Filter selections are saved to settings immediately on change (no Apply needed).
 * Settings store is the source of truth for persistence, and the user's own
 * filter never goes into the URL.
 *
 * Filter params in the URL come from a link in another view (a monitor card,
 * event detail, the dashboard timeline). That filter shows for the visit only;
 * the first change the user makes saves the whole filter on screen and drops
 * the params (refs #619).
 */

import { useState, useLayoutEffect, useCallback, useMemo, useRef } from 'react';
import { useSearchParams, useLocation } from 'react-router-dom';
import { useCurrentProfile } from './useCurrentProfile';
import { useProfileStore } from '../stores/profile';
import { isAggregateProfileId } from '../api/types';
import { useSettingsStore, type LinkedEventFilter, type ProfileSettings } from '../stores/settings';
import type { EventFilters } from '../api/events';
import { log, LogLevel } from '../lib/logger';
import { ZM_LINKED_CAUSE } from '../lib/zm/zm-constants';
import { withFreshQuickRange } from '../lib/time';

/** Sentinel value for the "All tagged events" filter option */
export const ALL_TAGS_FILTER_ID = '__all_tags__';

interface UseEventFiltersReturn {
  filters: EventFilters;
  selectedMonitorIds: string[];
  selectedTagIds: string[];
  startDateInput: string;
  endDateInput: string;
  favoritesOnly: boolean;
  archivedOnly: boolean;
  onlyDetectedObjects: boolean;
  /** Linked recordings: every event, only linked ones, or none (refs #493). */
  linkedFilter: LinkedEventFilter;
  activeQuickRange: number | null;
  /** The filter on screen came from a link and is not saved (refs #619). */
  isLinked: boolean;
  /** Save the linked filter on screen as the user's own; no-op otherwise. */
  keepLinkedFilter: () => void;
  setSelectedMonitorIds: (ids: string[]) => void;
  setSelectedTagIds: (ids: string[]) => void;
  setStartDateInput: (date: string) => void;
  setEndDateInput: (date: string) => void;
  setFavoritesOnly: (enabled: boolean) => void;
  setArchivedOnly: (enabled: boolean) => void;
  setOnlyDetectedObjects: (enabled: boolean) => void;
  setLinkedFilter: (value: LinkedEventFilter) => void;
  setActiveQuickRange: (hours: number | null) => void;
  clearFilters: () => void;
  /** Move an active quick range's window up to now; false when there is none to move. */
  refreshQuickRange: () => boolean;
  /** Replace every filter field with a saved snapshot (refs #544). */
  loadFilters: (saved: ProfileSettings['eventsPageFilters']) => void;
  clearDateRange: () => void;
  toggleMonitorSelection: (monitorId: string) => void;
  toggleTagSelection: (tagId: string) => void;
  activeFilterCount: number;
}

function formatInputDate(isoString: string | null | undefined): string {
  if (!isoString) return '';
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return isoString;
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`;
  } catch (error) {
    log.time('Date filter parse failed', LogLevel.DEBUG, { error });
    return isoString;
  }
}

type FilterState = ProfileSettings['eventsPageFilters'];

/** The URL params a link from another view sets. */
const URL_FILTER_KEYS = ['monitorId', 'tagIds', 'startDateTime', 'endDateTime', 'favorites', 'archived'] as const;

/** True if any link filter param is present in the URL. */
function hasUrlFilters(searchParams: URLSearchParams): boolean {
  return URL_FILTER_KEYS.some((key) => searchParams.has(key));
}

/** The search params without the link filter (and its All-mode profile). */
function withoutUrlFilters(searchParams: URLSearchParams): URLSearchParams {
  const params = new URLSearchParams(searchParams);
  for (const key of URL_FILTER_KEYS) params.delete(key);
  params.delete('profileId');
  return params;
}

/**
 * The whole filter a link shows. Fields the URL does not carry are off, so the
 * screen matches what the link asked for.
 *
 * In All mode the monitor ids are bare and `?profileId=` names their server.
 * The aggregate selection uses `${profileId}:${monitorId}` tokens
 * (EventsFilterPopover, resolveOwnMonitorIds), and a bare id would match the
 * same number on every server once saved, so it is composed here (refs #619).
 */
function linkedFilterState(searchParams: URLSearchParams, aggregate: boolean): FilterState {
  const get = (key: string) => searchParams.get(key);
  const owner = aggregate ? get('profileId') : null;
  const monitorIds = (get('monitorId') || '').split(',').filter(Boolean)
    .map((id) => (owner && !id.includes(':') ? `${owner}:${id}` : id));
  return {
    monitorIds,
    tagIds: (get('tagIds') || '').split(',').filter(Boolean),
    startDateTime: formatInputDate(get('startDateTime')),
    endDateTime: formatInputDate(get('endDateTime')),
    favoritesOnly: get('favorites') === 'true',
    archivedOnly: get('archived') === 'true',
    onlyDetectedObjects: false,
    linkedFilter: 'all',
    activeQuickRange: null,
  };
}

/** The saved filter, filling keys a bucket persisted before they existed. */
function savedFilterState(saved: FilterState | undefined): FilterState {
  return {
    monitorIds: saved?.monitorIds ?? [],
    tagIds: saved?.tagIds ?? [],
    startDateTime: saved?.startDateTime ?? '',
    endDateTime: saved?.endDateTime ?? '',
    favoritesOnly: saved?.favoritesOnly ?? false,
    archivedOnly: saved?.archivedOnly ?? false,
    onlyDetectedObjects: saved?.onlyDetectedObjects ?? false,
    // The settings object is spread rather than deep-merged (refs #493).
    linkedFilter: saved?.linkedFilter ?? 'all',
    activeQuickRange: saved?.activeQuickRange ?? null,
  };
}

/** Identity of the link filter in the URL, to notice a new link while mounted. */
function linkKey(searchParams: URLSearchParams): string {
  return [...URL_FILTER_KEYS, 'profileId'].map((key) => searchParams.get(key)).join('|');
}

function toggled(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

export function useEventFilters(): UseEventFiltersReturn {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const { settings } = useCurrentProfile();
  // Filters persist against currentProfileId, not the current profile: while
  // aggregating there is no current profile, only the active aggregate's id,
  // and that id is the bucket `settings` already resolves to. Keying the
  // writes off currentProfile instead left every aggregate selection
  // unpersisted and the restore below dead (refs #337).
  const currentProfileId = useProfileStore((state) => state.currentProfileId);
  const aggregate = isAggregateProfileId(currentProfileId);
  // The link the user already made their own. The router may render once more
  // with its params before dropping them, and that render must not show the
  // link again.
  const [droppedLink, setDroppedLink] = useState<string | null>(null);
  const isLinked = hasUrlFilters(searchParams) && linkKey(searchParams) !== droppedLink;

  // Hydrated synchronously: the first render must already carry the filter, or
  // the Events page fetches the unfiltered list and restores scroll against it
  // (refs #197). A saved quick range is measured back from now (refs #556).
  const [initial] = useState(() => (isLinked
    ? linkedFilterState(searchParams, aggregate)
    : withFreshQuickRange(savedFilterState(settings?.eventsPageFilters))));
  // The `_set*` setters are raw React setters: they update state only and do
  // NOT save. They are for showing a filter from the URL or settings. Every
  // user-driven change goes through the wrapped `set*` functions below.
  const [selectedMonitorIds, _setMonitorIds] = useState<string[]>(initial.monitorIds);
  const [startDateInput, _setStartDate] = useState(initial.startDateTime);
  const [endDateInput, _setEndDate] = useState(initial.endDateTime);
  const [favoritesOnly, _setFavoritesOnly] = useState(initial.favoritesOnly);
  const [archivedOnly, _setArchivedOnly] = useState(initial.archivedOnly);
  const [selectedTagIds, _setTagIds] = useState<string[]>(initial.tagIds);
  const [onlyDetectedObjects, _setOnlyDetected] = useState(initial.onlyDetectedObjects);
  const [linkedFilter, _setLinkedFilter] = useState<LinkedEventFilter>(initial.linkedFilter);
  const [activeQuickRange, _setActiveQuickRange] = useState<number | null>(initial.activeQuickRange);

  const show = useCallback((f: FilterState) => {
    _setMonitorIds(f.monitorIds);
    _setTagIds(f.tagIds);
    _setStartDate(f.startDateTime);
    _setEndDate(f.endDateTime);
    _setFavoritesOnly(f.favoritesOnly);
    _setArchivedOnly(f.archivedOnly);
    _setOnlyDetected(f.onlyDetectedObjects);
    _setLinkedFilter(f.linkedFilter);
    _setActiveQuickRange(f.activeQuickRange);
  }, []);

  // The filter on screen, synced after each render and updated synchronously
  // by each change, so several changes in one handler (a quick-range chip
  // sets three fields) all land in what is saved.
  const shownRef = useRef<FilterState>(initial);
  useLayoutEffect(() => {
    shownRef.current = {
      monitorIds: selectedMonitorIds, tagIds: selectedTagIds, startDateTime: startDateInput,
      endDateTime: endDateInput, favoritesOnly, archivedOnly, onlyDetectedObjects, linkedFilter, activeQuickRange,
    };
  }, [selectedMonitorIds, selectedTagIds, startDateInput, endDateInput, favoritesOnly, archivedOnly, onlyDetectedObjects, linkedFilter, activeQuickRange]);
  // Save the whole filter on screen with `patch` applied. On a linked list the
  // first change makes that filter the user's own: the link params go, and
  // the loaded preset's name with them, since it no longer describes it.
  // Repeating that for a second change in the same handler is harmless.
  const routeState = location.state;
  const commit = useCallback((patch: Partial<FilterState>) => {
    shownRef.current = { ...shownRef.current, ...patch };
    const update: Partial<ProfileSettings> = { eventsPageFilters: shownRef.current };
    if (isLinked) {
      update.activeEventFilterPreset = '';
      setDroppedLink(linkKey(searchParams));
      setSearchParams(withoutUrlFilters, { replace: true, state: routeState });
    }
    if (currentProfileId) useSettingsStore.getState().updateProfileSettings(currentProfileId, update);
  }, [isLinked, searchParams, setSearchParams, routeState, currentProfileId]);

  const setSelectedMonitorIds = useCallback((ids: string[]) => { _setMonitorIds(ids); commit({ monitorIds: ids }); }, [commit]);
  const setSelectedTagIds = useCallback((ids: string[]) => { _setTagIds(ids); commit({ tagIds: ids }); }, [commit]);
  const setStartDateInput = useCallback((date: string) => { _setStartDate(date); commit({ startDateTime: date }); }, [commit]);
  const setEndDateInput = useCallback((date: string) => { _setEndDate(date); commit({ endDateTime: date }); }, [commit]);
  const setFavoritesOnly = useCallback((v: boolean) => { _setFavoritesOnly(v); commit({ favoritesOnly: v }); }, [commit]);
  const setArchivedOnly = useCallback((v: boolean) => { _setArchivedOnly(v); commit({ archivedOnly: v }); }, [commit]);
  const setOnlyDetectedObjects = useCallback((v: boolean) => { _setOnlyDetected(v); commit({ onlyDetectedObjects: v }); }, [commit]);
  const setLinkedFilter = useCallback((v: LinkedEventFilter) => { _setLinkedFilter(v); commit({ linkedFilter: v }); }, [commit]);
  const setActiveQuickRange = useCallback((h: number | null) => { _setActiveQuickRange(h); commit({ activeQuickRange: h }); }, [commit]);
  const keepLinkedFilter = useCallback(() => { if (isLinked) commit({}); }, [isLinked, commit]);

  // ----- Follow the URL and the saved filter while mounted -----
  // The page stays mounted when the route changes only its search: the
  // sidebar's Events link on a linked list drops the params, and that must
  // bring back the saved filter, with a quick range measured from now. Done
  // while rendering (React's "adjusting state when a prop changes"), seeded
  // with what `initial` came from so the first render does not put back the
  // stale window `initial` re-anchored (refs #556).
  const source = isLinked ? `link:${linkKey(searchParams)}` : `saved:${JSON.stringify(settings.eventsPageFilters)}`;
  // A profile switch on the same page also re-anchors the next profile's
  // saved quick range.
  const [shownSource, setShownSource] = useState(source);
  const [shownProfileId, setShownProfileId] = useState(currentProfileId);
  const profileChanged = currentProfileId !== shownProfileId;
  if (currentProfileId && (source !== shownSource || profileChanged)) {
    // A link the user made their own is already on screen and saved.
    const leftLink = shownSource.startsWith('link:') && shownSource !== `link:${droppedLink}`;
    setShownSource(source);
    setShownProfileId(currentProfileId);
    const saved = savedFilterState(settings.eventsPageFilters);
    show(isLinked ? linkedFilterState(searchParams, aggregate) : leftLink || profileChanged ? withFreshQuickRange(saved) : saved);
  }

  // Derive EventFilters from local state (not URL).
  const filters: EventFilters = useMemo(
    () => ({
      limit: settings.defaultEventLimit || 100,
      sort: searchParams.get('sort') || 'StartDateTime',
      direction: (searchParams.get('direction') as 'asc' | 'desc') || 'desc',
      monitorId: selectedMonitorIds.length > 0 ? selectedMonitorIds.join(',') : undefined,
      startDateTime: startDateInput || undefined,
      endDateTime: endDateInput || undefined,
      notesRegexp: onlyDetectedObjects ? 'detected:' : undefined,
      archived: archivedOnly || undefined,
      // One cause, two directions: ZoneMinder matches Cause REGEXP for the
      // events a linked monitor recorded, and Cause NOT REGEXP for everything
      // else (refs #493).
      cause: linkedFilter === 'only' ? ZM_LINKED_CAUSE : undefined,
      causeExclude: linkedFilter === 'hide' ? ZM_LINKED_CAUSE : undefined,
    }),
    [searchParams, settings.defaultEventLimit, selectedMonitorIds, startDateInput, endDateInput, onlyDetectedObjects, archivedOnly, linkedFilter]
  );

  // A refresh on "past 4 hours" means the past 4 hours from now, not from when
  // the chip was pressed. The new range changes the query key, which fetches it,
  // so the caller only refetches when this returns false (refs #556).
  const refreshQuickRange = useCallback((): boolean => {
    const { startDateTime, endDateTime } = withFreshQuickRange({
      startDateTime: startDateInput, endDateTime: endDateInput, activeQuickRange,
    });
    if (startDateTime === startDateInput && endDateTime === endDateInput) return false;
    setStartDateInput(startDateTime);
    setEndDateInput(endDateTime);
    return true;
  }, [startDateInput, endDateInput, activeQuickRange, setStartDateInput, setEndDateInput]);

  const clearFilters = useCallback(() => {
    setSelectedMonitorIds([]);
    setSelectedTagIds([]);
    setStartDateInput('');
    setEndDateInput('');
    setFavoritesOnly(false);
    setArchivedOnly(false);
    setOnlyDetectedObjects(false);
    setLinkedFilter('all');
    setActiveQuickRange(null);
  }, [setSelectedMonitorIds, setSelectedTagIds, setStartDateInput, setEndDateInput, setFavoritesOnly, setArchivedOnly, setOnlyDetectedObjects, setLinkedFilter, setActiveQuickRange]);

  // Replace the whole filter with a saved one (refs #544). A quick range is
  // re-anchored to now: "past 4 hours" saved last week means the past 4 hours.
  const loadFilters = useCallback((saved: FilterState) => {
    const { startDateTime, endDateTime } = withFreshQuickRange(saved);
    setSelectedMonitorIds(saved.monitorIds);
    setSelectedTagIds(saved.tagIds);
    setStartDateInput(startDateTime);
    setEndDateInput(endDateTime);
    setFavoritesOnly(saved.favoritesOnly);
    setArchivedOnly(saved.archivedOnly ?? false);
    setOnlyDetectedObjects(saved.onlyDetectedObjects);
    setLinkedFilter(saved.linkedFilter ?? 'all');
    setActiveQuickRange(saved.activeQuickRange ?? null);
  }, [setSelectedMonitorIds, setSelectedTagIds, setStartDateInput, setEndDateInput, setFavoritesOnly, setArchivedOnly, setOnlyDetectedObjects, setLinkedFilter, setActiveQuickRange]);

  // Clear only the time filter, leaving monitor/tag/favorite scope intact.
  // The "x" beside the quick-range chips uses this so removing the time window
  // does not also widen the view to every monitor (refs #194).
  const clearDateRange = useCallback(() => {
    setStartDateInput('');
    setEndDateInput('');
    setActiveQuickRange(null);
  }, [setStartDateInput, setEndDateInput, setActiveQuickRange]);

  const toggleMonitorSelection = useCallback((monitorId: string) => {
    setSelectedMonitorIds(toggled(shownRef.current.monitorIds, monitorId));
  }, [setSelectedMonitorIds]);

  const toggleTagSelection = useCallback((tagId: string) => {
    setSelectedTagIds(toggled(shownRef.current.tagIds, tagId));
  }, [setSelectedTagIds]);

  const activeFilterCount = useMemo(
    () =>
      [
        selectedMonitorIds.length > 0 ? 1 : null,
        selectedTagIds.length > 0 ? 1 : null,
        startDateInput ? 1 : null,
        endDateInput ? 1 : null,
        favoritesOnly ? 1 : null,
        archivedOnly ? 1 : null,
        onlyDetectedObjects ? 1 : null,
        linkedFilter !== 'all' ? 1 : null,
      ].filter(Boolean).length,
    [selectedMonitorIds.length, selectedTagIds.length, startDateInput, endDateInput, favoritesOnly, archivedOnly, onlyDetectedObjects, linkedFilter]
  );

  return {
    filters, selectedMonitorIds, selectedTagIds, startDateInput, endDateInput, favoritesOnly, archivedOnly, onlyDetectedObjects, linkedFilter, activeQuickRange,
    isLinked, keepLinkedFilter,
    setSelectedMonitorIds, setSelectedTagIds, setStartDateInput, setEndDateInput, setFavoritesOnly, setArchivedOnly, setOnlyDetectedObjects, setLinkedFilter, setActiveQuickRange,
    refreshQuickRange, clearFilters, loadFilters, clearDateRange, toggleMonitorSelection, toggleTagSelection, activeFilterCount,
  };
}
