/**
 * Deleting the profile that asked for self-signed trust must turn that trust
 * off. Otherwise the native layer keeps accepting any certificate after the
 * profile is gone, and a server re-added without self-signed still answers
 * API calls while its images fail in the WebView.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../api/store-gates', () => import('../../tests/fake-store-gates'));
vi.mock('../../lib/security/secureStorage', () => import('../../tests/fake-secure-storage'));

// Whether the native layer is trusting any certificate right now.
const sslTrust = vi.hoisted(() => ({ trustAll: false }));
vi.mock('../../plugins/ssl-trust', () => ({
  SSLTrust: {
    enable: async () => { sslTrust.trustAll = true; },
    disable: async () => { sslTrust.trustAll = false; },
    setTrustedFingerprints: async () => undefined,
  },
}));

import { Platform } from '../../lib/platform';
import { useProfileStore } from '../profile';
import { applyTrustedCertificates } from '../../lib/security/ssl-trust';
import { seedProfiles, resetProfileFixture } from '../../tests/profile-fixture';
import { resetFakeStoreGates } from '../../tests/fake-store-gates';

describe('profile deletion and self-signed trust', () => {
  beforeEach(async () => {
    vi.spyOn(Platform, 'isNative', 'get').mockReturnValue(true);
    seedProfiles(['home', 'shed'], {
      current: 'home',
      settings: { home: { allowSelfSignedCerts: true, trustedCertFingerprint: 'AA:BB' } },
    });
    await applyTrustedCertificates();
    expect(sslTrust.trustAll).toBe(true);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    resetProfileFixture();
    resetFakeStoreGates();
  });

  it('turns trust off when the only self-signed profile is deleted', async () => {
    await useProfileStore.getState().deleteProfile('home');
    expect(sslTrust.trustAll).toBe(false);
  });

  it('keeps trust on when a different profile is deleted', async () => {
    await useProfileStore.getState().deleteProfile('shed');
    expect(sslTrust.trustAll).toBe(true);
  });

  it('turns trust off when every profile is deleted', async () => {
    await useProfileStore.getState().deleteAllProfiles();
    expect(sslTrust.trustAll).toBe(false);
  });
});
