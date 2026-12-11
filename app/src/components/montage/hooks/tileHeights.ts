/**
 * Montage tile heights in grid rows: a tile is its camera's video height at
 * the tile's pixel width, plus the in-flow tile header.
 */

import { GRID_LAYOUT, MONTAGE_GRID } from '../../../lib/zmninja-ng-constants';
import { getMonitorAspectRatio } from '../../../lib/monitor/monitor-rotation';
import type { Layout } from 'react-grid-layout';
import type { Monitor } from '../../../api/types';
import type { MontageLayoutSize } from '../../../stores/settings';

const parseAspectRatioValue = (monitor: Monitor): number => {
  const ratio = getMonitorAspectRatio(monitor.Width, monitor.Height, monitor.Orientation);

  if (!ratio) return 9 / 16;

  const match = ratio.match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
  if (!match) return 9 / 16;

  const width = Number(match[1]);
  const height = Number(match[2]);

  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return 9 / 16;
  }

  return height / width;
};

export const calculateHeightUnits = (
  monitorMap: Map<string, Monitor>,
  monitorId: string,
  widthUnits: number,
  gridWidth: number,
  margin: number,
  internalCols: number,
  headerPx: number
): number => {
  const monitor = monitorMap.get(monitorId);
  if (!monitor) return 200;

  return heightUnitsForAspect(
    parseAspectRatioValue(monitor), widthUnits, gridWidth, margin, internalCols, headerPx
  );
};

const heightUnitsForAspect = (
  aspectRatio: number,
  widthUnits: number,
  gridWidth: number,
  margin: number,
  internalCols: number,
  headerPx: number
): number => {
  const columnWidth = (gridWidth - margin * (internalCols - 1)) / internalCols;
  const itemWidth = columnWidth * widthUnits + margin * (widthUnits - 1);
  const videoPx = itemWidth * aspectRatio;
  const heightPx = videoPx + headerPx;
  const unit = (heightPx + margin) / (GRID_LAYOUT.montageRowHeight + margin);

  return Math.max(2, Math.ceil(unit));
};

/**
 * Height in grid rows of one fixed-template row (refs #631): a one-column
 * tile of the aspect most common among the montage's cameras (ties go to the
 * first in montage order; 9/16 with no cameras). Every template cell is a
 * whole number of these, so a three-row cell is exactly three one-row tiles
 * tall and its video letterboxes or crops by the Fit setting.
 */
export const templateRowUnits = (
  monitorMap: Map<string, Monitor>,
  gridWidth: number,
  internalCols: number,
  headerPx: number
): number => {
  const counts = new Map<number, number>();
  for (const monitor of monitorMap.values()) {
    const aspect = parseAspectRatioValue(monitor);
    counts.set(aspect, (counts.get(aspect) ?? 0) + 1);
  }
  // Map keys keep insertion order, so on a tie the first camera's aspect wins.
  let common = 9 / 16;
  let best = 0;
  for (const [aspect, count] of counts) {
    if (count > best) [common, best] = [aspect, count];
  }
  return heightUnitsForAspect(common, MONTAGE_GRID.colSubdivision, gridWidth, 0, internalCols, headerPx);
};

/** A stored layout size is settings data: anything else means "unknown". */
export const isLayoutSize = (value: unknown): value is MontageLayoutSize => {
  const size = value as MontageLayoutSize | undefined;
  return Number.isFinite(size?.width) && size!.width > 0
    && Number.isFinite(size?.headerPx) && size!.headerPx >= 0;
};

/**
 * Re-fit a layout sized for `from` to `to` (a window resize or a header
 * change) by scaling what is there rather than rebuilding it (refs #631). A
 * tile at its camera's height for `from` gets its camera's height for `to`;
 * any other tile, such as a fixed template's cell, scales by the template row
 * unit, as does every tile's top, so a template keeps its shape and tiles
 * keep their order.
 */
export const rescaleLayout = (
  layout: Layout[],
  monitorMap: Map<string, Monitor>,
  internalCols: number,
  from: MontageLayoutSize,
  to: MontageLayoutSize
): Layout[] => {
  const scale = templateRowUnits(monitorMap, to.width, internalCols, to.headerPx)
    / templateRowUnits(monitorMap, from.width, internalCols, from.headerPx);
  return layout.map((item) => {
    const w = Math.min(item.w, internalCols);
    const camera = (size: MontageLayoutSize, width: number) =>
      calculateHeightUnits(monitorMap, item.i, width, size.width, 0, internalCols, size.headerPx);
    const h = item.h === camera(from, item.w) ? camera(to, w) : Math.round(item.h * scale);
    return { ...item, w, x: Math.min(item.x, internalCols - w), y: Math.round(item.y * scale), h };
  });
};
