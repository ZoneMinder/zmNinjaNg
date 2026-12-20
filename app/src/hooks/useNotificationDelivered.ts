/**
 * useNotificationDelivered Hook
 *
 * Processes delivered (unread) push notifications on mobile platforms.
 * Handles two scenarios:
 * - Cold start: reads delivered notifications when the profile first loads
 * - App resume: reads notifications that arrived while the app was backgrounded,
 *   clears native badges, and syncs badge count with the server
 *
 * The tray is read through the app's DeliveredNotifications plugin, not
 * @capacitor-firebase/messaging, because only the OS knows when each push
 * arrived and that plugin drops the time (issue #615). Each entry is timed by
 * that delivery time, or by now when the OS gives none.
 */

import { useEffect } from 'react';
import { Platform } from '../lib/platform';
import { log, LogLevel } from '../lib/logger';
import i18n from '../i18n';
import { useNotificationStore } from '../stores/notifications';
import { useProfileStore } from '../stores/profile';
import { resolveProfileForNotification } from '../lib/profile/notification-profile';
import { getEventImageUrl } from '../lib/zm/url-builder';
import { parseEidFromPushTag } from '../lib/event/push-tag';
import { useCapacitorListener } from './useCapacitorListener';
import type { Profile } from '../api/types';
import type { DeliveredNotification } from '../plugins/delivered-notifications';

interface DeliveredParams {
  currentProfile: Profile | null;
}

/**
 * Parse a single delivered notification and add it to the notification store,
 * timed by when the OS delivered it.
 */
function ingestDeliveredNotification(
  notif: DeliveredNotification,
  profileId: string,
  store: ReturnType<typeof useNotificationStore.getState>,
  profiles: Profile[],
): void {
  const data = notif.data as Record<string, string> | undefined;
  const mid = data?.mid || data?.MonitorId;
  // On Android getDeliveredNotifications drops the FCM data payload, so fall back
  // to the eid the ES encodes in the notification tag (issue #242). iOS keeps data.
  const eid = data?.eid || data?.EventId || parseEidFromPushTag(notif.tag) || undefined;

  // Resolve which profile this notification belongs to
  const resolved = resolveProfileForNotification(data?.profile, profileId);
  const eventProfileId: string = resolved.targetProfileId || profileId;
  const profile = profiles.find(p => p.id === eventProfileId);

  // Only construct image URL for current profile's notifications
  let imageUrl: string | undefined;
  if (eid && eventProfileId === profileId && profile) {
    imageUrl = getEventImageUrl(profile.portalUrl, String(eid), 'snapshot', { width: 600 });
  }

  const monitorName = data?.monitorName || data?.MonitorName || notif.title?.replace(/\s*Alarm.*$/, '') || i18n.t('common.unknown');
  const cause = data?.cause || data?.Cause || notif.body || i18n.t('timeline.cause_motion');

  store.addEvent(eventProfileId, {
    MonitorId: mid ? parseInt(String(mid), 10) : 0,
    MonitorName: monitorName,
    // 0 means "no ZM event". Tray-read delivered notifications lose their FCM
    // data payload, so eid is absent here; fabricating one would drive a bogus
    // image request (issue #242).
    EventId: eid ? parseInt(String(eid), 10) : 0,
    Cause: cause,
    Name: monitorName,
    ImageUrl: imageUrl,
  }, 'push', notif.time);
}

export function useNotificationDelivered({
  currentProfile,
}: DeliveredParams): void {
  // Process delivered notifications on cold start / profile load.
  // Uses currentProfile (persisted, available immediately) instead of
  // currentProfileId (runtime-only, null on cold start).
  useEffect(() => {
    if (!Platform.isNative || !currentProfile) return;

    const profileId = currentProfile.id;

    const processDelivered = async () => {
      try {
        const { FirebaseMessaging } = await import('@capacitor-firebase/messaging');
        const { DeliveredNotifications } = await import('../plugins/delivered-notifications');
        const { notifications } = await DeliveredNotifications.getDelivered();

        if (notifications.length > 0) {
          const store = useNotificationStore.getState();
          const { profiles } = useProfileStore.getState();

          for (const notif of notifications) {
            ingestDeliveredNotification(notif, profileId, store, profiles);
          }
          log.notificationHandler('Added delivered notifications to history', LogLevel.INFO, { count: notifications.length });
        }

        await FirebaseMessaging.removeAllDeliveredNotifications();
      } catch (err) {
        log.notificationHandler('Failed to process delivered notifications', LogLevel.ERROR, err);
      }
    };

    processDelivered();
  }, [currentProfile]);

  // Clear native badge and sync badge count when app comes to foreground (iOS/Android)
  useCapacitorListener(
    async () => {
      const { App: CapApp } = await import('@capacitor/app');
      // The handler needs the messaging plugin; import it up front so the
      // listener is only registered when both plugins are available.
      await import('@capacitor-firebase/messaging');
      return { plugin: CapApp };
    },
    'appStateChange',
    async ({ isActive }: { isActive: boolean }) => {
      if (!isActive) return;

      const { FirebaseMessaging } = await import('@capacitor-firebase/messaging');
      const store = useNotificationStore.getState();
      const profileId = store.currentProfileId;

      // Only process and clear delivered notifications if we have an active profile.
      // On cold start, currentProfileId may still be null. The processDelivered
      // effect (which depends on currentProfile) will handle those instead.
      if (!profileId) return;

      // Read delivered notifications that arrived while backgrounded
      try {
        const { DeliveredNotifications } = await import('../plugins/delivered-notifications');
        const { notifications } = await DeliveredNotifications.getDelivered();
        if (notifications.length > 0) {
          const { profiles } = useProfileStore.getState();

          for (const notif of notifications) {
            ingestDeliveredNotification(notif, profileId, store, profiles);
          }
          log.notificationHandler('Added delivered notifications to history on resume', LogLevel.INFO, { count: notifications.length });
        }
      } catch (err) {
        log.notificationHandler('Failed to read delivered notifications on resume', LogLevel.ERROR, err);
      }

      await FirebaseMessaging.removeAllDeliveredNotifications();
      log.notificationHandler('Cleared delivered notifications on app resume', LogLevel.DEBUG);

      // Sync badge count with server
      store._updateBadge(profileId);
    },
    {
      enabled: Platform.isNative,
      onError: (e) => log.notificationHandler('Failed to setup badge clearing on resume', LogLevel.ERROR, e),
    },
  );
}
