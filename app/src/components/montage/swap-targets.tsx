/**
 * Swap menu targets with a thumbnail each (refs #631), for the menus that can
 * reach a hidden monitor: a locked template's cells and Add monitor.
 */

import type { Profile, ProfileId } from '../../api/types';
import { MonitorThumbnail } from '../monitors/MonitorThumbnail';
import { tileIdFor, type MontageTileMonitorData } from './hooks/useMontageGrid';
import type { SwapTarget } from './TileSwapMenu';

/** Menu targets with a thumbnail each, for every monitor but `exceptTileId`. */
export const thumbnailTargets = (
  items: Array<MontageTileMonitorData & { profileChip?: string }>,
  resolveOwnerProfile: (profileId: ProfileId | undefined) => Profile | null,
  exceptTileId?: string
): SwapTarget[] =>
  items.flatMap((item) => {
    const tileId = tileIdFor(item);
    if (tileId === exceptTileId) return [];
    const owner = resolveOwnerProfile(item.profileId);
    return [{
      tileId,
      name: item.Monitor.Name,
      profileChip: item.profileChip,
      thumbnail: owner && (
        <MonitorThumbnail monitorId={item.Monitor.Id} profileId={owner.id} className="h-9 w-16 shrink-0 rounded" />
      ),
    }];
  });
