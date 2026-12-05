/**
 * Turns a saved monitor selection that names every monitor back into All
 * (the empty selection) once the full monitor list is known (refs #622).
 *
 * Before All meant the empty selection, ticking it stored every id, which
 * still sends MonitorId:1/MonitorId:2/... and leaves out any monitor added
 * since. Callers pass `allIds` only when the list is complete: a single
 * profile, after the monitors query has data. Under an aggregate the
 * per-server lists arrive one at a time, so a deliberate one-server pick
 * could look like "every monitor" before the rest load; callers pass
 * undefined there.
 */

import { useEffect } from 'react';
import { normalizeMonitorSelection } from '../lib/monitor/filters';

export function useCollapseFullMonitorSelection(
  selected: string[],
  allIds: string[] | undefined,
  setSelected: (ids: string[]) => void,
): void {
  useEffect(() => {
    if (!allIds || allIds.length === 0 || selected.length === 0) return;
    if (normalizeMonitorSelection(selected, allIds).length === 0) setSelected([]);
  }, [selected, allIds, setSelected]);
}
