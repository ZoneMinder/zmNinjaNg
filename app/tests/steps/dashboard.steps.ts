import { createBdd } from 'playwright-bdd';
import { expect } from '@playwright/test';
import { testConfig } from '../helpers/config';

const { When, Then } = createBdd();

let lastWidgetTitle: string;
let widgetCountBeforeDelete = 0;

// Dashboard Steps
When('I open the Add Widget dialog', async ({ page }) => {
  // The trigger button has data-testid="add-widget-trigger" and may show only a "+" icon on small viewports
  const addWidgetBtn = page.getByTestId('add-widget-trigger');
  await expect(addWidgetBtn).toBeVisible({ timeout: testConfig.timeouts.element });
  await addWidgetBtn.click();

  // The dialog has data-testid="add-widget-dialog" and title "Add" (i18n key dashboard.add_widget)
  const dialog = page.getByTestId('add-widget-dialog');
  await expect(dialog).toBeVisible({ timeout: testConfig.timeouts.element });
});

When('I select the {string} widget type', async ({ page }, widgetType: string) => {
  const normalized = widgetType.toLowerCase();
  const typeSelectors: Record<string, string> = {
    'monitor': 'widget-type-monitor',
    'monitor stream': 'widget-type-monitor',
    'events': 'widget-type-events',
    'recent events': 'widget-type-events',
    'timeline': 'widget-type-timeline',
    'heatmap': 'widget-type-heatmap',
    'event heatmap': 'widget-type-heatmap',
  };

  const matchingKey = Object.keys(typeSelectors).find((key) => normalized.includes(key));
  if (matchingKey) {
    const option = page.getByTestId(typeSelectors[matchingKey]);
    await option.click();
    // Verify selected state via border-primary class
    await expect(option).toHaveClass(/border-primary/);
    return;
  }

  // Fallback: click matching text in the widget type grid
  const option = page.locator('div.border.rounded-lg').filter({ hasText: new RegExp(widgetType, 'i') }).first();
  await option.click();
  await expect(option).toHaveClass(/border-primary/);
});

When('I select the first monitor in the widget dialog', async ({ page }) => {
  const list = page.getByTestId('monitor-selection-list');
  const firstCheckbox = list.locator('[data-testid^="monitor-checkbox-"]').first();
  await firstCheckbox.click();
});

When('I enter widget title {string}', async ({ page }, title: string) => {
  lastWidgetTitle = `${title} ${Date.now()}`;
  const titleInput = page.getByTestId('widget-title-input');
  await titleInput.clear();
  await titleInput.fill(lastWidgetTitle);
});

When('I click the Add button in the dialog', async ({ page }) => {
  const addBtn = page.getByTestId('widget-add-button');
  await expect(addBtn).toBeVisible();
  await expect(addBtn).toBeEnabled({ timeout: testConfig.timeouts.element });
  await addBtn.click();
  // Wait for dialog to close
  const dialog = page.getByTestId('add-widget-dialog');
  await expect(dialog).not.toBeVisible({ timeout: testConfig.timeouts.element });
});

Then('the widget {string} should appear on the dashboard', async ({ page }, _title: string) => {
  await expect(page.locator('.react-grid-item').filter({ hasText: lastWidgetTitle }))
    .toBeVisible({ timeout: testConfig.timeouts.element });
});

// DashboardConfig gives every widget type w: GRID_LAYOUT.cols (12 of 12), so the
// dashboard is a one-widget-per-row grid at every viewport. This asserts that
// contract: react-grid-layout must resolve w=12 to the full container width.
Then('every dashboard widget should span the full grid width', async ({ page }) => {
  const grid = page.locator('.react-grid-layout');
  await expect(grid).toBeVisible({ timeout: testConfig.timeouts.element });

  await expect(async () => {
    const gridBox = await grid.boundingBox();
    expect(gridBox).not.toBeNull();

    const items = page.locator('.react-grid-item');
    const count = await items.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      const box = await items.nth(i).boundingBox();
      expect(box).not.toBeNull();
      // Exact in theory (w*colWidth + (w-1)*margin === containerWidth); 1% of
      // slack absorbs sub-pixel rounding.
      expect(box!.width).toBeGreaterThanOrEqual(gridBox!.width * 0.99);
    }
  }).toPass({ timeout: testConfig.timeouts.pageLoad });
});

Then('the widget should contain non-empty content', async ({ page }) => {
  const widget = page.locator('.react-grid-item').filter({ hasText: lastWidgetTitle });
  // The widget was found by its title, so its text always has the title in
  // it ([A64]). Read the body without the header: text or a media element
  // must be there (a loading skeleton has neither).
  await expect.poll(() => widget.first().evaluate((el) => {
    const body = el.cloneNode(true) as HTMLElement;
    body.querySelectorAll('.drag-handle').forEach((h) => h.remove());
    const text = (body.textContent ?? '').trim();
    return text.length > 0 || body.querySelector('img, video, canvas') !== null;
  }), { timeout: testConfig.timeouts.pageLoad }).toBe(true);
});

// Dashboard Widget Management Steps
When('I enter dashboard edit mode', async ({ page }) => {
  // The edit button shows "Edit" text on desktop, pencil icon on mobile
  // It has title="Edit" (i18n: dashboard.edit_layout)
  const editBtn = page.getByRole('button', { name: /edit/i }).first();
  await editBtn.click();
  await page.waitForTimeout(300);
});

When('I click the widget edit button on the first widget', async ({ page }) => {
  // In edit mode, there's a pencil icon button on each widget
  const editBtn = page.locator('.react-grid-item').first().locator('button').filter({ has: page.locator('svg.lucide-pencil') });
  await editBtn.click();
});

When('I click the widget delete button on the first widget', async ({ page }) => {
  const widgets = page.locator('.react-grid-item');
  widgetCountBeforeDelete = await widgets.count();
  expect(widgetCountBeforeDelete).toBeGreaterThan(0);

  // In edit mode, there's an X button on each widget
  const deleteBtn = widgets.first().locator('button[class*="destructive"]')
    .or(widgets.first().locator('button').filter({ has: page.locator('svg.lucide-x') }));
  await deleteBtn.first().click();
});

Then('I should see the widget edit dialog', async ({ page }) => {
  const dialog = page.getByTestId('widget-edit-dialog')
    .or(page.getByRole('dialog'));
  await expect(dialog.first()).toBeVisible({ timeout: testConfig.timeouts.element });
});

When('I change the widget title to {string}', async ({ page }, title: string) => {
  // Update lastWidgetTitle so subsequent assertions use the new title
  lastWidgetTitle = title;
  const titleInput = page.getByTestId('widget-edit-title-input')
    .or(page.getByLabel(/title/i));
  await titleInput.clear();
  await titleInput.fill(title);
});

When('I save the widget changes', async ({ page }) => {
  const saveBtn = page.getByTestId('widget-edit-save-button')
    .or(page.getByRole('button', { name: /save/i }));
  await saveBtn.click();
  await page.waitForTimeout(300);
});

Then('the widget should be removed from the dashboard', async ({ page }) => {
  // One fewer grid item than before the delete click. Waiting on a timeout and
  // asserting nothing passed whether or not the widget actually went away.
  await expect
    .poll(() => page.locator('.react-grid-item').count(), {
      timeout: testConfig.timeouts.element,
    })
    .toBe(widgetCountBeforeDelete - 1);
});
