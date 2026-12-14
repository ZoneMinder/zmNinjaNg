/**
 * The page's view of a locked template (refs #631): which tile each cell
 * shows, which monitors are hidden because no cell holds them, and the
 * empty cells. Null `locked` when no template is applied or it is unlocked.
 */

import { useMemo } from 'react';
import type { MontageGroupLayout } from '../../../stores/settings';
import type { MontageTileItem } from '../MontageGridSections';
import { cellTileIds, isEmptySlotId, readTemplate } from '../template-lock';
import { tileIdFor } from './useMontageGrid';

export function useTemplateLock(bucket: MontageGroupLayout, monitors: MontageTileItem[]) {
  const { templateKey, templateSlots, templateLocked } = bucket;
  const template = useMemo(
    () => readTemplate({ templateKey, templateSlots, templateLocked }),
    [templateKey, templateSlots, templateLocked]
  );

  const locked = useMemo(() => {
    if (!template?.locked) return null;
    const byId = new Map(monitors.map((item) => [tileIdFor(item), item]));
    const cellIds = cellTileIds(template.slots, new Set(byId.keys()));
    const inCells = new Set(cellIds);
    return {
      config: template.config,
      cellIds,
      /** The monitors in the cells, in cell order. */
      tiles: cellIds.flatMap((id) => byId.get(id) ?? []),
      hidden: monitors.filter((item) => !inCells.has(tileIdFor(item))),
      emptyIds: cellIds.filter(isEmptySlotId),
    };
  }, [template, monitors]);

  return { template, locked };
}
