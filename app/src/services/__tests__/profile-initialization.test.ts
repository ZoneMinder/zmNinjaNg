/**
 * handleProfileRehydration used to fall into the "profile not found" ERROR
 * branch for an aggregate id (profiles.find never matches one), which also
 * skipped bootstrap for every real profile with no indication why. Refs #337:
 * a virtual profile now short-circuits to a plain initialized state with an
 * INFO log, same as the no-profile case.
 *
 * The ALL_PROFILES_ID sentinel is the other half: it is retired from the UI,
 * so a persisted one is pre-retirement state that has to be migrated away
 * rather than restored - nothing can switch back into it.
 */
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';

vi.mock('../../api/store-gates', () => import('../../tests/fake-store-gates'));
vi.mock('../../lib/security/secureStorage', () => import('../../tests/fake-secure-storage'));

import { handleProfileRehydration } from '../profile-initialization';
import { ALL_PROFILES_ID, asProfileId, mintVirtualProfileId } from '../../api/types';
import { useSettingsStore } from '../../stores/settings';
import { useDashboardStore, type DashboardWidget } from '../../stores/dashboard';
import { seedProfiles, resetProfileFixture } from '../../tests/profile-fixture';
import { resetFakeStoreGates } from '../../tests/fake-store-gates';

const logSpy = vi.fn();

// The real auth store (pulled in by seedProfiles/resetProfileFixture, and by
// this module's own clearStaleState on Case 4) logs through log.auth on its
// own housekeeping; stub it too so seeding/logout doesn't crash on an
// undefined method, alongside profileService which the SUT itself calls.
vi.mock('../../lib/logger', () => ({
  log: { profileService: (...args: unknown[]) => logSpy(...args), auth: vi.fn() },
  LogLevel: { DEBUG: 0, INFO: 1, WARN: 2, ERROR: 3, NONE: 4 },
}));

vi.mock('../../stores/query-cache', () => ({
  clearQueryCache: vi.fn(),
}));

// The real-profile arm below is only here to prove it writes nothing; its
// bootstrap would otherwise reach the network.
vi.mock('../profile-bootstrap', () => ({
  performBootstrap: vi.fn().mockResolvedValue(undefined),
}));

const applyTrustSpy = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
vi.mock('../../lib/security/ssl-trust', () => ({
  applyTrustedCertificates: applyTrustSpy,
}));

describe('handleProfileRehydration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    resetProfileFixture();
    resetFakeStoreGates();
    useDashboardStore.setState({ widgets: {}, isEditing: false });
  });

  // I2: this rewrites persisted user state, so it has to be exact - the
  // selection resets, the two buckets only that selection could own go, and
  // nothing else is touched.
  it('resets a persisted All Servers selection to no profile and deletes its buckets', async () => {
    const storeSet = vi.fn();
    const storeGet = vi.fn();
    // Give the ALL bucket something to remove, so a real deletion is observable.
    useSettingsStore.getState().updateProfileSettings(ALL_PROFILES_ID, {});
    const allWidget: DashboardWidget = {
      id: 'w1',
      type: 'events',
      title: 'Recent',
      settings: {},
      layout: { i: 'w1', x: 0, y: 0, w: 1, h: 1 },
    };
    useDashboardStore.setState({ widgets: { [ALL_PROFILES_ID]: [allWidget] } });
    const removeProfileSettingsSpy = vi.spyOn(useSettingsStore.getState(), 'removeProfileSettings');
    const clearDashboardProfileSpy = vi.spyOn(useDashboardStore.getState(), 'clearProfile');

    await handleProfileRehydration(
      {
        profiles: [],
        currentProfileId: ALL_PROFILES_ID,
        isInitialized: false,
        isBootstrapping: false,
        bootstrapStep: null,
        getDecryptedPassword: vi.fn(),
        updateProfile: vi.fn(),
      },
      storeSet,
      storeGet
    );

    expect(storeSet).toHaveBeenCalledWith(expect.objectContaining({ currentProfileId: null }));
    expect(useSettingsStore.getState().profileSettings[ALL_PROFILES_ID]).toBeUndefined();
    expect(useDashboardStore.getState().widgets[ALL_PROFILES_ID]).toBeUndefined();
    expect(clearDashboardProfileSpy).toHaveBeenCalledWith(ALL_PROFILES_ID);
    // Once per rehydrate, not once per store read.
    expect(removeProfileSettingsSpy).toHaveBeenCalledTimes(1);
    expect(clearDashboardProfileSpy).toHaveBeenCalledTimes(1);
    expect(storeSet).toHaveBeenCalledWith(
      expect.objectContaining({ isInitialized: true, isBootstrapping: false })
    );
    expect(logSpy.mock.calls.filter(([, level]) => level === 3)).toEqual([]);
  });

  it('writes nothing for a user who never used All mode (refs #337)', async () => {
    const profile = {
      id: asProfileId('p1'),
      name: 'Home',
      apiUrl: 'http://a',
      portalUrl: 'http://a',
      cgiUrl: 'http://a/cgi-bin',
      isDefault: true,
      createdAt: 1,
    };
    const storeGet = vi.fn(() => ({
      getDecryptedPassword: vi.fn(),
      updateProfile: vi.fn(),
      isBootstrapping: false,
    }));

    // Case 4 (currentProfileId === profile.id) resolves getSession(profile.id)
    // through the real session registry, which needs this profile in the
    // real profile store to find it.
    seedProfiles([profile]);
    const clearDashboardProfileSpy = vi.spyOn(useDashboardStore.getState(), 'clearProfile');

    for (const currentProfileId of [profile.id, mintVirtualProfileId(), null]) {
      await handleProfileRehydration(
        {
          profiles: [profile],
          currentProfileId,
          isInitialized: false,
          isBootstrapping: false,
          bootstrapStep: null,
          getDecryptedPassword: vi.fn(),
          updateProfile: vi.fn(),
        },
        vi.fn(),
        storeGet as never
      );
    }

    expect(useSettingsStore.getState().profileSettings[ALL_PROFILES_ID]).toBeUndefined();
    expect(clearDashboardProfileSpy).not.toHaveBeenCalled();
  });

  it('treats a virtual profile as initialized, skipping bootstrap, with no ERROR (refs #337)', async () => {
    // A virtual id matches no profile either, so without the guard it lands
    // in the "profile not found" ERROR branch, which also skips bootstrap for
    // every real profile with no indication why.
    const storeSet = vi.fn();
    const storeGet = vi.fn();

    await handleProfileRehydration(
      {
        profiles: [],
        currentProfileId: mintVirtualProfileId(),
        isInitialized: false,
        isBootstrapping: false,
        bootstrapStep: null,
        getDecryptedPassword: vi.fn(),
        updateProfile: vi.fn(),
      },
      storeSet,
      storeGet
    );

    expect(storeSet).toHaveBeenCalledWith(
      expect.objectContaining({ isInitialized: true, isBootstrapping: false })
    );
    expect(storeGet).not.toHaveBeenCalled();
    expect(logSpy.mock.calls.filter(([, level]) => level === 3)).toEqual([]);
  });

  // Native TLS trust is global and only a real profile's bootstrap turned it
  // on, so an app that opened on a group refused every self-signed member
  // until the user switched to a real profile.
  it('[A86] turns on native certificate trust when the app opens on a group', async () => {
    await handleProfileRehydration(
      {
        profiles: [],
        currentProfileId: mintVirtualProfileId(),
        isInitialized: false,
        isBootstrapping: false,
        bootstrapStep: null,
        getDecryptedPassword: vi.fn(),
        updateProfile: vi.fn(),
      },
      vi.fn(),
      vi.fn() as never
    );

    expect(applyTrustSpy).toHaveBeenCalledTimes(1);
  });

  it('still logs ERROR for a real unknown-profile id (regression guard)', async () => {
    const storeSet = vi.fn();
    const storeGet = vi.fn();

    await handleProfileRehydration(
      {
        profiles: [],
        currentProfileId: asProfileId('missing-profile'),
        isInitialized: false,
        isBootstrapping: false,
        bootstrapStep: null,
        getDecryptedPassword: vi.fn(),
        updateProfile: vi.fn(),
      },
      storeSet,
      storeGet
    );

    const errorCalls = logSpy.mock.calls.filter(([, level]) => level === 3);
    expect(errorCalls.length).toBeGreaterThan(0);
    expect(storeSet).toHaveBeenCalledWith(
      expect.objectContaining({ isInitialized: true, isBootstrapping: false })
    );
  });
});
