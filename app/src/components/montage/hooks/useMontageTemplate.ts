/**
 * useMontageTemplate Hook
 *
 * Resolves the montage group bucket's active template (refs #631) and the
 * tiles it shows. Each template keeps its own slot map, so filling one never
 * touches another; an id no template has any more reads as free-form.
 */

import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { Layout } from 'react-grid-layout';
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

interface SavedLayout {
  name: string;
  layout: Layout[];
  displayCols: number;
}

type LayoutChoice = { cols: number } | { saved: SavedLayout };

interface UseLayoutChoiceOptions {
  activeTemplate: string | null;
  setActiveTemplate: (templateId: string | null) => void;
  /** useMontageGrid's handlers: both rebuild and persist the free-form
   *  layout from the tiles the grid hook was handed this render. */
  applyGridLayout: (cols: number) => void;
  loadSavedLayout: (layout: Layout[], cols: number) => void;
  update: (patch: Partial<MontageGroupLayout>) => void;
}

/**
 * The Layout menu's column counts and saved layouts. Picking one while a
 * template is on also leaves the template, and the order matters: in a
 * template the grid hook only has the slotted tiles, so applying in the
 * same tick would persist a layout missing every other tile (I2). The
 * choice waits in a ref until the effect that sees the template off, where
 * the grid hook has the full list, and is applied with that render's
 * handlers.
 */
export function useLayoutChoice({
  activeTemplate,
  setActiveTemplate,
  applyGridLayout,
  loadSavedLayout,
  update,
}: UseLayoutChoiceOptions) {
  const pendingRef = useRef<LayoutChoice | null>(null);

  const apply = useCallback(
    (choice: LayoutChoice) => {
      if ('cols' in choice) {
        applyGridLayout(choice.cols);
        update({ activeLayoutName: null });
      } else {
        loadSavedLayout(choice.saved.layout, choice.saved.displayCols);
        update({ activeLayoutName: choice.saved.name });
      }
    },
    [applyGridLayout, loadSavedLayout, update]
  );

  useEffect(() => {
    const pending = pendingRef.current;
    if (activeTemplate || !pending) return;
    pendingRef.current = null;
    apply(pending);
  }, [activeTemplate, apply]);

  const choose = useCallback(
    (choice: LayoutChoice) => {
      if (!activeTemplate) {
        apply(choice);
        return;
      }
      pendingRef.current = choice;
      setActiveTemplate(null);
    },
    [activeTemplate, apply, setActiveTemplate]
  );

  const applyColumns = useCallback((cols: number) => choose({ cols }), [choose]);
  const loadLayout = useCallback((saved: SavedLayout) => choose({ saved }), [choose]);
  return { applyColumns, loadLayout };
}
