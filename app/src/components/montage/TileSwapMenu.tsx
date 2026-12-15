/**
 * Edit mode's swap button on a montage tile (refs #631): a menu of the other
 * monitors on the grid, and picking one makes the two tiles trade places.
 * A locked template's cells use it too, with a thumbnail per monitor so the
 * pick is easy to recognise, and an empty cell uses it to pick a monitor.
 */

import type { ReactNode } from 'react';
import { Replace } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useTranslation } from 'react-i18next';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';

export interface SwapTarget {
  tileId: string;
  name: string;
  /** The owning server's name, All mode only. */
  profileChip?: string;
  /** A still of the monitor, shown before its name. */
  thumbnail?: ReactNode;
}

interface TileSwapMenuProps {
  tileId: string;
  targets: SwapTarget[];
  onSwap: (otherTileId: string) => void;
  /** The button's name; the swap wording by default. */
  label?: string;
  /** The button's icon; the swap icon by default. */
  icon?: ReactNode;
  /** Stay open after a pick, so several can be picked in a row. */
  keepOpen?: boolean;
  className?: string;
}

export function TileSwapMenu({ tileId, targets, onSwap, label, icon, keepOpen, className }: TileSwapMenuProps) {
  const { t } = useTranslation();
  if (targets.length === 0) return null;
  const name = label ?? t('montage.swap_with');
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        {/* no-drag: react-grid-layout's draggableCancel, so a press opens the
            menu instead of starting a drag. */}
        <button
          type="button"
          className={cn(
            'no-drag absolute bottom-1 left-9 z-30 rounded-full p-1.5 touch-manipulation bg-black/50 text-white/70 hover:bg-black/70 hover:text-white',
            className
          )}
          onClick={(e) => e.stopPropagation()}
          title={name}
          aria-label={name}
          data-testid={`montage-swap-${tileId}`}
        >
          {icon ?? <Replace className="h-4 w-4" />}
        </button>
      </DropdownMenuTrigger>
      {/* The menu renders in a portal, but React still bubbles its clicks to
          the tile, so they stop here. */}
      {/* A long list of monitors scrolls inside the space the screen has. */}
      <DropdownMenuContent
        align="start"
        collisionPadding={8}
        className="max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {targets.map((target) => (
          <DropdownMenuItem
            key={target.tileId}
            onSelect={(e) => {
              if (keepOpen) e.preventDefault();
              onSwap(target.tileId);
            }}
            className="gap-3"
            data-testid={`montage-swap-option-${target.tileId}`}
          >
            {target.thumbnail}
            <span className="min-w-0 truncate" title={target.name}>{target.name}</span>
            {target.profileChip && (
              <span className="ml-auto pl-2 text-xs text-muted-foreground">{target.profileChip}</span>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
