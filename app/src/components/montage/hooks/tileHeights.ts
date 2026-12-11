/**
 * Montage tile heights in grid rows: a tile is its camera's video height at
 * the tile's pixel width, plus the in-flow tile header.
 */

import { GRID_LAYOUT } from '../../../lib/zmninja-ng-constants';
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

  const aspectRatio = parseAspectRatioValue(monitor);
  const columnWidth = (gridWidth - margin * (internalCols - 1)) / internalCols;
  const itemWidth = columnWidth * widthUnits + margin * (widthUnits - 1);
  const videoPx = itemWidth * aspectRatio;
  const heightPx = videoPx + headerPx;
  const unit = (heightPx + margin) / (GRID_LAYOUT.montageRowHeight + margin);

  return Math.max(2, Math.ceil(unit));
};
