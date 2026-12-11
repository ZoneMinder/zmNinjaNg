/**
 * The status line can mount before the log database has opened (the Logs
 * page is the route restored on startup). It must wait for the open instead
 * of reporting saved logs as unavailable (refs #627).
 */
import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

const store = vi.hoisted(() => {
  let open!: () => void;
  const opened = new Promise<void>((r) => { open = r; });
  return {
    available: false,
    open: () => { store.available = true; open(); },
    initialize: () => opened,
    flush: () => Promise.resolve(),
    count: () => Promise.resolve(42),
  };
});
vi.mock('../../../lib/log-file', () => ({ getLogFile: () => store }));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string, o?: { current?: string }) => (o?.current ? `${key} ${o.current}` : key) }),
}));

import { LogsStatusLine } from '../LogsStatusLine';

describe('LogsStatusLine', () => {
  it('waits for the database to open instead of saying it is unavailable', async () => {
    render(<LogsStatusLine cleared={false} />);
    expect(screen.getByTestId('logs-status-line').textContent).not.toContain('logs.storage_unavailable');

    store.open();

    await waitFor(() => expect(screen.getByTestId('logs-status-line').textContent).toBe('logs.entries_count 42'));
  });
});
