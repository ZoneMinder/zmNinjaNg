/**
 * Montage grid rendering: All-mode per-profile error strips, and the
 * grouped/ungrouped tile grid with its stream-cap overflow message.
 *
 * Extracted from Montage.tsx (refs #337, Phase 4 Task 1 fix round 1 - C2:
 * the page file had grown past the 400-line guideline). Behavior-preserving;
 * Montage.tsx still owns all state and the profile/event-count resolution
 * (single vs All mode), passed in here as plain resolver callbacks so this
 * component stays agnostic of that branching.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { NavigateFunction } from 'react-router-dom';
import GridLayout, { WidthProvider } from 'react-grid-layout';
import type { ItemCallback, Layout } from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import type { Profile, ProfileId } from '../../api/types';
import type { ProfileError } from '../../api/scoped-types';
import type { MonitorFeedFit } from '../../stores/settings';
import { Button } from '../ui/button';
import { ErrorBanner } from '../ui/query-state';
import { resolveQueryError } from '../../lib/query/query-error';
import { handleKeyClick } from '../../lib/tv/tv-a11y';
import { cn } from '../../lib/utils';
import { GRID_LAYOUT, MONTAGE_GRID } from '../../lib/zmninja-ng-constants';
import { MontageMonitor } from '../monitors/MontageMonitor';
import { MontageTileErrorBoundary } from './MontageTileErrorBoundary';
import { ProfileSectionList } from '../profiles/ProfileSectionList';
import { internalColsForCols, tileIdFor, type MontageTileMonitorData } from './hooks/useMontageGrid';

const WrappedGridLayout = WidthProvider(GridLayout);

const SWAP_HINT_TOAST_ID = 'montage-swap-hint';

/** One montage tile's render data. profileId/profileChip are set only in
 *  All mode (see useScopedMonitors), mirroring Monitors.tsx's MonitorGridItem. */
export interface MontageTileItem extends MontageTileMonitorData {
  profileChip?: string;
}

export type MontageGroupedSections = Array<
  [ProfileId, { profileName: string; items: MontageTileItem[] }]
>;

interface MontageErrorStripsProps {
  errors: ProfileError[];
  onRetry: (profileId: ProfileId) => void;
}

/** Per-profile error strips, All mode only (see visibleErrors in Montage.tsx
 *  - zero-data suppression already applied by the caller). */
export function MontageErrorStrips({ errors, onRetry }: MontageErrorStripsProps) {
  const { t } = useTranslation();
  if (errors.length === 0) return null;
  return (
    <div className="space-y-2 px-2 pt-2 sm:px-3">
      {errors.map((err) => (
        <div
          key={err.profileId}
          className="flex items-center gap-2"
          data-testid={`profile-error-strip-${err.profileId}`}
        >
          <ErrorBanner
            className="flex-1"
            // "{name}: {message}" is a raw template join, not a locale key -
            // deliberately mirrors Monitors.tsx's own All-mode error strip
            // (same join, same fallbackKey), so this stays consistent with
            // the sibling page rather than diverging with a new pattern.
            message={`${err.profileName}: ${resolveQueryError(err.error, t, { fallbackKey: 'monitors.failed_to_load' })}`}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => onRetry(err.profileId)}
            data-testid={`profile-error-strip-retry-${err.profileId}`}
          >
            {t('common.retry')}
          </Button>
        </div>
      ))}
    </div>
  );
}

interface MontageGridSectionsProps {
  cappedMonitors: MontageTileItem[];
  groupedSections: MontageGroupedSections | null;
  /** The aggregate the sections belong to; scopes their collapse state. Null
   *  only before a profile is current, when there are no sections either. */
  scopeId: ProfileId | null;
  layout: Layout[];
  gridCols: number;
  isEditMode: boolean;
  overflowCount: number;
  onLayoutChange: (nextLayout: Layout[]) => void;
  onDragStop: (nextLayout: Layout[], oldItem: Layout, newItem: Layout) => void;
  onResizeStop: (layout: Layout[], oldItem: Layout, newItem: Layout) => void;
  navigate: NavigateFunction;
  isFullscreen: boolean;
  isTvMode: boolean;
  focusedMonitorIndex: number;
  showMonitorLabels: boolean;
  objectFit: MonitorFeedFit;
  /** The Montage hover-preview setting; dropped while the layout is edited. */
  hoverPreview: boolean;
  accessToken: string | null;
  isMonitorPinned: (tileId: string) => boolean;
  onPinToggle: (tileId: string) => void;
  /** Edit mode's click-to-swap: the two tiles trade places (refs #631). */
  onSwapTiles: (aId: string, bId: string) => void;
  /** The tile's owning profile: its own server in All mode (profileId set),
   *  the page's current profile in single mode (profileId undefined). */
  resolveOwnerProfile: (profileId: ProfileId | undefined) => Profile | null;
  resolveNewEventCount: (item: MontageTileItem) => number | undefined;
  resolveNewestEventAt: (item: MontageTileItem) => string | null | undefined;
  /** All-mode "reduced" stream tuning: every tile asks its server for a
   *  cheaper stream (refs #337). Always false in single mode. */
  reduceStream: boolean;
  /** All-mode pause-while-hidden: every tile stops streaming (refs #337).
   *  Always false in single mode. */
  paused: boolean;
  /** All-mode viewport gating: this tile is out of view and must hold no
   *  connection (refs #337). Composes with `paused` - either reason stops the
   *  tile. Always false in single mode. */
  isTileGated: (tileId: string) => boolean;
  /** Hands the tile's element to the page's one IntersectionObserver, which
   *  is what answers `isTileGated`. Records the element whether gating is on
   *  or off - only the observing waits for the setting, so turning it on
   *  mid-session finds every tile already registered. */
  registerTile: (tileId: string) => (el: HTMLElement | null) => void;
  /** All-mode idle downgrade: 'snapshot' once the user has left the page
   *  alone long enough (refs #337). Undefined leaves each tile on its own
   *  Streaming Mode. */
  forceViewMode?: 'streaming' | 'snapshot';
}

/** Grouped-by-server sections when the toggle is on (All mode only), or one
 *  combined grid otherwise, plus the stream-cap overflow message. */
export function MontageGridSections({
  cappedMonitors,
  groupedSections,
  scopeId,
  layout,
  gridCols,
  isEditMode,
  overflowCount,
  onLayoutChange,
  onDragStop,
  onResizeStop,
  navigate,
  isFullscreen,
  isTvMode,
  focusedMonitorIndex,
  showMonitorLabels,
  objectFit,
  hoverPreview,
  accessToken,
  isMonitorPinned,
  onPinToggle,
  onSwapTiles,
  resolveOwnerProfile,
  resolveNewEventCount,
  resolveNewestEventAt,
  reduceStream,
  paused,
  isTileGated,
  registerTile,
  forceViewMode,
}: MontageGridSectionsProps) {
  const { t } = useTranslation();

  // Click-to-swap (refs #631): in edit mode a tap selects a tile, a tap on a
  // second tile swaps the two, and a tap on the selected one or Escape
  // cancels. In edit mode react-grid-layout turns every press on a tile into
  // a drag and keeps the pointer release to itself, so a tap is read as a
  // drag that ended where it started, within a tap's travel. Keyboard users
  // press Enter or Space, which arrives as a click with no pointer.
  const [selectedTileId, setSelectedTileId] = useState<string | null>(null);
  const pressRef = useRef<{ x: number; y: number } | null>(null);
  if (!isEditMode && selectedTileId !== null) setSelectedTileId(null);

  useEffect(() => {
    if (!selectedTileId) return;
    toast(t('montage.swap_hint'), { id: SWAP_HINT_TOAST_ID, duration: Infinity });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedTileId(null);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      toast.dismiss(SWAP_HINT_TOAST_ID);
    };
  }, [selectedTileId, t]);

  const pickForSwap = (tileId: string) => {
    if (isMonitorPinned(tileId)) return;
    if (selectedTileId === null) {
      setSelectedTileId(tileId);
      return;
    }
    if (selectedTileId !== tileId) onSwapTiles(selectedTileId, tileId);
    setSelectedTileId(null);
  };

  // The event is a touch event on touch screens, whatever the type says.
  const pointOf = (e: MouseEvent | TouchEvent) => {
    const point = 'changedTouches' in e ? e.changedTouches[0] : e;
    return { x: point.clientX, y: point.clientY };
  };

  const handleDragStart: ItemCallback = (_layout, _oldItem, _newItem, _placeholder, e) => {
    // A press on the tile's own controls (its menu) is theirs, not a pick.
    const onControl = (e.target as HTMLElement).closest('button, a, input') !== null;
    pressRef.current = onControl ? null : pointOf(e);
  };

  const handleDragStop: ItemCallback = (nextLayout, oldItem, newItem, _placeholder, e) => {
    onDragStop(nextLayout, oldItem, newItem);
    const press = pressRef.current;
    pressRef.current = null;
    if (!press || oldItem.x !== newItem.x || oldItem.y !== newItem.y) return;
    const end = pointOf(e);
    if (Math.hypot(end.x - press.x, end.y - press.y) > MONTAGE_GRID.swapTapSlopPx) return;
    pickForSwap(newItem.i);
  };

  // layout is one flat array covering every tile (single WrappedGridLayout in
  // the ungrouped case); grouped rendering slices it per profile so each
  // server gets its own independent grid region. x stays within
  // internalColsForCols(gridCols) regardless of subset size, so a section's
  // own vertical compaction is all that changes per instance.
  const layoutByTileId = new Map(layout.map((item) => [item.i, item]));
  const globalIndexByTileId = new Map(cappedMonitors.map((item, i) => [tileIdFor(item), i]));

  const sharedGridLayoutProps = {
    cols: internalColsForCols(gridCols),
    rowHeight: GRID_LAYOUT.montageRowHeight,
    margin: [0, 0] as [number, number],
    containerPadding: [0, 0] as [number, number],
    compactType: 'vertical' as const,
    preventCollision: false,
    isResizable: isEditMode,
    isDraggable: isEditMode,
    resizeHandles: ['se', 'sw', 'ne', 'nw'] as Array<'s' | 'w' | 'e' | 'n' | 'sw' | 'nw' | 'se' | 'ne'>,
    draggableCancel: '.pin-locked,.no-drag',
    onLayoutChange,
    onDragStart: handleDragStart,
    onDragStop: handleDragStop,
    onResizeStop,
  };

  const renderTile = (item: MontageTileItem): ReactNode => {
    const { Monitor, Monitor_Status, profileId, profileChip } = item;
    const tileId = tileIdFor(item);
    const idx = globalIndexByTileId.get(tileId) ?? -1;
    const ownerProfile = resolveOwnerProfile(profileId);
    const isSelected = isEditMode && selectedTileId === tileId;
    return (
      <div
        key={tileId}
        className={cn(
          "relative focus:outline-none focus-visible:ring-2 focus-visible:ring-primary",
          isMonitorPinned(tileId) && "pin-locked",
          isTvMode && idx === focusedMonitorIndex && "ring-2 ring-primary"
        )}
        role="button"
        aria-label={Monitor.Name}
        aria-pressed={isEditMode ? isSelected : undefined}
        data-testid={`montage-monitor-${tileId}`}
        tabIndex={0}
        onClick={(e) => {
          if (!isEditMode) {
            navigate(
              profileId ? `/all/monitors/${profileId}/${Monitor.Id}` : `/monitors/${Monitor.Id}`,
              { state: { from: '/montage' } }
            );
          } else if (e.detail === 0) {
            pickForSwap(tileId);
          }
        }}
        onKeyDown={handleKeyClick}
      >
        {/* The element viewport gating observes. It has to be INSIDE the grid
            item rather than being the item itself: react-grid-layout clones
            every child with a ref of its own, which replaces any ref put on
            that element, so a ref one level up is never called. This div
            fills the item, so its box is the tile's real position, and the
            item is the thing react-grid-layout moves - a drag or resize
            changes this box with it. */}
        <div ref={registerTile(tileId)} className="w-full h-full">
          <MontageTileErrorBoundary monitorId={Monitor.Id} monitorName={Monitor.Name}>
            <MontageMonitor
              monitor={Monitor}
              status={Monitor_Status}
              currentProfile={ownerProfile}
              accessToken={accessToken}
              navigate={navigate}
              profileId={profileId}
              profileChip={profileChip}
              isFullscreen={isFullscreen}
              isEditing={isEditMode}
              isPinned={isMonitorPinned(tileId)}
              onPinToggle={() => onPinToggle(tileId)}
              objectFit={objectFit}
              showOverlay={showMonitorLabels}
              newEventCount={resolveNewEventCount(item)}
              newestEventAt={resolveNewestEventAt(item)}
              reduceStream={reduceStream}
              // Out of view stops the tile for the same reason a hidden page
              // does, so the two share one prop rather than the player
              // learning a second way to be off.
              paused={paused || isTileGated(tileId)}
              forceViewMode={forceViewMode}
              // A preview popping up under a tile being dragged gets in the way.
              hoverPreview={hoverPreview && !isEditMode}
            />
          </MontageTileErrorBoundary>
        </div>
        {isSelected && (
          <div
            className="absolute inset-0 z-20 pointer-events-none border-4 border-primary"
            data-testid="montage-swap-selected"
          />
        )}
      </div>
    );
  };

  return (
    <>
      <div
        className={cn(
          'w-full',
          isFullscreen && 'pl-[var(--sai-left,env(safe-area-inset-left))] pr-[var(--sai-right,env(safe-area-inset-right))]'
        )}
        data-testid="montage-grid"
      >
        {groupedSections && scopeId ? (
          <ProfileSectionList
            sections={groupedSections}
            surface="montage-group"
            scopeId={scopeId}
            className="space-y-6"
            renderItems={(items) => {
              // Collapsing unmounts the section's tiles, which stops those
              // streams - the point of folding a server away (refs #503).
              const sectionLayout = items
                .map((item) => layoutByTileId.get(tileIdFor(item)))
                .filter((item): item is Layout => !!item);
              return (
                <WrappedGridLayout layout={sectionLayout} {...sharedGridLayoutProps}>
                  {items.map(renderTile)}
                </WrappedGridLayout>
              );
            }}
          />
        ) : (
          <WrappedGridLayout layout={layout} {...sharedGridLayoutProps}>
            {cappedMonitors.map(renderTile)}
          </WrappedGridLayout>
        )}
      </div>
      {overflowCount > 0 && (
        <p className="text-sm text-muted-foreground mt-3 px-1" data-testid="montage-stream-cap-overflow">
          {t('montage.stream_cap_overflow', { count: overflowCount })}
        </p>
      )}
    </>
  );
}
