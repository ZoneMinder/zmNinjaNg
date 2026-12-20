import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import Logs from '../Logs';
import { seedProfiles, resetProfileFixture, asProfileId } from '../../tests/profile-fixture';
import { resetFakeStoreGates } from '../../tests/fake-store-gates';
import { useSettingsStore } from '../../stores/settings';
import { getZMLogs } from '../../api/logs';
import { formatLocalDateTimeSeconds } from '../../lib/time';
import { formatAppDateTime } from '../../lib/format-date-time';

vi.mock('../../api/store-gates', () => import('../../tests/fake-store-gates'));
vi.mock('../../lib/security/secureStorage', () => import('../../tests/fake-secure-storage'));

// Real Radix Select needs pointer capture jsdom doesn't implement; mock it to
// plain buttons like Logs.allmode.test.tsx and Settings.test.tsx do, so the
// level picker is directly clickable.
const SelectContext = createContext<{ onValueChange?: (value: string) => void }>({});
vi.mock('../../components/ui/select', () => ({
  Select: ({ children, onValueChange }: { children: ReactNode; onValueChange?: (value: string) => void }) => (
    <SelectContext.Provider value={{ onValueChange }}>{children}</SelectContext.Provider>
  ),
  SelectTrigger: ({ children, ...props }: { children: ReactNode }) => (
    <button type="button" {...props}>{children}</button>
  ),
  SelectValue: ({ placeholder }: { placeholder: string }) => <span>{placeholder}</span>,
  SelectContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  SelectItem: ({ children, value, ...props }: { children: ReactNode; value: string }) => {
    const ctx = useContext(SelectContext);
    return (
      <button type="button" {...props} onClick={() => ctx.onValueChange?.(value)}>
        {children}
      </button>
    );
  },
}));

const clearLogs = vi.fn();
const logs = [
  {
    id: 'log-1',
    timestamp: '2024-01-01T00:00:00Z',
    level: 'INFO',
    message: 'Auth log',
    context: { component: 'Auth' },
  },
  {
    id: 'log-2',
    timestamp: '2024-01-01T00:00:01Z',
    level: 'WARN',
    message: 'API log',
    context: { component: 'API' },
  },
  {
    id: 'log-3',
    timestamp: '2024-01-01T00:00:02Z',
    level: 'ERROR',
    message: 'Unassigned log',
  },
];

vi.mock('../../stores/logs', () => ({
  useLogStore: (selector: (state: { logs: any[]; clearLogs: typeof clearLogs }) => unknown) =>
    selector({
      logs,
      clearLogs,
    }),
}));

vi.mock('../../lib/logger', () => ({
  logger: {
    getLevel: () => 1,
    setLevel: vi.fn(),
  },
  // A Proxy rather than a fixed set of names: seeding the real profile/auth
  // stores now exercises whichever component logger they call
  // (log.profileService, log.auth, ...), not just the log.server this page uses.
  log: new Proxy({}, { get: () => vi.fn() }),
  LogLevel: {
    DEBUG: 1,
    INFO: 2,
    WARN: 3,
    ERROR: 4,
    NONE: 5,
  },
}));

// One ZoneMinder server log line of the shape zmc writes: the ffmpeg command
// with the camera credential in it (refs #307).
vi.mock('../../api/logs', () => ({
  getZMLogs: vi.fn().mockResolvedValue({
    logs: [
      {
        Log: {
          Id: 1,
          TimeKey: '1700000000.0',
          Component: 'zmc_m1',
          Level: 0,
          Message: "Starting capture: ffmpeg -i rtsp://admin:S3cret@cam.lan:554/h264",
          File: 'zmc.cpp',
          Line: '42',
          Pid: '123',
        },
      },
    ],
  }),
  getZMLogLevel: () => 'INFO',
  getUniqueZMComponents: () => ['zmc_m1'],
}));

vi.mock('../../hooks/use-toast', () => ({
  useToast: () => ({
    toast: vi.fn(),
  }),
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => false,
  },
}));

vi.mock('@capacitor/share', () => ({
  Share: {
    share: vi.fn(),
  },
}));

vi.mock('../../lib/version', () => ({
  getAppVersion: () => '1.0.0',
}));

vi.mock('../../components/NotificationBadge', () => ({
  NotificationBadge: () => null,
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: { date?: string }) => (opts?.date ? `${key} ${opts.date}` : key),
  }),
}));

// The saved log as it is when IndexedDB can't open: only the memory buffer
// is listed. Logs.saved.test.tsx covers the page against a real database.
const mockClear = vi.fn().mockResolvedValue(undefined);
vi.mock('../../lib/log-file', () => ({
  getLogFile: () => ({
    available: false,
    clear: mockClear,
    flush: vi.fn().mockResolvedValue(undefined),
    append: vi.fn(),
    query: vi.fn().mockResolvedValue({ entries: [], next: null }),
    oldest: vi.fn().mockResolvedValue(undefined),
    count: vi.fn().mockResolvedValue(0),
    initialize: vi.fn().mockResolvedValue(undefined),
  }),
}));

describe('Logs Page', () => {
  beforeEach(() => {
    seedProfiles(['profile-1']);
  });

  afterEach(() => {
    resetProfileFixture();
    resetFakeStoreGates();
  });

  it('renders log entries and clears logs', async () => {
    const user = userEvent.setup();
    render(<Logs />);

    expect(screen.getAllByTestId('log-entry')).toHaveLength(3);

    await user.click(screen.getByTestId('logs-clear-button'));
    await user.click(screen.getByTestId('logs-clear-confirm'));
    expect(clearLogs).toHaveBeenCalled();
    expect(mockClear).toHaveBeenCalled();
  });

  it('[A4] labels the app log source from a locale key', () => {
    render(<Logs />);

    expect(screen.getByTestId('log-source-zmng')).toHaveTextContent(/^logs\.source_app$/);
  });

  it('says saved logs are unavailable when the log database could not open', async () => {
    render(<Logs />);
    await waitFor(() => expect(screen.getByTestId('logs-status-line').textContent).toBe('logs.storage_unavailable'));
  });

  it('filters logs by component', async () => {
    const user = userEvent.setup();
    render(<Logs />);

    await user.click(screen.getByTestId('log-component-filter-trigger'));
    await user.click(screen.getByTestId('log-component-filter-checkbox-auth'));

    expect(screen.getAllByTestId('log-entry')).toHaveLength(1);
  });

  it('redacts the camera credential in a ZoneMinder server log line', async () => {
    const user = userEvent.setup();
    render(<Logs />);

    await user.click(screen.getByTestId('log-source-server'));

    const entry = await screen.findByText(/Starting capture/);
    expect(entry.textContent).not.toContain('S3cret');
    expect(entry.textContent).toContain('cam.lan');
  });

  it('keeps the toolbar level control, which clears overrides, and has no log settings strip (refs #536)', () => {
    useSettingsStore.getState().updateProfileSettings(asProfileId('profile-1'), { componentLogLevels: { Auth: 1 } });
    render(<Logs />);

    expect(screen.queryByTestId('logs-log-settings')).toBeNull();
    expect(screen.queryByTestId('settings-log-redaction-switch')).toBeNull();

    fireEvent.click(screen.getByTestId('log-level-option-ERROR'));
    const stored = useSettingsStore.getState().getProfileSettings(asProfileId('profile-1'));
    expect(stored.logLevel).toBe(4);
    expect(stored.componentLogLevels).toEqual({});
  });

  describe('date and time range (refs #627)', () => {
    // The fixture entries are one second apart from 2024-01-01T00:00:00Z.
    const local = (iso: string) => formatLocalDateTimeSeconds(new Date(iso));

    const shown = (iso: string) =>
      formatAppDateTime(new Date(iso), useSettingsStore.getState().getProfileSettings(asProfileId('profile-1')));

    const setRange = async (user: ReturnType<typeof userEvent.setup>, start: string, end: string) => {
      await user.click(screen.getByTestId('logs-range-trigger'));
      if (start) fireEvent.change(screen.getByTestId('logs-range-start'), { target: { value: local(start) } });
      if (end) fireEvent.change(screen.getByTestId('logs-range-end'), { target: { value: local(end) } });
      fireEvent.blur(screen.getByTestId('logs-range-end'));
    };

    it('narrows app logs to the range', async () => {
      const user = userEvent.setup();
      render(<Logs />);

      await setRange(user, '2024-01-01T00:00:01Z', '2024-01-01T00:00:01Z');

      expect(screen.getAllByTestId('log-entry')).toHaveLength(1);
      expect(screen.getByText('API log')).toBeTruthy();
    });

    // ZoneMinder's /logs API ignores filter segments, so the ZM tab has no
    // range and always shows the newest rows.
    it('offers no range on the ZM tab and fetches the newest rows unfiltered', async () => {
      const user = userEvent.setup();
      render(<Logs />);
      await setRange(user, '2024-01-01T00:00:01Z', '2024-01-01T00:00:01Z');
      await user.click(screen.getByTestId('log-source-server'));

      expect(screen.queryByTestId('logs-range-trigger')).toBeNull();
      expect(vi.mocked(getZMLogs).mock.calls.at(-1)![1]).toEqual({ limit: 100 });
    });

    // /logs returns 100 rows a page; Load more asks for the next page and
    // appends it, while the server says there is one.
    it('loads the next page of ZM logs and appends it', async () => {
      const row = (Id: number, Message: string) => ({
        Log: { Id, TimeKey: String(1700000000 - Id), Component: 'zmc_m1', Level: 0, Message, File: 'zmc.cpp', Line: '1', Pid: '1' },
      });
      const page = (logs: unknown[], nextPage: boolean) =>
        ({ logs, pagination: { page: 1, current: logs.length, count: 2, prevPage: false, nextPage, pageCount: 2, limit: 100 } }) as never;
      vi.mocked(getZMLogs)
        .mockResolvedValueOnce(page([row(1, 'newest row')], true))
        .mockResolvedValueOnce(page([row(2, 'older row')], false));
      const user = userEvent.setup();
      render(<Logs />);
      await user.click(screen.getByTestId('log-source-server'));
      await screen.findByText('newest row');

      await user.click(screen.getByTestId('logs-load-more'));

      await screen.findByText('older row');
      expect(screen.getByText('newest row')).toBeTruthy();
      expect(vi.mocked(getZMLogs).mock.calls.at(-1)![1]).toEqual({ limit: 100, page: 2 });
      expect(screen.queryByTestId('logs-load-more')).toBeNull();
    });

    // Pages count from the newest row, so rows ZoneMinder writes between
    // clicks shift page 2 back over rows already listed.
    it('does not list a row twice when the next page overlaps the first', async () => {
      const row = (Id: number, Message: string) => ({
        Log: { Id, TimeKey: String(1700000000 - Id), Component: 'zmc_m1', Level: 0, Message, File: 'zmc.cpp', Line: '1', Pid: '1' },
      });
      const page = (logs: unknown[], nextPage: boolean) =>
        ({ logs, pagination: { page: 1, current: logs.length, count: 3, prevPage: false, nextPage, pageCount: 2, limit: 100 } }) as never;
      vi.mocked(getZMLogs)
        .mockResolvedValueOnce(page([row(1, 'newest row'), row(2, 'middle row')], true))
        .mockResolvedValueOnce(page([row(2, 'middle row'), row(3, 'oldest row')], false));
      const user = userEvent.setup();
      render(<Logs />);
      await user.click(screen.getByTestId('log-source-server'));
      await screen.findByText('newest row');

      await user.click(screen.getByTestId('logs-load-more'));

      await screen.findByText('oldest row');
      expect(screen.getAllByText('middle row')).toHaveLength(1);
    });

    it('explains a start after the end and lists nothing', async () => {
      const user = userEvent.setup();
      render(<Logs />);

      await setRange(user, '2024-01-02T00:00:00Z', '2024-01-01T00:00:00Z');

      expect(screen.queryAllByTestId('log-entry')).toHaveLength(0);
      expect(screen.getByTestId('logs-empty-state').textContent).toContain('logs.range_invalid');
    });

    it('says how far back the in-memory entries go when there is no file', async () => {
      const user = userEvent.setup();
      render(<Logs />);

      await setRange(user, '2022-01-01T00:00:00Z', '2022-01-02T00:00:00Z');

      const empty = screen.getByTestId('logs-empty-state');
      expect(empty.textContent).toContain('logs.range_empty');
      expect(empty.textContent).toContain(shown('2024-01-01T00:00:00Z'));
    });

    it('clears the range', async () => {
      const user = userEvent.setup();
      render(<Logs />);
      await setRange(user, '2024-01-01T00:00:01Z', '2024-01-01T00:00:01Z');

      await user.click(screen.getByTestId('logs-range-clear'));

      expect(screen.getAllByTestId('log-entry')).toHaveLength(3);
    });
  });
});
