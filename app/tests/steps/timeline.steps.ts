import { createBdd } from 'playwright-bdd';
import { expect, type Page } from '@playwright/test';
import { testConfig } from '../helpers/config';
import { log } from '../../src/lib/logger';

const { Given, When, Then } = createBdd();

// The Timeline filters panel is collapsible. Open it deterministically via the
// toggle's aria-expanded state so steps don't accidentally collapse an
// already-open panel (which racing on element visibility can cause).
async function ensureTimelineFiltersOpen(page: Page) {
  const toggle = page.getByTestId('timeline-filters-toggle');
  await expect(toggle).toBeVisible({ timeout: testConfig.timeouts.pageLoad });
  if ((await toggle.getAttribute('aria-expanded')) === 'false') {
    await toggle.click();
  }
}

// Quick Date Ranges
Then('I should see quick date range options', async ({ page }) => {
  // Wait for timeline page content to render
  await page.waitForTimeout(500);
  // Quick range buttons use short labels like "24h", "48h", "1wk", "2wk", "1mo"
  const quickButtons = page.getByRole('button', { name: /24h|48h|1wk|2wk|1mo/i });
  await expect(quickButtons.first()).toBeVisible({ timeout: testConfig.timeouts.pageLoad });
});

When('I click a quick date range option', async ({ page }) => {
  // Try to click a range that differs from the current one.
  // Look for all quick range buttons and click the second one (e.g., 48h) to
  // avoid clicking whatever range is already active (usually the first/default).
  const quickBtns = page.getByRole('button', { name: /24h|48h|1wk|2wk|1mo/i });
  const count = await quickBtns.count();
  const btnIndex = count > 1 ? 1 : 0;
  await quickBtns.nth(btnIndex).click();
  await page.waitForTimeout(300);
});

Then('the date filters should update', async ({ page }) => {
  // Date inputs should have valid, non-empty values after clicking a quick range
  const dateInputs = page.locator('input[type="date"], input[type="datetime-local"]');
  const count = await dateInputs.count();
  expect(count).toBeGreaterThanOrEqual(2);

  // Both start and end date inputs should be populated with valid dates
  const startValue = await dateInputs.nth(0).inputValue().catch(() => '');
  const endValue = await dateInputs.nth(1).inputValue().catch(() => '');
  expect(startValue).not.toBe('');
  expect(endValue).not.toBe('');
});

// Clear: the panel's Clear turns every filter off; the quick range X only
// clears the date window.
When('I click Clear in the timeline filters', async ({ page }) => {
  await page.getByTestId('timeline-clear-filters').click();
});

Then('the timeline filters should show no active filter', async ({ page }) => {
  await expect(page.getByTestId('timeline-filters-icon')).toHaveAttribute('data-active', 'false');
});

When('I clear the timeline quick range', async ({ page }) => {
  await page.getByTestId('timeline-clear-quick-range').click();
});

Then('the timeline quick range clear should be gone', async ({ page }) => {
  await expect(page.getByTestId('timeline-clear-quick-range')).toHaveCount(0);
});

// Timeline Container & Visualization
Then('I should see the timeline container', async ({ page }) => {
  // Wait for timeline page to load (loading, empty, or content state)
  const timelinePage = page.getByTestId('timeline-page');
  await expect(timelinePage).toBeVisible({ timeout: testConfig.timeouts.pageLoad });

  // Now check for any of the content states
  const content = page.getByTestId('timeline-content');
  const emptyState = page.getByTestId('timeline-empty-state');
  const loading = page.getByTestId('timeline-loading');

  await expect.poll(async () => {
    const hasContent = await content.isVisible().catch(() => false);
    const hasEmpty = await emptyState.isVisible().catch(() => false);
    const hasLoading = await loading.isVisible().catch(() => false);
    return hasContent || hasEmpty || hasLoading;
  }, { timeout: testConfig.timeouts.pageLoad }).toBeTruthy();
});

Then('I should see the timeline visualization or empty state', async ({ page }) => {
  const content = page.getByTestId('timeline-content');
  const emptyState = page.getByTestId('timeline-empty-state');
  const loading = page.getByTestId('timeline-loading');

  // Wait for page to finish loading and show content or empty state
  await expect.poll(async () => {
    const hasContent = await content.isVisible().catch(() => false);
    const hasEmpty = await emptyState.isVisible().catch(() => false);
    const isLoading = await loading.isVisible().catch(() => false);
    // Accept if we have content, empty state, or if loading is done
    return hasContent || hasEmpty || (!isLoading && (hasContent || hasEmpty));
  }, { timeout: testConfig.timeouts.pageLoad }).toBeTruthy();
});

// Timeline Events
let hasTimelineEvents = false;

Given('there are events on the timeline', async ({ page }) => {
  // Wait for timeline to finish loading
  const content = page.getByTestId('timeline-content');
  const emptyState = page.getByTestId('timeline-empty-state');

  // Wait for either content or empty state to appear
  await expect.poll(async () => {
    const hasContent = await content.isVisible().catch(() => false);
    const hasEmpty = await emptyState.isVisible().catch(() => false);
    return hasContent || hasEmpty;
  }, { timeout: testConfig.timeouts.pageLoad }).toBeTruthy();

  // Check if content is visible (meaning there are events)
  hasTimelineEvents = await content.isVisible().catch(() => false);

  if (!hasTimelineEvents) {
    log.info('E2E: No events on timeline, subsequent steps will be skipped', { component: 'e2e' });
  }
});

When('I click on an event in the timeline', async ({ page }) => {
  if (!hasTimelineEvents) return;

  // Events render on a canvas (no DOM node). The scrubber renders one density
  // marker per event on its track, and shows a clickable thumbnail only for the
  // events overlapping the handle (after a drag; activeEvents starts empty).
  // Drive the handle to the center of a real event marker, then click the
  // thumbnail that surfaces.
  const track = page.getByTestId('scrubber-track');
  await expect(track).toBeVisible({ timeout: testConfig.timeouts.pageLoad });

  const markers = page.locator('[data-testid^="scrubber-density-"]');
  if ((await markers.count()) === 0) {
    // No events fall within the current timeline window; treat like the
    // no-events case so the navigation assertion is skipped.
    log.info('E2E: no events in the timeline window; skipping click', { component: 'e2e' });
    hasTimelineEvents = false;
    return;
  }

  const trackBox = await track.boundingBox();
  const markerBox = await markers.first().boundingBox();
  if (!trackBox || !markerBox) throw new Error('scrubber track/marker has no bounding box');

  const x = markerBox.x + markerBox.width / 2;
  const y = trackBox.y + trackBox.height / 2;

  // mousedown moves the handle to the event and queues the (debounced) lookup.
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y);
  await page.mouse.up();

  const thumb = page.locator('[data-testid^="scrubber-thumb-"]').first();
  await expect(thumb).toBeVisible({ timeout: testConfig.timeouts.pageLoad });
  await thumb.click();
});

Then('I should navigate to the event detail page', async ({ page }) => {
  if (!hasTimelineEvents) return;

  await expect(page).toHaveURL(/events\/\d+/, { timeout: testConfig.timeouts.transition });
});

// Monitor Filter
When('I click the monitor filter button', async ({ page }) => {
  // Open the (collapsible) filters panel first, then click the monitor filter
  // trigger precisely. A fuzzy name match would also hit the "Filters" toggle
  // and collapse the panel.
  await ensureTimelineFiltersOpen(page);
  const filterBtn = page.getByTestId('timeline-monitor-filter');
  await expect(filterBtn).toBeVisible({ timeout: testConfig.timeouts.element });
  await filterBtn.click();
});

Then('I should see monitor filter options', async ({ page }) => {
  const popover = page.locator('[role="dialog"], [data-radix-popper-content-wrapper]');
  const checkboxes = page.locator('[role="checkbox"]');

  await expect.poll(async () => {
    const hasPopover = await popover.isVisible().catch(() => false);
    const hasCheckboxes = await checkboxes.count() > 0;
    return hasPopover || hasCheckboxes;
  }, { timeout: testConfig.timeouts.element }).toBeTruthy();
});

// Timeline monitor filter by name ([A64]). The first checkbox in the popover
// is All, so clicking it selected nothing in particular and any page passed.
let filteredMonitorName = '';

When('I select a monitor from the filter', async ({ page }) => {
  // Prefer a monitor with a row on screen, so the Then has rows to compare.
  const rowTitle = await page.getByTestId('timeline-monitor-labels').locator(':scope > div').first()
    .getAttribute('title', { timeout: testConfig.timeouts.element }).catch(() => null);
  const all = page.getByRole('checkbox', { name: 'All' });
  await expect(all).toBeVisible({ timeout: testConfig.timeouts.element });
  const target = rowTitle
    ? page.getByRole('checkbox', { name: new RegExp(`^${rowTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`) })
    : page.getByRole('checkbox').nth(1); // the first checkbox is All
  const targetId = await target.first().getAttribute('id');
  filteredMonitorName = rowTitle
    ?? (await page.locator(`label[for="${targetId}"] span`).first().innerText()).trim();
  expect(filteredMonitorName).not.toBe('');
  await all.click();
  await expect(all).toHaveAttribute('data-state', 'unchecked');
  await target.first().click();
  await expect(target.first()).toHaveAttribute('data-state', 'checked');
  await page.keyboard.press('Escape');
});

Then("the timeline should show only that monitor's events", async ({ page }) => {
  const content = page.getByTestId('timeline-content');
  const emptyState = page.getByTestId('timeline-empty-state');
  await expect(content.or(emptyState)).toBeVisible({ timeout: testConfig.timeouts.pageLoad });
  // Every row left is the chosen monitor's, compared by name the way
  // "that monitor should no longer have a timeline row" does; or the empty
  // state when that monitor has nothing in the window.
  const rows = page.getByTestId('timeline-monitor-labels').locator(':scope > div');
  await expect.poll(async () => {
    const empty = await emptyState.isVisible();
    const titles = await rows.evaluateAll((els) => els.map((el) => el.getAttribute('title')));
    if (empty) return 'empty';
    return titles.length > 0 && titles.every((t) => t === filteredMonitorName) ? 'only-chosen' : JSON.stringify(titles);
  }, { timeout: testConfig.timeouts.pageLoad }).toMatch(/^(empty|only-chosen)$/);
});

// Cause Filter
When('I open the timeline filters', async ({ page }) => {
  await ensureTimelineFiltersOpen(page);
  await expect(page.getByTestId('timeline-cause-filter')).toBeVisible({ timeout: testConfig.timeouts.element });
});

When('I select the {string} event cause', async ({ page }, label: string) => {
  await page.getByTestId('timeline-cause-filter').click();
  // Radix Select renders options in a portal; match by visible label.
  await page.getByRole('option', { name: label }).click();
});

Then('the timeline cause filter should show {string}', async ({ page }, label: string) => {
  await expect(page.getByTestId('timeline-cause-filter')).toContainText(label, {
    timeout: testConfig.timeouts.element,
  });
});

// Mobile Responsive
Then('the timeline controls should be accessible', async ({ page }) => {
  // Check for the timeline page controls (filter, clear, date inputs)
  const resetBtn = page.getByTestId('timeline-clear-filters');
  const filterBtn = page.getByTestId('timeline-monitor-filter');
  const dateInput = page.getByTestId('timeline-start-date');

  await expect.poll(async () => {
    const hasReset = await resetBtn.isVisible().catch(() => false);
    const hasFilter = await filterBtn.isVisible().catch(() => false);
    const hasDate = await dateInput.isVisible().catch(() => false);
    return hasReset || hasFilter || hasDate;
  }, { timeout: testConfig.timeouts.pageLoad }).toBeTruthy();
});

Then('the timeline should be scrollable', async ({ page }) => {
  // The page's own scroller moves ([A64]); before, any rendered container
  // passed without scrolling anything.
  const pageEl = page.getByTestId('timeline-page');
  await expect(pageEl).toBeVisible({ timeout: testConfig.timeouts.pageLoad });
  await expect.poll(() => pageEl.evaluate((el) => {
    let s: HTMLElement | null = el.parentElement;
    while (s && !(s.scrollHeight > s.clientHeight && /(auto|scroll)/.test(getComputedStyle(s).overflowY))) s = s.parentElement;
    const scroller = s ?? (document.scrollingElement as HTMLElement);
    scroller.scrollTop = 0;
    scroller.scrollTop = 120;
    return scroller.scrollTop;
  }), { timeout: testConfig.timeouts.pageLoad }).toBeGreaterThan(0);
});

// Alarm markers (refs #622). The switch is a profile setting, so it survives
// a reload; while it is off the frames API is never called.
let alarmFrameRequests: string[] = [];

async function alarmMarkersSwitch(page: Page) {
  const toggle = page.getByTestId('timeline-alarm-markers-toggle');
  await expect(toggle).toBeVisible({ timeout: testConfig.timeouts.pageLoad });
  return toggle;
}

When('I set the alarm markers switch to {string}', async ({ page }, state: string) => {
  if (!hasTimelineEvents) return;
  const toggle = await alarmMarkersSwitch(page);
  const want = state === 'on' ? 'true' : 'false';
  if ((await toggle.getAttribute('aria-pressed')) !== want) await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', want);
});

When('I reload the timeline while watching alarm frame requests', async ({ page }) => {
  if (!hasTimelineEvents) return;
  alarmFrameRequests = [];
  page.on('request', (req) => {
    if (req.url().includes('/frames/index')) alarmFrameRequests.push(req.url());
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('timeline-content')).toBeVisible({ timeout: testConfig.timeouts.pageLoad });
});

Then('the alarm markers switch should be {string}', async ({ page }, state: string) => {
  if (!hasTimelineEvents) return;
  const toggle = await alarmMarkersSwitch(page);
  await expect(toggle).toHaveAttribute('aria-pressed', state === 'on' ? 'true' : 'false');
});

Then('no alarm frame request should have been made', async ({ page }) => {
  if (!hasTimelineEvents) return;
  // The events query has landed (timeline-content is visible); give any
  // frames query that would run alongside it the same chance to start.
  await page.waitForLoadState('networkidle');
  expect(alarmFrameRequests).toEqual([]);
});

Then('an alarm frame request should be made', async () => {
  if (!hasTimelineEvents) return;
  await expect.poll(() => alarmFrameRequests.length, { timeout: testConfig.timeouts.pageLoad }).toBeGreaterThan(0);
});

// Row eye button (refs #622): hiding a row is the same as unticking that
// monitor in the filter, so the row goes and the filter shows it unticked.
let hiddenMonitorName = '';
let rowsBeforeHide = 0;

When('I hide the first monitor row on the timeline', async ({ page }) => {
  if (!hasTimelineEvents) return;
  const labels = page.getByTestId('timeline-monitor-labels');
  const rows = labels.locator(':scope > div');
  rowsBeforeHide = await rows.count();
  if (rowsBeforeHide < 2) {
    log.info('E2E: Fewer than two monitor rows, hide steps will be skipped', { component: 'e2e' });
    return;
  }
  hiddenMonitorName = (await rows.first().getAttribute('title')) ?? '';
  await rows.first().locator('[data-testid^="timeline-row-hide-"]').click();
});

Then('that monitor should no longer have a timeline row', async ({ page }) => {
  if (!hasTimelineEvents || rowsBeforeHide < 2) return;
  const labels = page.getByTestId('timeline-monitor-labels');
  // Immediate: the page drops the row from what is loaded, so this does not
  // wait for the refetch; the collapse animation takes TIMELINE.rowCollapseMs.
  await expect(labels.locator(`:scope > div[title="${hiddenMonitorName}"]`)).toHaveCount(0, { timeout: 1000 });
  await expect(labels.locator(':scope > div')).toHaveCount(rowsBeforeHide - 1);
});

Then('the timeline monitor filter should leave out that monitor', async ({ page }) => {
  if (!hasTimelineEvents || rowsBeforeHide < 2) return;
  await ensureTimelineFiltersOpen(page);
  await page.getByTestId('timeline-monitor-filter').click();
  const escaped = hiddenMonitorName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const row = page.getByRole('checkbox', { name: new RegExp(escaped) });
  await expect(row).toHaveAttribute('data-state', 'unchecked');
});

When('I untick All in the timeline monitor filter', async ({ page }) => {
  if (!hasTimelineEvents) return;
  await ensureTimelineFiltersOpen(page);
  await page.getByTestId('timeline-monitor-filter').click();
  const all = page.getByRole('checkbox', { name: 'All' });
  await expect(all).toHaveAttribute('data-state', 'checked');
  await all.click();
  await expect(all).toHaveAttribute('data-state', 'unchecked');
  await page.keyboard.press('Escape');
});

Then('the timeline should show no events', async ({ page }) => {
  if (!hasTimelineEvents) return;
  await expect(page.getByTestId('timeline-empty-state')).toBeVisible({ timeout: testConfig.timeouts.pageLoad });
  await expect(page.getByTestId('timeline-content')).toHaveCount(0);
});
