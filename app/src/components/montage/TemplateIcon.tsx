/**
 * TemplateIcon
 *
 * A small preview of a template layout: one outlined rectangle per cell,
 * drawn in proportion to the template's grid. The user sees the shape at a
 * glance in the Layout menu, which also uses it for the column presets.
 *
 * The icon is generated from the template's `cells`, so it always matches
 * the real layout: no separate artwork to keep in sync. Lines take the text
 * colour, like a lucide icon, so the icon reads on a pressed button too.
 */

import type { TemplateConfig } from './templates';

interface TemplateIconProps {
  config: TemplateConfig;
  className?: string;
}

export function TemplateIcon({ config, className }: TemplateIconProps) {
  return (
    <svg
      viewBox={`0 0 ${config.cols} ${config.rows}`}
      // The icon fills its box; non-scaling strokes keep every line 1px.
      preserveAspectRatio="none"
      overflow="visible"
      fill="none"
      stroke="currentColor"
      className={className}
      aria-hidden="true"
    >
      {config.cells.map((cell) => (
        <rect
          key={cell.i}
          x={cell.x}
          y={cell.y}
          width={cell.w}
          height={cell.h}
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}
