/**
 * The Timeline filters header shows the same active marker as the Events
 * filter button: the icon on a filled background with a red dot.
 */
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TimelineFiltersPanel } from '../TimelineFiltersPanel';
import type { UseTimelineFiltersReturn } from '../../../hooks/useTimelineFilters';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

function filters(activeFilterCount: number, extra: Partial<UseTimelineFiltersReturn> = {}): UseTimelineFiltersReturn {
  return {
    selectedMonitorIds: [], startDateInput: '', endDateInput: '', onlyDetectedObjects: false, causeFilter: '',
    activeQuickRange: null, setSelectedMonitorIds: vi.fn(), setStartDateInput: vi.fn(), setEndDateInput: vi.fn(),
    setOnlyDetectedObjects: vi.fn(), setCauseFilter: vi.fn(), setActiveQuickRange: vi.fn(),
    refreshQuickRange: vi.fn(() => false), clearFilters: vi.fn(), clearDateRange: vi.fn(), activeFilterCount,
    ...extra,
  };
}

const props = { startDate: '2026-12-04T06:00', endDate: '2026-12-05T06:00', monitors: [], onClear: vi.fn() };

describe('TimelineFiltersPanel active marker', () => {
  it('marks the header active while any filter is set', () => {
    render(<TimelineFiltersPanel {...props} filters={filters(2)} />);
    expect(screen.getByTestId('timeline-filters-icon')).toHaveAttribute('data-active', 'true');
  });

  it('shows the plain icon with no filter set', () => {
    render(<TimelineFiltersPanel {...props} filters={filters(0)} />);
    expect(screen.getByTestId('timeline-filters-icon')).toHaveAttribute('data-active', 'false');
  });
});

describe('TimelineFiltersPanel Clear button', () => {
  it('is labelled and offered even with no filter set, and runs the page clear', async () => {
    const onClear = vi.fn();
    render(<TimelineFiltersPanel {...props} filters={filters(0)} onClear={onClear} />);
    const clear = screen.getByRole('button', { name: 'common.clear' });
    expect(clear).toHaveTextContent('common.clear');
    await userEvent.click(clear);
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it('sits on the Filters header row, so it stays available with the panel collapsed', async () => {
    render(<TimelineFiltersPanel {...props} filters={filters(1)} />);
    await userEvent.click(screen.getByTestId('timeline-filters-toggle'));
    expect(screen.getByTestId('timeline-filters-toggle')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('button', { name: 'common.clear' })).toBeEnabled();
  });
});

describe('TimelineFiltersPanel quick range clear', () => {
  it('shows an X only while a date range is set, and it clears just the range', async () => {
    const clearDateRange = vi.fn();
    const onClear = vi.fn();
    const { rerender } = render(<TimelineFiltersPanel {...props} filters={filters(0, { clearDateRange })} onClear={onClear} />);
    expect(screen.queryByTestId('timeline-clear-quick-range')).toBeNull();

    rerender(<TimelineFiltersPanel {...props} filters={filters(2, { clearDateRange, activeQuickRange: 24 })} onClear={onClear} />);
    await userEvent.click(screen.getByTestId('timeline-clear-quick-range'));
    expect(clearDateRange).toHaveBeenCalledTimes(1);
    expect(onClear).not.toHaveBeenCalled();
  });
});
