/**
 * The hidden-monitors list says why it could not load, through the shared
 * error path, and announces it (refs #643 P3-8).
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('../../../api/store-gates', () => import('../../../tests/fake-store-gates'));
vi.mock('../../../lib/security/secureStorage', () => import('../../../tests/fake-secure-storage'));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, params?: Record<string, unknown>) => (params ? `${key}:${JSON.stringify(params)}` : key),
  }),
}));
const getMonitors = vi.hoisted(() => vi.fn());
vi.mock('../../../api/monitors', () => ({ getMonitors }));

import { HiddenMonitorsSection } from '../HiddenMonitorsSection';
import { seedProfiles, resetProfileFixture } from '../../../tests/profile-fixture';
import { resetFakeStoreGates } from '../../../tests/fake-store-gates';
import { useSettingsStore } from '../../../stores/settings';

function renderSection() {
  const [profile] = seedProfiles(['p1'], { current: 'p1' });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <HiddenMonitorsSection
        settings={useSettingsStore.getState().getProfileSettings('p1')}
        currentProfile={profile}
        updateSettings={vi.fn()}
      />
    </QueryClientProvider>
  );
}

describe('HiddenMonitorsSection error state', () => {
  afterEach(() => {
    resetProfileFixture();
    resetFakeStoreGates();
  });

  it('[A51] shows the auth message for a 401, as an alert', async () => {
    getMonitors.mockRejectedValue(Object.assign(new Error('Unauthorized'), { status: 401 }));
    renderSection();

    expect((await screen.findByRole('alert')).textContent).toBe('common.auth_required');
  });

  it('[A51] names the host it could not reach', async () => {
    getMonitors.mockRejectedValue(Object.assign(new Error('Network Error'), { host: 'zm.local' }));
    renderSection();

    expect((await screen.findByRole('alert')).textContent).toBe('common.cannot_reach_host:{"host":"zm.local"}');
  });
});
