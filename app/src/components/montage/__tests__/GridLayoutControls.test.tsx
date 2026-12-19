/**
 * Tests for GridLayoutControls (montage wrapper around GridColumnsMenu).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GridLayoutControls } from '../GridLayoutControls';
import { TEMPLATES } from '../templates';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, params?: { number?: string }) => (params?.number ? `${key} ${params.number}` : key),
  }),
}));

const toastError = vi.fn();
const toastSuccess = vi.fn();
vi.mock('sonner', () => ({
  toast: {
    error: (...args: unknown[]) => toastError(...args),
    success: (...args: unknown[]) => toastSuccess(...args),
  },
}));

const savedLayout = { name: 'My layout', layout: [], displayCols: 3 };

const baseProps = {
  isMobile: false,
  gridCols: 2,
  activeLayoutName: null,
  onApplyGridLayout: vi.fn(),
  savedLayouts: [],
  onSaveLayout: vi.fn(),
  onLoadLayout: vi.fn(),
  onDeleteLayout: vi.fn(),
  onApplyTemplate: vi.fn(),
  templateLock: 'off' as const,
  onToggleTemplateLock: vi.fn(),
};

describe('GridLayoutControls', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the layout trigger with grid-cols attribute', () => {
    render(<GridLayoutControls {...baseProps} />);
    const trigger = screen.getByTestId('montage-layout-trigger');
    expect(trigger).toHaveAttribute('data-grid-cols', '2');
  });

  it('renders all five preset testids and applies a preset on click', async () => {
    const user = userEvent.setup();
    render(<GridLayoutControls {...baseProps} />);
    await user.click(screen.getByTestId('montage-layout-trigger'));
    for (const cols of [1, 2, 3, 4, 5]) {
      expect(screen.getByTestId(`montage-grid-preset-${cols}`)).toBeInTheDocument();
    }
    await user.click(screen.getByTestId('montage-grid-preset-4'));
    expect(baseProps.onApplyGridLayout).toHaveBeenCalledWith(4);
  });

  it('rejects an out-of-range custom column count', async () => {
    const user = userEvent.setup();
    render(<GridLayoutControls {...baseProps} />);
    await user.click(screen.getByTestId('montage-layout-trigger'));
    await user.click(screen.getByText('montage.custom'));
    fireEvent.change(screen.getByLabelText('montage.columns_label'), {
      target: { value: '12' },
    });
    await user.click(screen.getByText('montage.apply'));
    expect(toastError).toHaveBeenCalledWith('montage.invalid_columns');
    expect(baseProps.onApplyGridLayout).not.toHaveBeenCalled();
  });

  it('applies a valid custom column count and closes the dialog', async () => {
    const user = userEvent.setup();
    render(<GridLayoutControls {...baseProps} />);
    await user.click(screen.getByTestId('montage-layout-trigger'));
    await user.click(screen.getByText('montage.custom'));
    fireEvent.change(screen.getByLabelText('montage.columns_label'), {
      target: { value: '7' },
    });
    await user.click(screen.getByText('montage.apply'));
    expect(baseProps.onApplyGridLayout).toHaveBeenCalledWith(7);
    expect(screen.queryByText('montage.custom_grid_title')).not.toBeInTheDocument();
  });

  it('shows the saved layouts section only when layouts exist', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<GridLayoutControls {...baseProps} />);
    await user.click(screen.getByTestId('montage-layout-trigger'));
    expect(screen.queryByText('montage.saved_layouts')).not.toBeInTheDocument();
    unmount();

    render(<GridLayoutControls {...baseProps} savedLayouts={[savedLayout]} />);
    await user.click(screen.getByTestId('montage-layout-trigger'));
    expect(screen.getByText('montage.saved_layouts')).toBeInTheDocument();
    expect(screen.getByText('My layout')).toBeInTheDocument();
  });

  it('loads a saved layout on click', async () => {
    const user = userEvent.setup();
    render(<GridLayoutControls {...baseProps} savedLayouts={[savedLayout]} />);
    await user.click(screen.getByTestId('montage-layout-trigger'));
    await user.click(screen.getByText('My layout'));
    expect(baseProps.onLoadLayout).toHaveBeenCalledWith(savedLayout);
  });

  it('requires a name when saving a layout', async () => {
    const user = userEvent.setup();
    render(<GridLayoutControls {...baseProps} />);
    await user.click(screen.getByTestId('montage-layout-trigger'));
    await user.click(screen.getByText('montage.save_layout'));
    await user.click(screen.getByText('common.save'));
    expect(toastError).toHaveBeenCalledWith('montage.save_name_required');
    expect(baseProps.onSaveLayout).not.toHaveBeenCalled();
  });

  it('saves a layout with a trimmed name', async () => {
    const user = userEvent.setup();
    render(<GridLayoutControls {...baseProps} />);
    await user.click(screen.getByTestId('montage-layout-trigger'));
    await user.click(screen.getByText('montage.save_layout'));
    fireEvent.change(screen.getByLabelText('montage.layout_name'), {
      target: { value: '  Garage view  ' },
    });
    await user.click(screen.getByText('common.save'));
    expect(baseProps.onSaveLayout).toHaveBeenCalledWith('Garage view');
  });

  // The delete button sat inside the load item; Radix moves focus between
  // items only, so the keyboard never reached it (refs #643 P8-7).
  it('[A41] reaches a saved layout\'s delete item with ArrowDown and deletes it with Enter', async () => {
    const user = userEvent.setup();
    render(<GridLayoutControls {...baseProps} savedLayouts={[savedLayout]} />);
    await user.click(screen.getByTestId('montage-layout-trigger'));
    screen.getByTestId('montage-load-layout-menu-0').focus();
    await user.keyboard('{ArrowDown}');
    const remove = screen.getByRole('menuitem', { name: 'common.delete: My layout' });
    expect(document.activeElement).toBe(remove);
    await user.keyboard('{Enter}');
    expect(baseProps.onDeleteLayout).toHaveBeenCalledWith(0);
    expect(baseProps.onLoadLayout).not.toHaveBeenCalled();
  });

  // With a template applied the button showed only "T6", so that was its
  // whole name (refs #643 P8-8).
  it('[A42] names the layout button by its title as well as its label', () => {
    render(<GridLayoutControls {...baseProps} activeLayoutName="T6" />);
    expect(screen.getByTestId('montage-layout-trigger')).toHaveAccessibleName('montage.layout: T6');
  });

  // Only the desktop copy of the templates was a named group (refs #643 P2-7).
  it('[A37] groups the phone sheet\'s templates under the Templates name', async () => {
    const user = userEvent.setup();
    render(<GridLayoutControls {...baseProps} isMobile />);
    await user.click(screen.getByTestId('montage-layout-trigger'));
    const group = await screen.findByRole('group', { name: 'montage.templates' });
    expect(within(group).getByTestId('montage-template-option-t1').getAttribute('aria-label'))
      .toBe('montage.template_number 1');
  });

  it('renders the mobile sheet with preset testids', async () => {
    const user = userEvent.setup();
    render(<GridLayoutControls {...baseProps} isMobile />);
    await user.click(screen.getByTestId('montage-layout-trigger'));
    expect(await screen.findByTestId('montage-grid-preset-1')).toBeInTheDocument();
    expect(screen.getByTestId('montage-grid-preset-5')).toBeInTheDocument();
  });

  // refs #631: Custom is one more column count, so it sits with the presets
  // under the Columns heading rather than on its own.
  it('groups Custom with the column presets in the menu', async () => {
    const user = userEvent.setup();
    render(<GridLayoutControls {...baseProps} />);
    await user.click(screen.getByTestId('montage-layout-trigger'));
    const group = screen.getByRole('group', { name: 'montage.columns_section' });
    expect(within(group).getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'montage.1col', 'montage.2col', 'montage.3col', 'montage.4col', 'montage.5col', 'montage.custom',
    ]);
  });

  // Each preset's icon draws its own column count, so 1, 4 and 5 no longer
  // share one 2x2 grid icon.
  it('draws each column preset\'s icon with that many columns', async () => {
    const user = userEvent.setup();
    render(<GridLayoutControls {...baseProps} />);
    await user.click(screen.getByTestId('montage-layout-trigger'));
    for (const cols of [1, 2, 3, 4, 5]) {
      const icon = screen.getByTestId(`montage-grid-preset-${cols}`).querySelector('svg');
      expect(icon?.getAttribute('viewBox')).toBe(`0 0 ${cols} 2`);
      // Drawn in the text colour, so the icon stays visible on the pressed
      // (filled) preset button too.
      expect(icon?.getAttribute('stroke')).toBe('currentColor');
    }
  });

  it('groups Custom with the column presets in the mobile sheet', async () => {
    const user = userEvent.setup();
    render(<GridLayoutControls {...baseProps} isMobile />);
    await user.click(screen.getByTestId('montage-layout-trigger'));
    const group = await screen.findByRole('group', { name: 'montage.columns_section' });
    expect(within(group).getAllByRole('button').map((item) => item.textContent)).toEqual([
      'montage.1col', 'montage.2col', 'montage.3col', 'montage.4col', 'montage.5col', 'montage.custom',
    ]);
  });

  // refs #631: templates sit in the same menu as the column presets.
  // Each is a one-shot action with a spoken name; nothing marks one as active.
  describe('templates', () => {
    it('applies the picked template and closes the menu', async () => {
      const user = userEvent.setup();
      render(<GridLayoutControls {...baseProps} />);

      await user.click(screen.getByTestId('montage-layout-trigger'));
      const group = screen.getByRole('group', { name: 'montage.templates' });
      await user.click(within(group).getByRole('menuitem', { name: 'montage.template_number 3' }));

      expect(baseProps.onApplyTemplate).toHaveBeenLastCalledWith(TEMPLATES.t3, 'montage.template_short 3');
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    it('still offers Save layout next to the templates', async () => {
      const user = userEvent.setup();
      render(<GridLayoutControls {...baseProps} />);
      await user.click(screen.getByTestId('montage-layout-trigger'));
      expect(screen.getByTestId('montage-save-layout-menu-trigger')).toHaveTextContent('montage.save_layout');
    });

    it('applies a template from the mobile sheet and closes it', async () => {
      const user = userEvent.setup();
      render(<GridLayoutControls {...baseProps} isMobile />);
      await user.click(screen.getByTestId('montage-layout-trigger'));

      await user.click(await screen.findByRole('button', { name: 'montage.template_number 2' }));
      expect(baseProps.onApplyTemplate).toHaveBeenLastCalledWith(TEMPLATES.t2, 'montage.template_short 2');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  // refs #631: a lock keeps an applied template's cells in place. It is a
  // button in the Templates section, there before a template is picked, so a
  // user can lock first and then pick.
  describe('template lock', () => {
    it('shows the lock button in the templates section before any template, and keeps the menu open', async () => {
      const user = userEvent.setup();
      render(<GridLayoutControls {...baseProps} />);
      await user.click(screen.getByTestId('montage-layout-trigger'));
      const lock = screen.getByTestId('montage-template-lock');
      expect(lock).toHaveAttribute('aria-pressed', 'false');
      expect(lock).toHaveAccessibleName('montage.lock_template');
      await user.click(lock);
      expect(baseProps.onToggleTemplateLock).toHaveBeenCalledTimes(1);
      // Still open, so the next pick is a template.
      expect(screen.getByTestId('montage-template-option-t1')).toBeVisible();
      expect(screen.queryByTestId('montage-template-locked-icon')).not.toBeInTheDocument();
    });

    it('shows an armed lock as pressed, with no locked icon until a template is applied', async () => {
      const user = userEvent.setup();
      render(<GridLayoutControls {...baseProps} templateLock="armed" />);
      expect(screen.queryByTestId('montage-template-locked-icon')).not.toBeInTheDocument();
      await user.click(screen.getByTestId('montage-layout-trigger'));
      const lock = screen.getByTestId('montage-template-lock');
      expect(lock).toHaveAttribute('aria-pressed', 'true');
      expect(lock).toHaveAccessibleName('montage.unlock_template');
    });

    it('shows the lock over the icon of the layout button while a template is locked', async () => {
      const user = userEvent.setup();
      render(<GridLayoutControls {...baseProps} templateLock="on" />);
      const icon = screen.getByTestId('montage-template-locked-icon');
      expect(icon).toHaveAttribute('aria-label', 'montage.template_locked');
      const trigger = screen.getByTestId('montage-layout-trigger');
      // The badge and the grid icon share a box that the label is not in.
      const iconBox = trigger.querySelector('svg')?.parentElement;
      expect(iconBox).toContainElement(icon);
      expect(iconBox?.nextElementSibling).toHaveTextContent(/\S/);
      await user.click(screen.getByTestId('montage-layout-trigger'));
      await user.click(screen.getByTestId('montage-template-lock'));
      expect(baseProps.onToggleTemplateLock).toHaveBeenCalledTimes(1);
    });

    it('shows the lock as a pressed button in the mobile sheet', async () => {
      const user = userEvent.setup();
      render(<GridLayoutControls {...baseProps} isMobile templateLock="on" />);
      await user.click(screen.getByTestId('montage-layout-trigger'));
      const button = await screen.findByRole('button', { name: 'montage.unlock_template' });
      expect(button).toHaveAttribute('aria-pressed', 'true');
      await user.click(button);
      expect(baseProps.onToggleTemplateLock).toHaveBeenCalledTimes(1);
    });

    it('[A87] fills the empty cells from the menu and closes it', async () => {
      const user = userEvent.setup();
      const onFillEmptyCells = vi.fn();
      render(<GridLayoutControls {...baseProps} templateLock="on" onFillEmptyCells={onFillEmptyCells} />);
      await user.click(screen.getByTestId('montage-layout-trigger'));
      await user.click(screen.getByRole('menuitem', { name: 'montage.fill_empty_cells' }));
      expect(onFillEmptyCells).toHaveBeenCalledTimes(1);
      expect(screen.queryByTestId('montage-template-option-t1')).not.toBeInTheDocument();
    });

    it('[A87] fills the empty cells from the mobile sheet', async () => {
      const user = userEvent.setup();
      const onFillEmptyCells = vi.fn();
      render(<GridLayoutControls {...baseProps} isMobile templateLock="on" onFillEmptyCells={onFillEmptyCells} />);
      await user.click(screen.getByTestId('montage-layout-trigger'));
      await user.click(await screen.findByRole('button', { name: 'montage.fill_empty_cells' }));
      expect(onFillEmptyCells).toHaveBeenCalledTimes(1);
    });

    it('[A87] offers no fill with nothing to fill', async () => {
      const user = userEvent.setup();
      render(<GridLayoutControls {...baseProps} templateLock="on" />);
      await user.click(screen.getByTestId('montage-layout-trigger'));
      expect(screen.getByTestId('montage-template-lock')).toBeVisible();
      expect(screen.queryByRole('menuitem', { name: 'montage.fill_empty_cells' })).not.toBeInTheDocument();
    });

    it('shows the lock button in the mobile sheet before any template', async () => {
      const user = userEvent.setup();
      render(<GridLayoutControls {...baseProps} isMobile />);
      await user.click(screen.getByTestId('montage-layout-trigger'));
      const button = await screen.findByRole('button', { name: 'montage.lock_template' });
      expect(button).toHaveAttribute('aria-pressed', 'false');
    });
  });
});
