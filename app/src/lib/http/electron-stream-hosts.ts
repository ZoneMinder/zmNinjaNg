/**
 * Tell the Electron main process which server hosts the app streams from.
 *
 * Chromium allows six connections per host and every MJPEG tile holds one, so
 * a montage of more than six streams on one port stalls. Main lifts the cap for
 * these hosts with ignore-connections-limit, which Chromium reads only at
 * startup, so a change here takes effect on the next launch (electron/main.cjs).
 */
import { Platform } from '../platform';
import { log, LogLevel } from '../logger';
import { hostnamesOf } from '../security/ssl-trust';
import type { Profile } from '../../api/types';

declare global {
  interface Window {
    electronConnections?: { setStreamHosts(hosts: string[]): Promise<boolean> };
  }
}

// ponytail: IPv6 hosts are left out (main accepts host names and IPv4 only),
// so they keep the six-connection limit; widen main's pattern if one needs it.
function streamHostsOf(profiles: Profile[]): string[] {
  const urls = profiles.flatMap((p) => [p.portalUrl, p.apiUrl, p.cgiUrl]);
  return [...hostnamesOf(urls)].filter((h) => !h.includes(':')).sort();
}

/** Send the saved server hosts to main now and whenever the profile list changes. */
export async function installElectronStreamHostSync(): Promise<void> {
  const bridge = typeof window !== 'undefined' ? window.electronConnections : undefined;
  if (!Platform.isElectron || !bridge) return;
  const { useProfileStore } = await import('../../stores/profile');

  let sent: string | null = null;
  const send = (profiles: Profile[]) => {
    const hosts = streamHostsOf(profiles);
    const key = hosts.join(',');
    if (key === sent) return;
    sent = key;
    bridge.setStreamHosts(hosts).then(
      (ok) => { if (!ok) log.http('Main rejected the stream host list', LogLevel.WARN); },
      (error) => log.http('Failed to send stream hosts to main', LogLevel.WARN, { error }),
    );
  };
  send(useProfileStore.getState().profiles);
  useProfileStore.subscribe((state) => send(state.profiles));
}
