import { describe, it, expect, vi } from 'vitest';
import type { TFunction } from 'i18next';
import { profileErrorMessage } from '../profile-error';
import { DiscoveryError } from '../../../services/discovery';
import { ProfileGuardError } from '../../../stores/profile';

const mockLog = vi.hoisted(() => vi.fn());
vi.mock('../../logger', () => ({
  log: { profileService: (...args: unknown[]) => mockLog(...args) },
  LogLevel: { WARN: 2 },
}));

const t = ((key: string, params?: Record<string, unknown>) =>
  params ? `${key}:${JSON.stringify(params)}` : key) as unknown as TFunction;

describe('profileErrorMessage', () => {
  it('[A49] translates API not found and keeps the tried URLs as a value', () => {
    const err = new DiscoveryError(
      'Could not find ZoneMinder API. Tried /zm/api and /api at https://a, http://a',
      'API_NOT_FOUND',
      ['https://a', 'http://a']
    );

    expect(profileErrorMessage(err, t)).toBe('setup.api_not_found:{"urls":"https://a, http://a"}');
    expect(mockLog).toHaveBeenCalledWith(err.message, 2, expect.anything());
  });

  it('[A49] translates an unreachable portal and an unknown discovery failure', () => {
    expect(profileErrorMessage(new DiscoveryError('x', 'PORTAL_UNREACHABLE'), t)).toBe('setup.portal_unreachable');
    expect(profileErrorMessage(new DiscoveryError('Discovery failed', 'UNKNOWN'), t)).toBe('setup.connection_failed');
  });

  it('[A49] shows a STOPPED message as is, since the caller already translated it', () => {
    expect(profileErrorMessage(new DiscoveryError('setup.cert_fetch_failed', 'STOPPED'), t)).toBe('setup.cert_fetch_failed');
  });

  it('[A49] translates a duplicate profile name', () => {
    const err = new ProfileGuardError('Profile "Home" already exists', 'NAME_TAKEN');

    expect(profileErrorMessage(err, t)).toBe('profiles.name_taken');
  });

  it('[A49] sends anything else through resolveQueryError', () => {
    expect(profileErrorMessage(Object.assign(new Error('x'), { status: 401 }), t)).toBe('common.auth_required');
  });
});
