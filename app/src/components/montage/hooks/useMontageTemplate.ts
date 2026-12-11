/**
 * useMontageTemplate Hook
 *
 * Resolves the montage group bucket's active template (refs #631) and the
 * tiles it shows. Each template keeps its own slot map, so filling one never
 * touches another; an id no template has any more reads as free-form.
 */

import { useCallback, useMemo } from 'react';
import type { MontageGroupLayout } from '../../../stores/settings';
import { TEMPLATES, type TemplateConfig } from '../templates';
import { slotsFor, templateTiles, type TemplateSlotMap } from '../templateSlots';
import type { MontageTileMonitorData } from './useMontageGrid';

export function useMontageTemplate<T extends MontageTileMonitorData>(
  bucket: MontageGroupLayout,
  update: (patch: Partial<MontageGroupLayout>) => void,
  visibleTiles: T[],
) {
  const template: TemplateConfig | undefined = bucket.activeTemplate ? TEMPLATES[bucket.activeTemplate] : undefined;
  const activeTemplate = template ? bucket.activeTemplate : null;
  const templateSlots = activeTemplate ? slotsFor(bucket.templateSlots, activeTemplate) : null;

  const setActiveTemplate = useCallback(
    (next: string | null) => update({ activeTemplate: next }),
    [update]
  );
  const setTemplateSlots = useCallback(
    (next: TemplateSlotMap) => {
      if (activeTemplate) update({ templateSlots: { ...bucket.templateSlots, [activeTemplate]: next } });
    },
    [activeTemplate, bucket.templateSlots, update]
  );

  // A template shows the visible tiles its slots name, in slot order; the
  // page then pages, budgets and gates them like free-form tiles.
  const tileItems = useMemo(
    () => (template && templateSlots ? templateTiles(template.cells, templateSlots, visibleTiles) : visibleTiles),
    [template, templateSlots, visibleTiles]
  );

  return { template, activeTemplate, templateSlots, setActiveTemplate, setTemplateSlots, tileItems };
}
