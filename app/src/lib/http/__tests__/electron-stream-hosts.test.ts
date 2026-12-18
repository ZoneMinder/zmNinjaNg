import { afterEach, describe, expect, it, vi } from 'vitest';
import { Platform } from '../../platform';
import { makeProfile, resetProfileFixture, seedProfiles } from '../../../tests/profile-fixture';
import { useProfileStore } from '../../../stores/profile';
import { installElectronStreamHostSync } from '../electron-stream-hosts';

vi.mock('../../../api/store-gates', () => import('../../../tests/fake-store-gates'));
vi.mock('../../security/secureStorage', () => import('../../../tests/fake-secure-storage'));

describe('installElectronStreamHostSync', () => {
  afterEach(() => {
    resetProfileFixture();
    delete window.electronConnections;
    vi.restoreAllMocks();
  });

  it('[A54] sends the saved server hosts to main, and again when the profiles change', async () => {
    vi.spyOn(Platform, 'isElectron', 'get').mockReturnValue(true);
    const setStreamHosts = vi.fn().mockResolvedValue(true);
    window.electronConnections = { setStreamHosts };
    seedProfiles([
      makeProfile('home', { portalUrl: 'https://ZM.example.com/zm', cgiUrl: 'https://zm.example.com:8443/cgi-bin' }),
      makeProfile('v6', { portalUrl: 'http://[::1]/zm', apiUrl: 'http://[::1]/zm/api', cgiUrl: 'http://[::1]/cgi' }),
    ]);

    await installElectronStreamHostSync();
    expect(setStreamHosts).toHaveBeenLastCalledWith(['home.test', 'zm.example.com']);

    useProfileStore.setState({ profiles: [...useProfileStore.getState().profiles, makeProfile('shed')] });
    expect(setStreamHosts).toHaveBeenLastCalledWith(['home.test', 'shed.test', 'zm.example.com']);
    expect(setStreamHosts).toHaveBeenCalledTimes(2);
  });
});
