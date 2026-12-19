import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../api/store-gates', () => import('../../tests/fake-store-gates'));
vi.mock('../../lib/security/secureStorage', () => import('../../tests/fake-secure-storage'));

import { useProfileStore } from '../profile';
import { useAuthStore } from '../auth';
import { makeProfile, resetProfileFixture, seedProfiles } from '../../tests/profile-fixture';
import { STORAGE_KEYS } from '../../lib/zmninja-ng-constants';

const rawProfiles = () => localStorage.getItem(STORAGE_KEYS.profilesStore) ?? '';

describe('profile store persistence of refresh tokens', () => {
  afterEach(() => {
    resetProfileFixture();
    localStorage.clear();
  });

  it('[A1] does not write the current profile refresh token into the saved profiles', async () => {
    seedProfiles(['home'], { current: 'home' });
    useAuthStore.getState().setTokens(makeProfile('home').id, {
      access_token: 'access-new',
      access_token_expires: 3600,
      refresh_token: 'refresh-new-secret',
      refresh_token_expires: 86400,
    });
    await vi.waitFor(() => expect(rawProfiles()).toContain('home.test'));
    await new Promise((r) => setTimeout(r, 0));

    expect(rawProfiles()).not.toContain('refresh-new-secret');
    expect(rawProfiles()).not.toContain('refresh-home');
  });

  it('[A2] removes a refresh token left in saved profiles by an older version on rehydrate', async () => {
    const legacy = { ...makeProfile('home'), refreshToken: 'legacy-refresh-secret' };
    localStorage.setItem(
      STORAGE_KEYS.profilesStore,
      JSON.stringify({ state: { profiles: [legacy], currentProfileId: null }, version: 0 }),
    );

    await useProfileStore.persist.rehydrate();

    await vi.waitFor(() => expect(rawProfiles()).not.toContain('legacy-refresh-secret'));
    expect(useProfileStore.getState().profiles.map((p) => p.id)).toEqual(['home']);
    expect(JSON.stringify(useProfileStore.getState().profiles)).not.toContain('legacy-refresh-secret');
  });
});
