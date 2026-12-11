/**
 * Renders a montage template's cells as CSS Grid slots over `1fr` tracks, so
 * every slot scales with the container. The parent sizes the grid; it fills
 * that box (absolute inset-0).
 */

import { useTranslation } from 'react-i18next';
import { MoreVertical } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Button } from '../ui/button';
import type { TemplateConfig } from './templates';
import { TEMPLATE_SLOT_DRAG_TYPE } from './templateSlots';

interface TemplateGridProps {
  config: TemplateConfig;
  isFullscreen?: boolean;
  templateSlots?: Record<string, string>;
  onPickSlot?: (slotId: string) => void;
  renderSlot?: (slotId: string, cacheKey: string) => React.ReactNode | null;
  /** Swap the cameras in two slots. Called when a tile is dropped on
   *  another slot. */
  onSwapSlots?: (fromSlotId: string, toSlotId: string) => void;
  className?: string;
}

export function TemplateGrid({
  config,
  isFullscreen = false,
  templateSlots = {},
  onPickSlot,
  renderSlot,
  className,
  onSwapSlots,
}: TemplateGridProps) {
  const { t } = useTranslation();

  return (
    <div
      className={cn('grid absolute inset-0', className)}
      style={{
        gridTemplateColumns: `repeat(${config.cols}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${config.rows}, minmax(0, 1fr))`,
      }}
      data-testid="montage-template-grid"
    >
      {config.cells.map((item) => {
        const slotId = item.i;
        const monitorId = templateSlots[slotId];
        const rendered = renderSlot?.(slotId, monitorId ?? '');

        return (
          <div
            key={slotId}
            className={cn(
              'relative flex border border-dashed',
              rendered ? '' : 'items-center justify-center',
              isFullscreen
                ? 'bg-white/5 border-white/30'
                : 'bg-muted/30 border-muted-foreground/30'
            )}
            style={{
              gridColumn: `${item.x + 1} / span ${item.w}`,
              gridRow: `${item.y + 1} / span ${item.h}`,
            }}
            data-testid={`montage-template-slot-${slotId}`}
            data-monitor-id={monitorId ?? ''}
            onDragOver={(e) => {
              if (!onSwapSlots) return;
              if (e.dataTransfer.types.includes(TEMPLATE_SLOT_DRAG_TYPE)) {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
              }
            }}
            onDrop={(e) => {
              if (!onSwapSlots) return;
              const fromSlotId = e.dataTransfer.getData(TEMPLATE_SLOT_DRAG_TYPE);
              if (!fromSlotId || fromSlotId === slotId) return;
              e.preventDefault();
              onSwapSlots(fromSlotId, slotId);
            }}
          >
            {rendered ? (
              <div className="w-full h-full">
                {rendered}
              </div>
            ) : (
              <div className="relative w-full h-full">
                <button
                  type="button"
                  className="w-full h-full flex items-center justify-center cursor-pointer"
                  onClick={() => onPickSlot?.(slotId)}
                  data-testid={`montage-template-slot-empty-${slotId}`}
                >
                  <span
                    className={cn(
                      'text-xs text-center leading-tight px-6',
                      isFullscreen ? 'text-white/70' : 'text-muted-foreground'
                    )}
                  >
                    {t('montage.template_pick_camera')}
                  </span>
                </button>
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn(
                    'absolute top-1 right-1 h-6 w-6',
                    isFullscreen
                      ? 'text-white hover:bg-white/20'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                  onClick={(e) => {
                    e.stopPropagation();
                    onPickSlot?.(slotId);
                  }}
                  title={t('montage.template_pick_camera_button')}
                  aria-label={t('montage.template_pick_camera_button')}
                  data-testid={`montage-template-slot-pick-${slotId}`}
                >
                  <MoreVertical className="h-3 w-3" />
                </Button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}