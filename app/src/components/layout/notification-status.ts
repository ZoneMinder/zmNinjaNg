/**
 * Maps a profile's notification settings and connection state to the label
 * key and dot colour of the sidebar's notification indicator. One switch over
 * `ConnectionState`, so a state the label misses fails the type check instead
 * of reading "Connecting..." under a red dot.
 */
import type { ConnectionState, NotificationSettings } from '../../types/notifications';

export function notificationStatus(
  settings: Pick<NotificationSettings, 'enabled' | 'notificationMode'> | null,
  state: ConnectionState,
): { labelKey: string; dotClass: string } {
  if (!settings?.enabled) return { labelKey: 'notifications.status.disabled', dotClass: 'bg-muted-foreground/50' };
  if (settings.notificationMode === 'direct') return { labelKey: 'notifications.status.direct_active', dotClass: 'bg-blue-400' };
  switch (state) {
    case 'connected':
      return { labelKey: 'notifications.status.connected', dotClass: 'bg-green-500' };
    case 'disconnected':
      return { labelKey: 'notifications.status.disconnected', dotClass: 'bg-red-500' };
    case 'error':
      return { labelKey: 'notification_settings.status_error', dotClass: 'bg-red-500' };
    case 'connecting':
    case 'authenticating':
      return { labelKey: 'notifications.status.connecting', dotClass: 'bg-orange-500 animate-pulse' };
  }
}
