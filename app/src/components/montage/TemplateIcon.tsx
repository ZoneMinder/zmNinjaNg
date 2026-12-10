/**
 * TemplateIcon
 *
 * A small preview of a template layout: one black rectangle per cell, with
 * white borders, drawn in proportion to the template's grid. The user sees
 * the shape at a glance in the template picker.
 *
 * The icon is generated from the template's `cells`, so it always matches
 * the real layout: no separate artwork to keep in sync.
 */

import type { TemplateConfig } from './templates';
import { cn } from '../../lib/utils';

interface TemplateIconProps {
  config: TemplateConfig;
  className?: string;
}

export function TemplateIcon({ config, className }: TemplateIconProps) {
  return (
    <div
//      className={cn('grid gap-px bg-background', className)}
      className={cn('grid gap-px bg-foreground border border-foreground', className)}
//      className={cn('grid gap-px bg-foreground', className)}
      style={{
        gridTemplateColumns: `repeat(${config.cols}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${config.rows}, minmax(0, 1fr))`,
        aspectRatio: `${config.cols} / ${config.rows}`,
      }}
      aria-hidden="true"
    >
      {config.cells.map((cell) => (
        <div
          key={cell.i}
//          className="bg-foreground"
          className="bg-background"
          style={{
            gridColumn: `${cell.x + 1} / span ${cell.w}`,
            gridRow: `${cell.y + 1} / span ${cell.h}`,
          }}
        />
      ))}
    </div>
  );
}
