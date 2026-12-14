/**
 * The page's view of an applied template (refs #631). Only the monitors in
 * its cells, plus any added as extra tiles while unlocked, are shown; the
 * rest are hidden. `locked` adds which tile each cell shows and the empty
 * cells; null when no template is applied or it is unlocked. `shown` is null
 * when no template is applied.
 */

import { useMemo } from 'react';
import type { MontageGroupLayout } from '../../../stores/settings';
import type { MontageTileItem } from '../MontageGridSections';
import { cellTileIds, isEmptySlotId, readTemplate } from '../template-lock';
import { tileIdFor } from './useMontageGrid';

export function useTemplateLock(bucket: MontageGroupLayout, monitors: MontageTileItem[]) {
  const { templateKey, templateSlots, templateExtras, templateLocked } = bucket;
  const template = useMemo(
    () => readTemplate({ templateKey, templateSlots, templateExtras, templateLocked }),
    [templateKey, templateSlots, templateExtras, templateLocked]
  );

  const shown = useMemo(() => {
    if (!template || template.locked) return null;
    const ids = new Set([...template.slots, ...template.extras]);
    return {
      tiles: monitors.filter((item) => ids.has(tileIdFor(item))),
      hidden: monitors.filter((item) => !ids.has(tileIdFor(item))),
    };
  }, [template, monitors]);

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

  return { template, locked, shown: locked ?? shown };
}
