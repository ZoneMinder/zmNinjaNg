/**
 * The alarm switch forces an alarm on a real camera, so the hook's own
 * logic is tested here against the real stores and session registry, with
 * only the HTTP client scripted (tests/profile-fixture).
 */
import { describe, expect, it, vi, afterEach, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import { toast } from 'sonner';

vi.mock('../../../api/store-gates', () => import('../../../tests/fake-store-gates'));
vi.mock('../../../lib/security/secureStorage', () => import('../../../tests/fake-secure-storage'));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { useAlarmControl } from '../useAlarmControl';
import { useModeControl } from '../useModeControl';
import { seedProfiles, resetProfileFixture, fakeApiClient, asProfileId } from '../../../tests/profile-fixture';
import { installApiClient, resetFakeStoreGates } from '../../../tests/fake-store-gates';

function wrapper({ children }: { children: React.ReactNode }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return React.createElement(QueryClientProvider, { client: queryClient }, children);
}

/** A camera whose alarm state the on/off commands change, unless refused. */
function camera(opts: { refuse?: boolean } = {}) {
  let state = '0';
  const command = (next: string) => () => {
    if (opts.refuse) return { status: 'false', error: 'Permission denied', code: 403 };
    state = next;
    return { status: next };
  };
  return fakeApiClient({
    'command:status': () => ({ status: state }),
    'command:on': command('2'),
    'command:off': command('0'),
  });
}

const commandsSent = (client: ReturnType<typeof camera>) =>
  client.calls.map((c) => c.url).filter((u) => /command:(on|off)/.test(u));

describe('useAlarmControl', () => {
  beforeEach(() => vi.mocked(toast.success).mockClear());
  beforeEach(() => vi.mocked(toast.error).mockClear());
  afterEach(() => {
    resetProfileFixture();
    resetFakeStoreGates();
  });

  it('[A66] arms the monitor and shows it armed', async () => {
    seedProfiles(['a']);
    const client = camera();
    installApiClient(asProfileId('a'), client);
    const { result } = renderHook(() => useAlarmControl({ monitorId: '7' }), { wrapper });
    await waitFor(() => expect(result.current.hasAlarmStatus).toBe(true));
    expect(result.current.displayAlarmArmed).toBe(false);

    await act(() => result.current.handleAlarmToggle(true));

    expect(commandsSent(client)).toEqual(['/monitors/alarm/id:7/command:on.json']);
    expect(result.current.isAlarmArmed).toBe(true);
    expect(result.current.displayAlarmArmed).toBe(true);
    expect(toast.success).toHaveBeenCalledWith('monitor_detail.alarm_armed_toast');
  });

  it('[A66] rolls the switch back when the server refuses', async () => {
    seedProfiles(['a']);
    const client = camera({ refuse: true });
    installApiClient(asProfileId('a'), client);
    const { result } = renderHook(() => useAlarmControl({ monitorId: '7' }), { wrapper });
    await waitFor(() => expect(result.current.hasAlarmStatus).toBe(true));

    await act(() => result.current.handleAlarmToggle(true));

    expect(commandsSent(client)).toEqual(['/monitors/alarm/id:7/command:on.json']);
    expect(result.current.displayAlarmArmed).toBe(false);
    expect(result.current.alarmStatusLabel).toBe('monitor_detail.alarm_disarmed');
    expect(toast.error).toHaveBeenCalledWith('monitor_detail.alarm_failed');
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('[A66] sends the command through the owning profile, not the current one', async () => {
    seedProfiles(['home', 'shed'], { current: 'home' });
    const home = camera();
    const shed = camera();
    installApiClient(asProfileId('home'), home);
    installApiClient(asProfileId('shed'), shed);
    const { result } = renderHook(
      () => useAlarmControl({ monitorId: '7', profileId: asProfileId('shed') }),
      { wrapper }
    );
    await waitFor(() => expect(result.current.hasAlarmStatus).toBe(true));

    await act(() => result.current.handleAlarmToggle(true));

    expect(commandsSent(shed)).toEqual(['/monitors/alarm/id:7/command:on.json']);
    expect(home.calls).toEqual([]);
  });
});

describe('useModeControl', () => {
  beforeEach(() => vi.mocked(toast.error).mockClear());
  afterEach(() => {
    resetProfileFixture();
    resetFakeStoreGates();
  });

  it('[A66] reports a failed mode change and does not refresh', async () => {
    seedProfiles(['a']);
    const client = fakeApiClient({
      '/monitors/7.json': () => {
        throw Object.assign(new Error('Forbidden'), { status: 403 });
      },
    });
    installApiClient(asProfileId('a'), client);
    const onSuccess = vi.fn(async () => undefined);
    const { result } = renderHook(
      () => useModeControl({ monitorId: '7', currentFunction: 'Monitor', onSuccess }),
      { wrapper }
    );

    await act(() => result.current.handleModeChange('Modect'));

    expect(client.calls.filter((c) => c.url.startsWith('/monitors')).map((c) => [c.method, c.url]))
      .toEqual([['POST', '/monitors/7.json']]);
    expect(onSuccess).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith('monitor_detail.mode_failed');
    expect(result.current.isModeUpdating).toBe(false);
  });
});
