/**
 * The message a profile action (add, edit, switch) shows when it fails.
 *
 * Discovery and the profile store throw English messages written for the
 * log. This maps the ones a user can cause to locale keys, keeps the tried
 * URLs as an interpolated value since they help diagnosis, and sends the
 * rest through resolveQueryError. The original message goes to the log.
 *
 * Matches on `name` and `code` rather than instanceof, so this lib module
 * imports neither the discovery service nor the profile store.
 */
import type { TFunction } from 'i18next';
import { log, LogLevel } from '../logger';
import { resolveQueryError } from '../query/query-error';

interface CodedError {
  name?: string;
  code?: string;
  message?: string;
  urls?: string[];
}

export function profileErrorMessage(err: unknown, t: TFunction): string {
  const e = (err ?? {}) as CodedError;
  log.profileService(e.message ?? String(err), LogLevel.WARN, { name: e.name, code: e.code });

  if (e.name === 'DiscoveryError') {
    switch (e.code) {
      case 'API_NOT_FOUND':
        return t('setup.api_not_found', { urls: (e.urls ?? []).join(', ') });
      case 'PORTAL_UNREACHABLE':
        return t('setup.portal_unreachable');
      case 'UNKNOWN':
        return t('setup.connection_failed');
      case 'STOPPED':
        // Thrown by the caller's own onApiFound with a translated message.
        return e.message || t('setup.connection_failed');
    }
  }
  if (e.name === 'ProfileGuardError' && e.code === 'NAME_TAKEN') {
    return t('profiles.name_taken');
  }
  return resolveQueryError(err, t);
}
