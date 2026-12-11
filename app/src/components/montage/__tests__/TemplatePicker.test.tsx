import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TemplatePicker } from '../TemplatePicker';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, params?: { number?: string }) => (params?.number ? `${key} ${params.number}` : key),
  }),
}));

// refs #631: each template is a menu radio item with a spoken name, the
// active one is checked, and picking closes the menu.
describe('TemplatePicker', () => {
  it('names each template, marks the active one, and closes on pick', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<TemplatePicker activeTemplate="t2" onSelect={onSelect} />);

    await user.click(screen.getByTestId('montage-template-toggle'));
    expect(screen.getByRole('menuitemradio', { name: 'montage.template_number 2' }))
      .toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('menuitemradio', { name: 'montage.template_number 3' }))
      .toHaveAttribute('aria-checked', 'false');

    await user.click(screen.getByRole('menuitemradio', { name: 'montage.template_number 3' }));
    expect(onSelect).toHaveBeenLastCalledWith('t3');
    expect(screen.queryByTestId('montage-template-menu')).not.toBeInTheDocument();
  });

  it('turns templates off from the No template item', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<TemplatePicker activeTemplate="t2" onSelect={onSelect} />);

    await user.click(screen.getByTestId('montage-template-toggle'));
    await user.click(screen.getByRole('menuitemradio', { name: 'montage.template_none' }));
    expect(onSelect).toHaveBeenLastCalledWith(null);
  });
});
