import { createBdd } from 'playwright-bdd';
import { expect } from '@playwright/test';
import { testConfig } from '../helpers/config';

const { When, Then } = createBdd();

When('I trigger a sample log entry via the {string} component', async ({ page }, componentName: string) => {
  await page.evaluate((name: string) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any;
    if (typeof w.__zmng_test_log === 'function') {
      w.__zmng_test_log(name);
    } else {
      // Fallback: a no-op so the test does not crash if the dev hook isn't installed.
      // The next step will gate on visible entries; if none are present the test surfaces the issue.
    }
  }, componentName);
});

When('I tap the Clear button', async ({ page }) => {
  const btn = page.getByTestId('logs-clear-button');
  await expect(btn).toBeVisible({ timeout: testConfig.timeouts.element });
  await btn.click();
});

Then('a Clear confirmation dialog should appear', async ({ page }) => {
  const cancel = page.getByTestId('logs-clear-cancel');
  await expect(cancel).toBeVisible({ timeout: testConfig.timeouts.element });
});

When('I confirm Clear', async ({ page }) => {
  const confirm = page.getByTestId('logs-clear-confirm');
  await expect(confirm).toBeVisible({ timeout: testConfig.timeouts.element });
  await confirm.click();
});

Then('the Logs page should show no entries', async ({ page }) => {
  const empty = page.getByTestId('logs-empty-state');
  const list = page.getByTestId('logs-list');
  const emptyVisible = await empty.isVisible({ timeout: 1000 }).catch(() => false);
  if (emptyVisible) return;
  const count = await list.locator('[data-testid="log-entry"]').count();
  expect(count).toBe(0);
});

Then('the Logs page should show at least one entry', async ({ page }) => {
  const list = page.getByTestId('logs-list');
  await expect(list.locator('[data-testid="log-entry"]').first()).toBeVisible({ timeout: testConfig.timeouts.element });
});

When('I pick the past 4 hours Logs range', async ({ page }) => {
  await page.getByTestId('logs-range-trigger').click();
  await page.getByTestId('quick-range-4').click();
});

When('I set the Logs range end to the year 2000', async ({ page }) => {
  const end = page.getByTestId('logs-range-end');
  await end.fill('2000-01-01T00:00:00');
  await end.press('Enter');
  await expect(page.getByTestId('logs-empty-state')).toBeVisible({ timeout: testConfig.timeouts.element });
});

When('I clear the Logs range', async ({ page }) => {
  await page.getByTestId('logs-range-clear').click();
});

interface ZMLogsPage {
  logs: Array<{ Log: { TimeKey: string } }>;
  pagination?: { nextPage?: boolean };
}
let zmFirstPage: ZMLogsPage | null = null;

When("I open the ZM tab and note the server's first page of logs", async ({ page }) => {
  const [response] = await Promise.all([
    page.waitForResponse((resp) => resp.url().includes('/logs.json') && resp.status() === 200, { timeout: testConfig.timeouts.pageLoad }),
    page.getByTestId('log-source-server').click(),
  ]);
  zmFirstPage = (await response.json()) as ZMLogsPage;
  await expect(page.getByTestId('logs-list').or(page.getByTestId('logs-empty-state'))).toBeVisible({
    timeout: testConfig.timeouts.pageLoad,
  });
});

Then('the ZM logs are listed newest first', async () => {
  const keys = (zmFirstPage?.logs ?? []).map((row) => parseFloat(row.Log.TimeKey));
  expect(keys).toEqual([...keys].sort((a, b) => b - a));
});

Then('Load more fetches the next page when the server has one', async ({ page }) => {
  const loadMore = page.getByTestId('logs-load-more');
  if (!zmFirstPage?.pagination?.nextPage) {
    await expect(loadMore).toHaveCount(0);
    return;
  }
  const entries = page.getByTestId('logs-list').locator('[data-testid="log-entry"]');
  const before = await entries.count();
  const [response] = await Promise.all([
    page.waitForResponse((resp) => resp.url().includes('/logs.json') && resp.url().includes('page=2') && resp.status() === 200, {
      timeout: testConfig.timeouts.pageLoad,
    }),
    loadMore.click(),
  ]);
  // The level filter can hide some rows, so only growth is asserted.
  expect(((await response.json()) as ZMLogsPage).logs.length).toBeGreaterThan(0);
  await expect.poll(() => entries.count(), { timeout: testConfig.timeouts.element }).toBeGreaterThan(before);
});
