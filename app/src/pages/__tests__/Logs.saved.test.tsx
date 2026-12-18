/**
 * The Logs page App tab against the real saved-log store, on fake-indexeddb
 * (refs #627): a range queries the database, Load more pages through it, the
 * empty state names the oldest saved entry, Save exports the whole range, and
 * Clear empties both the database and the memory buffer.
 */
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Logs from '../Logs';
import { seedProfiles, resetProfileFixture, asProfileId } from '../../tests/profile-fixture';
import { resetFakeStoreGates } from '../../tests/fake-store-gates';
import { useSettingsStore } from '../../stores/settings';
import { useLogStore, type LogEntry } from '../../stores/logs';
import { useLogSettingsStore } from '../../stores/logSettings';
import { getLogFile, __resetLogFileForTests } from '../../lib/log-file';
import { LOG_STORE, LOGGING } from '../../lib/zmninja-ng-constants';
import { formatLocalDateTimeSeconds } from '../../lib/time';
import { formatAppDateTime } from '../../lib/format-date-time';

vi.mock('../../api/store-gates', () => import('../../tests/fake-store-gates'));
vi.mock('../../lib/security/secureStorage', () => import('../../tests/fake-secure-storage'));

// The page's own logger calls would land in the stores under test.
vi.mock('../../lib/logger', () => ({
  logger: { getLevel: () => 1, setLevel: vi.fn() },
  log: new Proxy({}, { get: () => vi.fn() }),
  LogLevel: { DEBUG: 1, INFO: 2, WARN: 3, ERROR: 4, NONE: 5 },
}));

vi.mock('../../api/logs', () => ({
  getZMLogs: vi.fn().mockResolvedValue({ logs: [] }),
  getZMLogLevel: () => 'INFO',
  getUniqueZMComponents: () => [],
}));


vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => (opts ? `${key} ${Object.values(opts).join(' ')}` : key),
  }),
}));

const MINUTE = 60_000;
const BASE = Date.parse('2023-06-01T00:00:00Z');
const entry = (i: number): LogEntry => ({
  id: `e${i}`,
  timestamp: new Date(BASE + i * MINUTE).toISOString(),
  rawTimestamp: BASE + i * MINUTE,
  level: 'INFO',
  message: `saved entry ${i}`,
});
const range = (count: number) => Array.from({ length: count }, (_, i) => entry(i));

const local = (ms: number) => formatLocalDateTimeSeconds(new Date(ms));
const setRange = async (user: ReturnType<typeof userEvent.setup>, startMs: number, endMs: number) => {
  await user.click(screen.getByTestId('logs-range-trigger'));
  fireEvent.change(screen.getByTestId('logs-range-start'), { target: { value: local(startMs) } });
  fireEvent.change(screen.getByTestId('logs-range-end'), { target: { value: local(endMs) } });
  fireEvent.blur(screen.getByTestId('logs-range-end'));
};
// The header's notification badge links into the router.
const renderLogs = () => render(<MemoryRouter><Logs /></MemoryRouter>);
const rows = () => screen.queryAllByTestId('log-entry');

async function save(entries: LogEntry[], memory: LogEntry[] = []) {
  await getLogFile().initialize();
  await getLogFile().importEntries(entries);
  // The memory buffer is newest first.
  useLogStore.setState({ logs: memory });
}

describe('Logs page with saved logs', () => {
  beforeEach(() => {
    globalThis.indexedDB = new IDBFactory();
    __resetLogFileForTests();
    useLogSettingsStore.setState({ maxEntries: LOG_STORE.defaultEntries });
    seedProfiles(['profile-1']);
  });

  afterEach(() => {
    resetProfileFixture();
    resetFakeStoreGates();
  });

  it('a range lists saved entries older than the memory buffer', async () => {
    await save([entry(0), entry(100)], [{ ...entry(5000), message: 'in memory' }]);
    const user = userEvent.setup();
    renderLogs();

    await setRange(user, BASE - MINUTE, BASE + MINUTE);

    expect(await screen.findByText('saved entry 0')).toBeTruthy();
    expect(screen.queryByText('saved entry 100')).toBeNull();
    expect(screen.queryByText('in memory')).toBeNull();
  });

  it('includes entries logged but not yet written', async () => {
    await save([]);
    getLogFile().append(entry(1));
    const user = userEvent.setup();
    renderLogs();

    await setRange(user, BASE, BASE + MINUTE);

    expect(await screen.findByText('saved entry 1')).toBeTruthy();
  });

  it('Load more pages through a range, newest first', async () => {
    await save(range(LOG_STORE.pageSize + 1));
    const user = userEvent.setup();
    renderLogs();

    await setRange(user, BASE, BASE + LOG_STORE.pageSize * MINUTE);
    await waitFor(() => expect(rows()).toHaveLength(LOG_STORE.pageSize));
    expect(rows()[0].textContent).toContain(`saved entry ${LOG_STORE.pageSize}`);

    await user.click(screen.getByTestId('logs-load-more'));

    await waitFor(() => expect(rows()).toHaveLength(LOG_STORE.pageSize + 1));
    expect(rows().at(-1)!.textContent).toContain('saved entry 0');
    expect(screen.queryByTestId('logs-load-more')).toBeNull();
  });

  it('Load more with no range continues past the memory buffer into saved entries', async () => {
    const all = range(LOGGING.maxLogEntries + 10);
    await save(all, all.slice(10).reverse());
    const user = userEvent.setup();
    renderLogs();
    expect(rows()).toHaveLength(LOGGING.maxLogEntries);
    expect(screen.queryByTestId('logs-load-more')).not.toBeNull();

    await user.click(screen.getByTestId('logs-load-more'));

    // 1010 rows can take several seconds to render under a loaded parallel run.
    await waitFor(() => expect(rows()).toHaveLength(LOGGING.maxLogEntries + 10), { timeout: 15000 });
    expect(rows().at(-1)!.textContent).toContain('saved entry 0');
  }, 20000);

  it('offers no Load more when the memory buffer holds every entry', async () => {
    await save(range(3), range(3).reverse());
    renderLogs();

    expect(rows()).toHaveLength(3);
    expect(screen.queryByTestId('logs-load-more')).toBeNull();
  });

  it('names the oldest saved entry when a range matches nothing', async () => {
    await save([entry(7), entry(9)]);
    const user = userEvent.setup();
    renderLogs();

    await setRange(user, BASE - 10 * MINUTE, BASE - MINUTE);

    const empty = await screen.findByTestId('logs-empty-state');
    const settings = useSettingsStore.getState().getProfileSettings(asProfileId('profile-1'));
    await waitFor(() => expect(empty.textContent).toContain(`logs.range_empty ${formatAppDateTime(new Date(entry(7).rawTimestamp!), settings)}`));
  });

  it('Save exports every saved entry in the range, not just the listed page', async () => {
    await save(range(LOG_STORE.pageSize + 1));
    const blobs: Blob[] = [];
    URL.createObjectURL = vi.fn((blob: Blob) => { blobs.push(blob); return 'blob:logs'; });
    URL.revokeObjectURL = vi.fn();
    const user = userEvent.setup();
    renderLogs();
    await setRange(user, BASE, BASE + LOG_STORE.pageSize * MINUTE);
    await waitFor(() => expect(rows()).toHaveLength(LOG_STORE.pageSize));

    await user.click(screen.getByTestId('logs-save-button'));

    await waitFor(() => expect(blobs).toHaveLength(1));
    // jsdom's Blob has no text().
    const text = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsText(blobs[0]);
    });
    expect(text.match(/saved entry \d+/g)).toHaveLength(LOG_STORE.pageSize + 1);
  });

  it('Save applies the component filter to the saved entries it exports', async () => {
    const tagged = (i: number, component: string): LogEntry => ({ ...entry(i), message: `${component} entry ${i}`, context: { component } });
    await save([tagged(0, 'Auth'), tagged(1, 'Monitor'), tagged(2, 'Auth')]);
    const blobs: Blob[] = [];
    URL.createObjectURL = vi.fn((blob: Blob) => { blobs.push(blob); return 'blob:logs'; });
    URL.revokeObjectURL = vi.fn();
    const user = userEvent.setup();
    renderLogs();
    await setRange(user, BASE, BASE + 2 * MINUTE);
    await waitFor(() => expect(rows()).toHaveLength(3));
    await user.click(screen.getByTestId('log-component-filter-trigger'));
    await user.click(screen.getByTestId('log-component-filter-checkbox-auth'));
    await waitFor(() => expect(rows()).toHaveLength(2));

    await user.click(screen.getByTestId('logs-save-button'));

    await waitFor(() => expect(blobs).toHaveLength(1));
    const text = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsText(blobs[0]);
    });
    expect(text.match(/\w+ entry \d+/g)).toEqual(['Auth entry 2', 'Auth entry 0']);
  });

  it('shows how many entries are saved and the device cap', async () => {
    useLogSettingsStore.setState({ maxEntries: 5000 });
    await save(range(2), [entry(1)]);
    renderLogs();

    await waitFor(() => expect(screen.getByTestId('logs-status-line').textContent).toBe(
      `logs.entries_count 2 ${(5000).toLocaleString()}`,
    ));
  });

  it('Clear empties the saved entries and the memory buffer', async () => {
    await save(range(2), range(2).reverse());
    const user = userEvent.setup();
    renderLogs();

    await user.click(screen.getByTestId('logs-clear-button'));
    await user.click(screen.getByTestId('logs-clear-confirm'));

    await waitFor(async () => expect(await getLogFile().count()).toBe(0));
    expect(useLogStore.getState().logs).toEqual([]);
  });
});
