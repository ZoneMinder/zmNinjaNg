// Montage templates (refs #631): applying one, the swap menu, and the lock.
import { createBdd } from 'playwright-bdd';
import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { testConfig } from '../helpers/config';

const { When, Then } = createBdd();

// --- Templates (in the Layout menu) ---

When('I pick the montage template {string} from the layout menu', async ({ page }, templateId: string) => {
  // A click while the menu from the last step is still closing is dropped.
  await expect(page.getByRole('menu')).toHaveCount(0, { timeout: testConfig.timeouts.element });
  await page.getByTestId('montage-layout-trigger').click();
  const option = page.getByTestId(`montage-template-option-${templateId}`);
  await expect(option).toBeVisible({ timeout: testConfig.timeouts.element });
  await option.click();
  await expect(option).toBeHidden({ timeout: testConfig.timeouts.element });
});

// The tiles themselves, not the montage-monitor-media element inside each.
const montageTiles = (page: Page) => page.locator('[role="button"][data-testid^="montage-monitor-"]');

const tileWidths = (page: Page) =>
  montageTiles(page).evaluateAll((tiles) =>
    tiles.map((tile) => tile.getBoundingClientRect().width)
  );

// Template t1 gives the first monitor three of its four columns.
Then('the first montage tile should be about {int} times as wide as the second', async ({ page }, ratio: number) => {
  await expect
    .poll(async () => {
      const [first, second] = await tileWidths(page);
      return Math.round((first / second) * 10) / 10;
    }, { timeout: testConfig.timeouts.element })
    .toBeCloseTo(ratio, 0);
});

// t6: a 6x3 big cell, a right column of four and a bottom row of six. Its
// tiles come in cell order: big, right-0..3, bottom-0..5. The right column's
// last tile must sit on the bottom row's line, and the big cell must end
// there too; ragged heights leave the last tile floating above it.
Then('the template t6 right column should end level with its bottom row', async ({ page }) => {
  await expect
    .poll(async () => {
      const tops = await montageTiles(page).evaluateAll((tiles) =>
        tiles.slice(0, 6).map((tile) => {
          const box = tile.getBoundingClientRect();
          return { top: box.top, bottom: box.bottom };
        })
      );
      expect(tops.length, 'needs six monitors to fill big, right column and a bottom tile').toBe(6);
      const [big, , , , right3, bottom0] = tops;
      return Math.max(Math.abs(right3.top - bottom0.top), Math.abs(big.bottom - bottom0.top));
    }, { timeout: testConfig.timeouts.element })
    .toBeLessThanOrEqual(3);
});

Then('the montage layout button should read {string}', async ({ page }, label: string) => {
  await expect(page.getByTestId('montage-layout-trigger')).toContainText(label, {
    timeout: testConfig.timeouts.element,
  });
});

Then('the layout menu should offer Save layout', async ({ page }) => {
  await page.getByTestId('montage-layout-trigger').click();
  const save = page.getByTestId('montage-save-layout-menu-trigger');
  await expect(save).toBeVisible({ timeout: testConfig.timeouts.element });
  await page.keyboard.press('Escape');
  await expect(save).toBeHidden({ timeout: testConfig.timeouts.element });
});

// --- Swap menu (edit mode) ---

type TileBox = { id: string; x: number; y: number; width: number };
let tilesBeforeSwap: TileBox[] = [];

const readTileBoxes = (page: Page): Promise<TileBox[]> =>
  montageTiles(page).evaluateAll((tiles) =>
    tiles.map((tile) => {
      const box = tile.getBoundingClientRect();
      return { id: tile.getAttribute('data-testid') ?? '', x: box.x, y: box.y, width: box.width };
    })
  );

When('I swap the first montage tile with the second from its swap menu', async ({ page }) => {
  tilesBeforeSwap = await readTileBoxes(page);
  const [first, second] = tilesBeforeSwap.map((tile) => tile.id.replace('montage-monitor-', ''));
  await page.getByTestId(`montage-swap-${first}`).click();
  const option = page.getByTestId(`montage-swap-option-${second}`);
  await expect(option).toBeVisible({ timeout: testConfig.timeouts.element });
  await option.click();
  await expect(option).toBeHidden({ timeout: testConfig.timeouts.element });
});

Then('the first two montage tiles should have swapped places', async ({ page }) => {
  const [a, b] = tilesBeforeSwap;
  await expect
    .poll(async () => {
      const [nowA, nowB] = await readTileBoxes(page);
      return { a: [nowA.x, nowA.width], b: [nowB.x, nowB.width] };
    }, { timeout: testConfig.timeouts.element })
    .toEqual({ a: [b.x, b.width], b: [a.x, a.width] });
});

// --- Template lock ---

let notedTileCount = 0;

When('I note how many montage tiles there are', async ({ page }) => {
  notedTileCount = await montageTiles(page).count();
});

When('I toggle the montage template lock from the layout menu', async ({ page }) => {
  await page.getByTestId('montage-layout-trigger').click();
  const lock = page.getByTestId('montage-template-lock');
  await expect(lock).toBeVisible({ timeout: testConfig.timeouts.element });
  const pressed = await lock.getAttribute('aria-pressed');
  await lock.click();
  // The menu stays open so a template can be picked next.
  await expect(lock).not.toHaveAttribute('aria-pressed', pressed ?? '', { timeout: testConfig.timeouts.element });
  await page.keyboard.press('Escape');
  await expect(lock).toBeHidden({ timeout: testConfig.timeouts.element });
});

Then('the montage template lock icon should be visible', async ({ page }) => {
  await expect(page.getByTestId('montage-template-locked-icon')).toBeVisible({ timeout: testConfig.timeouts.element });
});

Then('the montage template lock icon should be hidden', async ({ page }) => {
  await expect(page.getByTestId('montage-template-locked-icon')).toBeHidden({ timeout: testConfig.timeouts.element });
});

Then('the montage should show the noted tiles up to {int}', async ({ page }, cells: number) => {
  await expect(montageTiles(page)).toHaveCount(Math.min(notedTileCount, cells), {
    timeout: testConfig.timeouts.element,
  });
});

Then('the montage should show all the noted tiles', async ({ page }) => {
  await expect(montageTiles(page)).toHaveCount(notedTileCount, { timeout: testConfig.timeouts.element });
});

Then('the montage should show {int} empty template cells', async ({ page }, count: number) => {
  await expect(page.locator('[data-testid^="montage-empty-cell-"]')).toHaveCount(count, {
    timeout: testConfig.timeouts.element,
  });
});

// [A87] The Layout menu's Fill empty cells.
When('I fill the empty montage template cells from the layout menu', async ({ page }) => {
  await expect(page.getByRole('menu')).toHaveCount(0, { timeout: testConfig.timeouts.element });
  await page.getByTestId('montage-layout-trigger').click();
  const fill = page.getByTestId('montage-fill-empty-cells');
  await expect(fill).toBeVisible({ timeout: testConfig.timeouts.element });
  await fill.click();
  await expect(fill).toBeHidden({ timeout: testConfig.timeouts.element });
});

Then('the first montage tile should have no resize handle', async ({ page }) => {
  const first = page.locator('.react-grid-item').first();
  await expect(first).toBeVisible({ timeout: testConfig.timeouts.element });
  // react-grid-layout keeps the handles in the DOM and hides them with CSS.
  await expect(first.locator('.react-resizable-handle').filter({ visible: true })).toHaveCount(0);
});

// Every other monitor is listed, the hidden ones included, each with a still.
Then("the first montage tile's swap menu should list the other noted monitors with thumbnails", async ({ page }) => {
  const firstId = ((await montageTiles(page).first().getAttribute('data-testid')) ?? '').replace('montage-monitor-', '');
  await page.getByTestId(`montage-swap-${firstId}`).click();
  const options = page.locator('[data-testid^="montage-swap-option-"]');
  await expect(options).toHaveCount(notedTileCount - 1, { timeout: testConfig.timeouts.element });
  await expect(options.locator('[data-testid^="monitor-thumbnail"]')).toHaveCount(notedTileCount - 1);
  await page.keyboard.press('Escape');
  await expect(options.first()).toBeHidden({ timeout: testConfig.timeouts.element });
});

// The template must end at the window bottom (less the app main's safe-area
// padding) with nothing scrolling, and keep that size: an earlier measure fed
// back into itself and grew, and another measured 0 after a reload.
Then('the locked montage template should fill the visible grid height', async ({ page }) => {
  const measure = () => page.locator('.react-grid-layout').first().evaluate((grid) => {
    const main = grid.closest('main');
    const bottom = Math.max(...[...grid.querySelectorAll('.react-grid-item')]
      .map((item) => item.getBoundingClientRect().bottom));
    const windowBottom = window.innerHeight - (main ? parseFloat(getComputedStyle(main).paddingBottom) || 0 : 0);
    return {
      gap: Math.round(windowBottom - bottom),
      scrolls: main ? main.scrollHeight > main.clientHeight + 1 : false,
    };
  });
  const fits = async () => {
    const now = await measure();
    return !now.scrolls && now.gap >= 0 && now.gap <= 8;
  };
  await expect.poll(fits, { timeout: testConfig.timeouts.element }).toBe(true);
  // Thirty frames: a size that feeds back grows on each one and runs past the
  // window. A stream error banner may appear meanwhile, and then the template
  // shrinks once to make room, so this checks the fit and not the exact height.
  await page.evaluate(() => new Promise<void>((resolve) => {
    let frames = 30;
    const tick = () => (--frames ? requestAnimationFrame(tick) : resolve());
    requestAnimationFrame(tick);
  }));
  await expect.poll(fits, { message: 'the template kept growing', timeout: testConfig.timeouts.element }).toBe(true);
});

// A short window makes the menu of every monitor taller than the screen.
Then("the first montage tile's swap menu should fit a short window and scroll to its last monitor", async ({ page }) => {
  const size = page.viewportSize();
  await page.setViewportSize({ width: size?.width ?? 1280, height: 220 });
  try {
    const firstId = ((await montageTiles(page).first().getAttribute('data-testid')) ?? '').replace('montage-monitor-', '');
    await page.getByTestId(`montage-swap-${firstId}`).click();
    const menu = page.getByRole('menu');
    await expect(menu).toBeVisible({ timeout: testConfig.timeouts.element });
    const box = await menu.boundingBox();
    expect(box && box.y >= 0 && box.y + box.height <= 220, 'menu inside the window').toBe(true);
    const last = page.locator('[data-testid^="montage-swap-option-"]').last();
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden({ timeout: testConfig.timeouts.element });
  } finally {
    if (size) await page.setViewportSize(size);
  }
});

When('I group the montage by server', async ({ page }) => {
  const toggle = page.getByTestId('montage-group-by-server');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
});

Then('the montage should have a section for each of {int} servers', async ({ page }, servers: number) => {
  await expect(page.locator('[data-testid^="montage-group-section-"]')).toHaveCount(servers);
});

Then('the montage should show no server sections or grouping button', async ({ page }) => {
  await expect(page.locator('[data-testid^="montage-monitor-"]').first()).toBeVisible();
  await expect(page.locator('[data-testid^="montage-group-section-"]')).toHaveCount(0);
  await expect(page.getByTestId('montage-group-by-server')).toHaveCount(0);
});

// --- The Layout menu on a short screen (refs #643 P8-3) ---

const LAST_TEMPLATE = 't14';

When('I open the montage layout menu', async ({ page }) => {
  await page.getByTestId('montage-layout-trigger').click();
  await expect(page.getByTestId('montage-template-option-t1')).toBeVisible({ timeout: testConfig.timeouts.element });
  // The sheet slides in from below; measure where it comes to rest.
  await page.locator('[role="dialog"], [role="menu"]').first()
    .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
});

Then('the montage layout sheet should show its close button and first preset', async ({ page }) => {
  await expect(page.getByTestId('sheet-close-button')).toBeInViewport();
  await expect(page.getByTestId('montage-grid-preset-1')).toBeInViewport();
});

Then('the montage layout sheet should scroll to its last template and apply it', async ({ page }) => {
  const last = page.getByTestId(`montage-template-option-${LAST_TEMPLATE}`);
  await expect(last).not.toBeInViewport();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  // The body scrolls, not the sheet, so the close button stays put.
  await expect(page.getByTestId('sheet-close-button')).toBeInViewport();
  await last.click();
  await expect(page.getByRole('dialog')).toBeHidden({ timeout: testConfig.timeouts.element });
  // The label is hidden below sm: but stays in the button's text.
  await expect(page.getByTestId('montage-layout-trigger')).toContainText('T14', {
    timeout: testConfig.timeouts.element,
  });
});

Then('the montage layout menu should fit the window and apply its last template', async ({ page }) => {
  const height = page.viewportSize()?.height ?? 0;
  const menu = page.getByRole('menu');
  const box = await menu.boundingBox();
  expect(box && box.y >= 0 && box.y + box.height <= height, 'menu inside the window').toBe(true);
  const last = page.getByTestId(`montage-template-option-${LAST_TEMPLATE}`);
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  await last.click();
  await expect(page.getByTestId('montage-layout-trigger')).toContainText('T14', {
    timeout: testConfig.timeouts.element,
  });
});
