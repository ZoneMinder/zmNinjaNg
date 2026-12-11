/**
 * Template Slot Picker
 *
 * The camera list a template slot opens: one row per candidate tile, grouped
 * by server in All mode. Picking the slot's own camera again clears it.
 * "Autofill rest", above the list, fills every empty slot of the template at
 * once.
 */

import { useTranslation } from 'react-i18next';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';
import { Button } from '../ui/button';
import { groupByOwningProfile } from '../../lib/profile/profile-sections';
import { MonitorThumbnail } from '../monitors/MonitorThumbnail';
import { cn } from '../../lib/utils';
import { tileIdFor } from './hooks/useMontageGrid';
import type { MontageTileItem } from './MontageGridSections';
import type { ProfileId } from '../../api/types';

interface TemplateSlotPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slotId: string | null;
  /** The cameras to offer: the page's visible tiles, so hidden, filtered,
   *  offline-skipped and out-of-scope cameras are already gone. */
  candidates: MontageTileItem[];
  /** Owner for single-mode tiles, which carry no profileId. */
  fallbackProfileId: ProfileId | null;
  /** Tile id in the slot being edited, if any. Picking it again clears it. */
  current: string | null;
  /** Tile ids in the template's other slots: disabled, one camera per slot. */
  taken: Set<string>;
  onPick: (tileId: string | null) => void;
  /** Fill the template's empty slots; off when there is nothing to fill. */
  onFillEmpty: () => void;
  canFillEmpty: boolean;
}

export function TemplateSlotPicker({
  open,
  onOpenChange,
  slotId,
  candidates,
  fallbackProfileId,
  current,
  taken,
  onPick,
  onFillEmpty,
  canFillEmpty,
}: TemplateSlotPickerProps) {
  const { t } = useTranslation();
  // One section per server in All mode, where every tile has a profileId and
  // a profileChip; single mode is one unnamed section.
  const sections = groupByOwningProfile(candidates);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* The picker renders inside the montage's pinch-zoom container, and
          React passes portal events up the component tree, not the DOM. On a
          touchscreen device use-gesture's pinch handler listens for pointer
          events and calls setPointerCapture on every pointerdown it gets, so
          a press on a row here was captured by the grid's gesture code.
          Stopping pointerdown at the content keeps it out. */}
      <DialogContent
        className="max-w-md"
        aria-describedby={undefined}
        onPointerDown={(e) => e.stopPropagation()}
        data-testid="template-slot-picker"
      >
        <DialogHeader>
          <DialogTitle>{t('montage.template_pick_camera_title')}</DialogTitle>
        </DialogHeader>
        {/* Above the list, so it is reachable without scrolling past every camera. */}
        <Button
          variant="outline"
          onClick={onFillEmpty}
          disabled={!canFillEmpty}
          data-testid="template-slot-picker-fill-empty"
        >
          {t('montage.template_fill_empty')}
        </Button>
        <div className="space-y-2">
          {sections.length === 0 && (
            <p className="text-sm text-muted-foreground p-4 text-center">
              {t('montage.template_no_monitors')}
            </p>
          )}
          {sections.map(([profileId, { profileName, items }]) => (
            <div key={profileId} className="space-y-1 mb-2">
              {profileName && (
                <p className="text-xs font-semibold text-muted-foreground px-2 pt-1" title={profileName}>
                  {profileName}
                </p>
              )}
              {items.map((item) => {
                const key = tileIdFor(item);
                const owner = profileId ?? fallbackProfileId;
                const checked = key === current;
                const disabled = taken.has(key);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onPick(checked ? null : key)}
                    disabled={disabled}
                    aria-pressed={checked}
                    className={cn(
                      'flex items-center gap-3 rounded-md px-2 py-2 w-full text-left min-w-0',
                      disabled ? 'opacity-40 cursor-not-allowed' : 'hover:bg-muted/50 cursor-pointer',
                      checked && 'bg-primary/10 border border-primary/40',
                    )}
                    style={{ minHeight: '56px' }}
                    data-testid={`template-slot-${slotId}-monitor-button-${key}`}
                  >
                    <div className={cn(
                      'h-4 w-4 shrink-0 rounded-full border-2 flex items-center justify-center',
                      checked ? 'border-primary' : 'border-muted-foreground/40',
                    )}>
                      {checked && <div className="h-2 w-2 rounded-full bg-primary" />}
                    </div>
                    {owner && (
                      <div className="pointer-events-none">
                        <MonitorThumbnail
                          monitorId={item.Monitor.Id}
                          profileId={owner}
                          className="h-10 w-16 shrink-0 rounded"
                        />
                      </div>
                    )}
                    <span className="text-sm font-medium truncate min-w-0 flex-1" title={item.Monitor.Name}>
                      {item.Monitor.Name}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
