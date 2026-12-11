/**
 * Drag handle for a tile in a template slot, shown in edit mode in the
 * tile header (MontageMonitor's titleIcon). Dropping it on another slot
 * swaps the two cameras (TemplateGrid's onDrop). The drag image is the
 * tile's current frame, so the user sees which camera is moving.
 */

import { GripVertical } from 'lucide-react';
import { MONTAGE_GRID } from '../../lib/zmninja-ng-constants';
import { TEMPLATE_SLOT_DRAG_TYPE } from './templateSlots';

/** The tile's current frame on an off-screen canvas, or null when there is
 *  no decoded frame yet. Chrome and Electron need a drag image attached to
 *  the DOM, so the canvas is appended to body; the caller removes it. */
function captureFrame(media: Element | null | undefined): HTMLCanvasElement | null {
  let width = 0;
  let height = 0;
  if (media instanceof HTMLImageElement && media.complete) {
    width = media.naturalWidth;
    height = media.naturalHeight;
  } else if (media instanceof HTMLVideoElement) {
    width = media.videoWidth;
    height = media.videoHeight;
  }
  if (!width || !height) return null;

  const canvas = document.createElement('canvas');
  canvas.width = MONTAGE_GRID.templateDragImageWidthPx;
  canvas.height = Math.round((height / width) * canvas.width);
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  try {
    ctx.drawImage(media as HTMLImageElement | HTMLVideoElement, 0, 0, canvas.width, canvas.height);
  } catch {
    return null;
  }
  Object.assign(canvas.style, { position: 'absolute', left: '-9999px', top: '-9999px', pointerEvents: 'none' });
  document.body.appendChild(canvas);
  return canvas;
}

export function TemplateDragHandle({ slotId }: { slotId: string }) {
  return (
    <div
      draggable
      className="cursor-grab active:cursor-grabbing shrink-0 touch-none"
      data-testid="montage-drag-handle"
      onDragStart={(e) => {
        e.dataTransfer.setData(TEMPLATE_SLOT_DRAG_TYPE, slotId);
        e.dataTransfer.effectAllowed = 'move';
        // The tile's media element sits under the same tile wrapper as the
        // header this handle is in.
        const tile = e.currentTarget.closest('[data-testid^="montage-monitor-"]');
        const canvas = captureFrame(tile?.querySelector('img, video'));
        if (!canvas) return;
        e.dataTransfer.setDragImage(canvas, canvas.width / 2, canvas.height / 2);
        window.addEventListener('dragend', () => canvas.remove(), { once: true });
      }}
    >
      <GripVertical className="h-3 w-3 text-muted-foreground" />
    </div>
  );
}
