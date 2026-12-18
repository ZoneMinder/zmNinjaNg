/**
 * bootstrapSSLTrust with self-signed certificates allowed and no pinned
 * fingerprint fetches the server certificate for the trust prompt. An http
 * portal has no certificate, and the iOS plugin never answered for one, so
 * the fetch held up login. It is skipped unless the portal is https.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { performBootstrap } from '../profile-bootstrap';
import { useSettingsStore } from '../../stores/settings';
import { asProfileId, type Profile } from '../../api/types';

vi.mock('../../lib/logger', () => ({
  log: { profileService: vi.fn(), sslTrust: vi.fn() },
  LogLevel: { DEBUG: 0, INFO: 1, WARN: 2, ERROR: 3, NONE: 4 },
}));
vi.mock('../../lib/platform', () => ({ Platform: { isNative: true, isElectron: false } }));

// The certificate fetch never settles, as the iOS plugin did for http.
const getServerCertFingerprint = vi.fn(() => new Promise(() => {}));
vi.mock('../../plugins/ssl-trust', () => ({
  SSLTrust: {
    enable: vi.fn(async () => {}),
    disable: vi.fn(async () => {}),
    setTrustedFingerprints: vi.fn(async () => {}),
    getServerCertFingerprint: (...args: unknown[]) => getServerCertFingerprint(...(args as [])),
  },
}));

const id = asProfileId('plain-http');
const profile = {
  id,
  name: 'Plain',
  portalUrl: 'http://zm.local/zm',
  apiUrl: 'http://zm.local/zm/api',
  cgiUrl: 'http://zm.local/zm/cgi-bin/nph-zms',
  username: 'admin',
  password: 'stored',
  isDefault: true,
  createdAt: 0,
} as Profile;

afterEach(() => {
  vi.clearAllMocks();
});

describe('bootstrapSSLTrust', () => {
  it('[A17] skips the certificate fetch for an http portal and goes on to login', async () => {
    useSettingsStore.getState().updateProfileSettings(id, { allowSelfSignedCerts: true });
    // bootstrapAuth asks for the password first; stopping there keeps the
    // rest of the bootstrap out of this test.
    const getDecryptedPassword = vi.fn(async () => undefined);

    void performBootstrap(profile, { getDecryptedPassword, updateProfile: vi.fn() }).catch(() => {});

    await vi.waitFor(() => expect(getDecryptedPassword).toHaveBeenCalledWith(id));
    expect(getServerCertFingerprint).not.toHaveBeenCalled();
  });
});
