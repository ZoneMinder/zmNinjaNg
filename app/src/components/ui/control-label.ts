/**
 * The id of the label a settings row draws beside its control. A row
 * (`SettingsRow` in settings and in the monitor dialog) provides it; the
 * shared Switch, SelectTrigger and Input use it as `aria-labelledby` when the
 * call site gives no name of its own, so a screen reader names the control
 * by the row's text.
 */
import { createContext, useContext } from 'react';

export const ControlLabelContext = createContext<string | undefined>(undefined);

/** `aria-labelledby` for a control, unless the caller named it already. */
export function useControlLabelledBy(props: { 'aria-label'?: string; 'aria-labelledby'?: string }): string | undefined {
  const rowLabelId = useContext(ControlLabelContext);
  if (props['aria-label'] || props['aria-labelledby']) return props['aria-labelledby'];
  return rowLabelId;
}
