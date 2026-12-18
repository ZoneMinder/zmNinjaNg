import { createBdd } from 'playwright-bdd';
import { expect } from '@playwright/test';
import { testConfig } from '../helpers/config';
import { getGroupCount } from '../helpers/zm-api';
import { log } from '../../src/lib/logger';

const { When, Then } = createBdd();

// Whether a group can be picked is a server fact, read from the API by the
// step that picks one ([A63], refs #643). Reading it from the UI, or leaving it to a step the
// scenario never calls, turned every later step into a skip.
let serverHasGroups = false;
let selectedGroupLabel = '';
let monitorCountBeforeFilter = 0;

// Group Filter Steps
Then('I should see the group filter if groups are available', async ({ page }) => {
  const serverGroupCount = await getGroupCount();
  const groupFilter = page.getByTestId('group-filter-select');

  await expect
    .poll(() => groupFilter.isVisible().catch(() => false), {
      timeout: testConfig.timeouts.element,
    })
    .toBe(serverGroupCount > 0);
  log.info('E2E: Group filter check', { component: 'e2e', serverGroupCount });
});

When('I select a group from the filter if available', async ({ page }) => {
  serverHasGroups = (await getGroupCount()) > 0;
  selectedGroupLabel = '';
  if (!serverHasGroups) {
    log.info('E2E: Server has no monitor groups, nothing to select', { component: 'e2e' });
    return;
  }

  const groupFilter = page.getByTestId('group-filter-select');
  await expect(groupFilter).toBeVisible({ timeout: testConfig.timeouts.pageLoad });

  const monitorCards = page.getByTestId('monitor-card');
  await expect(monitorCards.first()).toBeVisible({ timeout: testConfig.timeouts.pageLoad });
  monitorCountBeforeFilter = await monitorCards.count();

  await groupFilter.click();
  // The server said there is at least one group, so an option must appear.
  const groupOption = page.getByTestId(/^group-filter-\d+$/).first();
  await expect(groupOption).toBeVisible({ timeout: testConfig.timeouts.element });
  // The option reads "Name (count)"; the trigger shows the name alone.
  selectedGroupLabel = (await groupOption.locator('span.truncate').innerText()).trim();
  expect(selectedGroupLabel).not.toBe('');
  await groupOption.click();
  log.info('E2E: Selected group from filter', { component: 'e2e', selectedGroupLabel });
});

/** The trigger names the chosen group, or the server has none to choose. */
const assertChosenGroup = async (page: import('@playwright/test').Page) => {
  if (!serverHasGroups) return;
  await expect(page.getByTestId('group-filter-select')).toContainText(selectedGroupLabel, {
    timeout: testConfig.timeouts.pageLoad,
  });
};

Then('the filter should be applied', async ({ page }) => {
  await assertChosenGroup(page);
});

When('I clear the group filter if available', async ({ page }) => {
  if (!serverHasGroups) return;

  await page.getByTestId('group-filter-select').click();
  const allOption = page.getByTestId('group-filter-all');
  await expect(allOption).toBeVisible({ timeout: testConfig.timeouts.element });
  await allOption.click();
});

Then('all monitors should be visible again', async ({ page }) => {
  if (!serverHasGroups) return;

  // Clearing the filter restores the unfiltered set, so the count has to come
  // back to what it was before the group was selected.
  await expect(page.getByTestId('group-filter-select')).not.toContainText(selectedGroupLabel);
  const monitorCards = page.getByTestId('monitor-card');
  await expect
    .poll(() => monitorCards.count(), { timeout: testConfig.timeouts.pageLoad })
    .toBe(monitorCountBeforeFilter);
});

Then('the group filter selection should persist', async ({ page }) => {
  await assertChosenGroup(page);
});
