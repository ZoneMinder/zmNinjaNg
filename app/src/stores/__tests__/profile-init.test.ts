import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '../../lib/zmninja-ng-constants';

const mockLogin = vi.fn().mockResolvedValue(undefined);
const mockLogout = vi.fn();
const mockSubscribe = vi.fn();
const getServerTimeZone = vi.fn();
const fetchZmsPath = vi.fn();

vi.mock('../auth', () => ({
  useAuthStore: {
    getState: vi.fn(() => ({
      accessToken: 'access-token',
      refreshToken: null,
      login: mockLogin,
      logout: mockLogout,
    })),
    subscribe: mockSubscribe,
  },
  getAuthSlice: vi.fn(() => ({ accessToken: 'access-token' })),
  registerAuthClientResolver: vi.fn(),
}));

vi.mock('../../api/time', () => ({
  getServerTimeZone,
}));

vi.mock('../../api/auth', () => ({
  fetchZmsPath,
}));

vi.mock('../../api/store-gates', () => ({
  createStoreApiClient: vi.fn(() => ({})),
  resetAuthGates: vi.fn(),
}));

vi.mock('../../lib/security/secureStorage', () => ({
  getSecureValue: vi.fn(async () => 'password'),
  setSecureValue: vi.fn(),
  removeSecureValue: vi.fn(),
}));

vi.mock('../../lib/logger', () => ({
  log: {
    profile: vi.fn(),
    profileService: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
  LogLevel: {
    DEBUG: 0,
    INFO: 1,
    WARN: 2,
    ERROR: 3,
    NONE: 4,
  },
}));

vi.mock('../query-cache', () => ({
  clearQueryCache: vi.fn(),
}));

describe('Profile Store Initialization', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('marks initialization complete when no profile exists', async () => {
    localStorage.setItem(
      'zmng-profiles',
      JSON.stringify({
        state: {
          profiles: [],
          currentProfileId: null,
          isInitialized: false,
          isBootstrapping: false,
        },
        version: 0,
      })
    );

    vi.resetModules();
    const { useProfileStore } = await import('../profile');
    await useProfileStore.persist.rehydrate();
    await Promise.resolve();
    vi.advanceTimersByTime(0);

    const state = useProfileStore.getState();
    expect(state.isInitialized).toBe(true);
    expect(state.isBootstrapping).toBe(false);
  });

});

describe('Profile store persistence', () => {
  const profile = {
    id: 'p1', name: 'Home', apiUrl: 'http://a', portalUrl: 'http://a',
    cgiUrl: 'http://a/cgi-bin', isDefault: true, createdAt: 1,
  };

  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
    // Rehydration never finishes, so the flags seen are what the persisted
    // blob alone produced, before bootstrap could set them.
    vi.doMock('../../services/profile-initialization', () => ({
      handleProfileRehydration: vi.fn(() => new Promise(() => {})),
    }));
  });

  afterEach(() => {
    vi.doUnmock('../../services/profile-initialization');
  });

  it('[A6] ignores init flags in an old persisted blob, so a warm start begins uninitialized', async () => {
    localStorage.setItem(
      STORAGE_KEYS.profilesStore,
      JSON.stringify({
        state: {
          profiles: [profile],
          currentProfileId: 'p1',
          isInitialized: true,
          isBootstrapping: true,
          bootstrapStep: 'auth',
        },
        version: 0,
      })
    );

    const { useProfileStore } = await import('../profile');
    const state = useProfileStore.getState();

    expect(state.currentProfileId).toBe('p1');
    expect(state.isInitialized).toBe(false);
    expect(state.isBootstrapping).toBe(false);
    expect(state.bootstrapStep).toBeNull();
  });

  it('[A6] never writes init flags to the persisted blob', async () => {
    const { useProfileStore } = await import('../profile');
    const { asProfileId } = await import('../../api/types');

    useProfileStore.setState({
      profiles: [{ ...profile, id: asProfileId('p1') }],
      currentProfileId: asProfileId('p1'),
      isInitialized: true,
      isBootstrapping: true,
      bootstrapStep: 'auth',
    });

    const stored = JSON.parse(localStorage.getItem(STORAGE_KEYS.profilesStore) ?? '{}').state;
    expect(stored.currentProfileId).toBe('p1');
    expect(stored).not.toHaveProperty('isInitialized');
    expect(stored).not.toHaveProperty('isBootstrapping');
    expect(stored).not.toHaveProperty('bootstrapStep');
  });
});
