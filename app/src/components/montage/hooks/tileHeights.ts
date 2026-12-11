/**
 * Montage tile heights in grid rows: a tile is its camera's video height at
 * the tile's pixel width, plus the in-flow tile header.
 */

import { GRID_LAYOUT, MONTAGE_GRID } from '../../../lib/zmninja-ng-constants';
import { getMonitorAspectRatio } from '../../../lib/monitor/monitor-rotation';
import type { Monitor } from '../../../api/types';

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
