/**
 * Edit mode's swap button on a montage tile (refs #631): a menu of the other
 * monitors on the grid, and picking one makes the two tiles trade places.
 */

import { Replace } from 'lucide-react';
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
}

interface TileSwapMenuProps {
  tileId: string;
  targets: SwapTarget[];
  onSwap: (otherTileId: string) => void;
}

export function TileSwapMenu({ tileId, targets, onSwap }: TileSwapMenuProps) {
  const { t } = useTranslation();
  if (targets.length === 0) return null;
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        {/* no-drag: react-grid-layout's draggableCancel, so a press opens the
            menu instead of starting a drag. */}
        <button
          type="button"
          className="no-drag absolute bottom-1 left-9 z-30 rounded-full p-1.5 touch-manipulation bg-black/50 text-white/70 hover:bg-black/70 hover:text-white"
          onClick={(e) => e.stopPropagation()}
          title={t('montage.swap_with')}
          aria-label={t('montage.swap_with')}
          data-testid={`montage-swap-${tileId}`}
        >
          <Replace className="h-4 w-4" />
        </button>
      </DropdownMenuTrigger>
      {/* The menu renders in a portal, but React still bubbles its clicks to
          the tile, so they stop here. */}
      <DropdownMenuContent align="start" onClick={(e) => e.stopPropagation()}>
        {targets.map((target) => (
          <DropdownMenuItem
            key={target.tileId}
            onSelect={() => onSwap(target.tileId)}
            data-testid={`montage-swap-option-${target.tileId}`}
          >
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
