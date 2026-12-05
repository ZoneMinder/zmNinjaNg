/**
 * A monitor selection saved before "All" meant the empty selection can list
 * every monitor; once the full list is known it turns back into All (refs #622).
 */
import { describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useCollapseFullMonitorSelection } from '../useCollapseFullMonitorSelection';
import { NO_MONITORS_SELECTED } from '../../lib/zmninja-ng-constants';

const all = ['1', '2', '3'];

describe('useCollapseFullMonitorSelection', () => {
  it('clears a saved list that names every monitor', () => {
    const set = vi.fn();
    renderHook(() => useCollapseFullMonitorSelection(['3', '1', '2'], all, set));
    expect(set).toHaveBeenCalledWith([]);
  });

  it('leaves a partial pick, none and all alone', () => {
    const set = vi.fn();
    renderHook(() => useCollapseFullMonitorSelection(['1', '2'], all, set));
    renderHook(() => useCollapseFullMonitorSelection([NO_MONITORS_SELECTED], all, set));
    renderHook(() => useCollapseFullMonitorSelection([], all, set));
    expect(set).not.toHaveBeenCalled();
  });

  it('waits until the full monitor list is known', () => {
    const set = vi.fn();
    renderHook(() => useCollapseFullMonitorSelection(['1', '2', '3'], undefined, set));
    renderHook(() => useCollapseFullMonitorSelection(['1'], [], set));
    expect(set).not.toHaveBeenCalled();
  });
});
