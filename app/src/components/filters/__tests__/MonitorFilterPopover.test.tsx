/**
 * The monitor picker treats the empty selection as "all monitors, no filter"
 * rather than listing every id.
 */
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MonitorFilterPopoverContent } from '../MonitorFilterPopover';
import type { MonitorData } from '../../../api/types';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

const monitors = [
  { Monitor: { Id: '1', Name: 'Door' } },
  { Monitor: { Id: '2', Name: 'Yard' } },
  { Monitor: { Id: '3', Name: 'Gate' } },
] as unknown as MonitorData[];

const box = (label: string) => screen.getByRole('checkbox', { name: new RegExp(label) });

describe('MonitorFilterPopoverContent', () => {
  it('shows every monitor ticked when nothing is selected', () => {
    render(<MonitorFilterPopoverContent monitors={monitors} selectedMonitorIds={[]} onSelectionChange={vi.fn()} />);
    expect(box('common.all')).toHaveAttribute('data-state', 'checked');
    expect(box('Yard')).toHaveAttribute('data-state', 'checked');
  });

  it('ticking All clears the selection instead of listing every id', async () => {
    const onChange = vi.fn();
    render(<MonitorFilterPopoverContent monitors={monitors} selectedMonitorIds={['2']} onSelectionChange={onChange} />);
    await userEvent.click(box('common.all'));
    expect(onChange).toHaveBeenCalledWith([]);
  });

  it('unticking one monitor while all are shown keeps the others', async () => {
    const onChange = vi.fn();
    render(<MonitorFilterPopoverContent monitors={monitors} selectedMonitorIds={[]} onSelectionChange={onChange} />);
    await userEvent.click(box('Yard'));
    expect(onChange).toHaveBeenCalledWith(['1', '3']);
  });

  it('with emptyMeansAll off (a slice of a grouped selection), All lists this group', async () => {
    const onChange = vi.fn();
    render(
      <MonitorFilterPopoverContent monitors={monitors} selectedMonitorIds={[]} onSelectionChange={onChange} emptyMeansAll={false} />
    );
    expect(box('Yard')).toHaveAttribute('data-state', 'unchecked');
    await userEvent.click(box('common.all'));
    expect(onChange).toHaveBeenCalledWith(['1', '2', '3']);
  });
});
