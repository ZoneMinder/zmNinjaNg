/**
 * Shared row layout for the monitor settings dialog: a label on the left and a
 * value or control on the right. Lives in its own module so both the dialog and
 * the app-preference rows can use it without importing each other.
 */

import { useId } from 'react';
import { Pencil } from 'lucide-react';
import { ControlLabelContext } from '../ui/control-label';

export function SettingsRow({
  label,
  children,
  testId,
  editable,
}: {
  label: string;
  children: React.ReactNode;
  testId?: string;
  /** Marks the row as writing back to ZoneMinder on Save (shows a pencil). */
  editable?: boolean;
}) {
  // The label's id names the row's control (see ControlLabelContext).
  const labelId = useId();
  return (
    <ControlLabelContext.Provider value={labelId}>
    <div
      className="flex items-center justify-between py-2.5 border-b border-border/40 last:border-b-0"
      data-testid={testId}
    >
      <span className="text-sm text-muted-foreground flex items-center gap-1">
        <span id={labelId}>{label}</span>
        {editable && <Pencil className="h-2 w-2 shrink-0 opacity-50" />}
      </span>
      <div className="text-sm font-medium">{children}</div>
    </div>
    </ControlLabelContext.Provider>
  );
}
