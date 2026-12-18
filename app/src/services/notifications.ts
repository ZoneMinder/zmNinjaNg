/**
 * ZoneMinder Event Notification Service
 *
 * Implements WebSocket connection to ZoneMinder event notification server (zmeventnotification.pl)
 * Handles real-time event notifications for both desktop and mobile (foreground)
 *
 * Protocol based on: https://github.com/ZoneMinder/zmeventnotificationNg
 */

import { log, LogLevel } from '../lib/logger';
import { getBandwidthSettings, NOTIFICATIONS_SERVICE } from '../lib/zmninja-ng-constants';

import type {
  ZMEventServerConfig,
  ZMNotificationProviders,
  ZMNotificationMessage,
  ConnectionState,
  NotificationEventCallback,
  ConnectionStateCallback,
} from '../types/notifications';

interface PendingAuth {
  resolve: () => void;
  reject: (error: Error) => void;
  timeout: ReturnType<typeof setTimeout>;
}

/**
 * Defaults used when no providers are injected (e.g. the temporary
 * deregistration connection in pushNotifications.ts). No token, no
 * client-constructed image URLs, normal-bandwidth keepalive.
 */
const DEFAULT_PROVIDERS: ZMNotificationProviders = {
  getFreshAccessToken: async () => null,
  buildEventImageUrl: () => undefined,
  getKeepaliveIntervalMs: () => getBandwidthSettings('normal').wsKeepaliveInterval,
};

export class ZMNotificationService {
  private ws: WebSocket | null = null;
  private config: ZMEventServerConfig | null = null;
  private providers: ZMNotificationProviders = DEFAULT_PROVIDERS;
  private state: ConnectionState = 'disconnected';
  private reconnectAttempts = 0;
  private baseReconnectDelay = 2000; // 2 seconds initial
  private maxReconnectDelay = 120000; // Cap at 2 minutes
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingInterval: ReturnType<typeof setInterval> | null = null;
  private pendingAuth: PendingAuth | null = null;
  private intentionalDisconnect = false;
  /** Bumped per connect attempt so an abandoned attempt's async tail can bail. */
  private connectGeneration = 0;

  // Event listeners
  private eventCallbacks: Set<NotificationEventCallback> = new Set();
  private stateCallbacks: Set<ConnectionStateCallback> = new Set();

  constructor() {
    log.notifications('ZMNotificationService initialized', LogLevel.INFO);
  }

  /**
   * Connect to ZM event notification server.
   *
   * @param config - WebSocket endpoint and credentials
   * @param providers - Store-derived callbacks (token, image URL builder,
   *   keepalive interval). Assembled by stores/notifications.ts; omitted
   *   providers fall back to DEFAULT_PROVIDERS.
   */
  public async connect(
    config: ZMEventServerConfig,
    providers?: Partial<ZMNotificationProviders>
  ): Promise<void> {
    if (this.state === 'connected' || this.state === 'authenticating' || this.state === 'connecting') {
      log.notifications('Already connected or connecting to notification server', LogLevel.INFO, { state: this.state });
      return;
    }

    // Belt and braces: a manual/hook-triggered connect() can land while a
    // backoff timer from a previous drop is still armed - state sits at
    // 'disconnected'/'error' between attempts, so the guard above doesn't
    // catch it. Clear it so this call can never result in two concurrent
    // connection attempts producing two sockets (refs #337 round 3).
    this._clearTimers();

    this.config = config;
    this.providers = { ...DEFAULT_PROVIDERS, ...providers };
    this.reconnectAttempts = 0;
    this.intentionalDisconnect = false;

    await this._connect();
  }

  /**
   * Disconnect from notification server
   */
  public disconnect(): void {
    log.notifications('Disconnecting from notification server', LogLevel.INFO);
    this.intentionalDisconnect = true;
    this._clearTimers();
    this._rejectPendingAuth(new Error('Connection closed'));

    // Close WebSocket
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }

    this._setState('disconnected');
  }

  /**
   * Send a ping and verify the connection is alive.
   * Resolves true if the connection responded, false otherwise.
   * Used by the NotificationHandler to verify liveness on app resume.
   */
  public async checkAlive(timeoutMs = 5000): Promise<boolean> {
    if (!this._isConnected()) {
      return false;
    }

    return new Promise((resolve) => {
      const timeout = setTimeout(() => {
        this.ws?.removeEventListener('message', handleMessage);
        resolve(false);
      }, timeoutMs);

      const handleMessage = (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data) as ZMNotificationMessage;
          // Any response to our version request means the connection is alive
          if (data.event === 'control' && data.type === 'version') {
            clearTimeout(timeout);
            this.ws?.removeEventListener('message', handleMessage);
            resolve(true);
          }
        } catch {
          // Ignore parse errors
        }
      };

      this.ws?.addEventListener('message', handleMessage);
      this._send({ event: 'control', data: { type: 'version' } });
    });
  }

  /**
   * Register mobile push token with server
   */
  public async registerPushToken(
    token: string,
    platform: 'ios' | 'android',
    monitorIds?: number[],
    intervals?: number[],
    profileName?: string
  ): Promise<void> {
    if (!this._isConnected()) {
      throw new Error('Not connected to notification server');
    }

    const message = {
      event: 'push',
      data: {
        type: 'token',
        token,
        platform,
        ...(monitorIds && { monlist: monitorIds.join(',') }),
        ...(intervals && { intlist: intervals.join(',') }),
        state: 'enabled',
        ...(profileName && { profile: profileName.slice(0, 128) }),
      },
    };

    log.notifications('Registering push token', LogLevel.INFO, {
      platform,
      monitorCount: monitorIds?.length,
      profileName,
    });

    this._send(message);
  }

  /**
   * Deregister mobile push token with server
   */
  public async deregisterPushToken(
    token: string,
    platform: 'ios' | 'android',
    profileName?: string
  ): Promise<void> {
    if (!this._isConnected()) {
      log.notifications('Cannot deregister push token - not connected', LogLevel.WARN);
      return;
    }

    const message = {
      event: 'push',
      data: {
        type: 'token',
        token,
        platform,
        state: 'disabled',
        ...(profileName && { profile: profileName.slice(0, 128) }),
      },
    };

    log.notifications('Deregistering push token', LogLevel.INFO, { platform, profileName });

    this._send(message);
  }

  /**
   * Update monitor filter
   */
  public async setMonitorFilter(monitorIds: number[], intervals: number[]): Promise<void> {
    if (!this._isConnected()) {
      throw new Error('Not connected to notification server');
    }

    const message = {
      event: 'control',
      data: {
        type: 'filter',
        monlist: monitorIds.join(','),
        intlist: intervals.join(','),
      },
    };

    log.notifications('Setting monitor filter', LogLevel.INFO, {
      monitors: monitorIds,
      intervals,
    });

    this._send(message);
  }

  /**
   * Update badge count (mobile)
   */
  public async updateBadgeCount(count: number): Promise<void> {
    if (!this._isConnected()) {
      log.notifications('Cannot update badge - not connected', LogLevel.WARN);
      return;
    }

    const message = {
      event: 'push',
      data: {
        type: 'badge',
        badge: count,
      },
    };

    log.notifications('Updating badge count', LogLevel.INFO, { count });
    this._send(message);
  }

  /**
   * Get server version
   */
  public async getServerVersion(): Promise<string> {
    if (!this._isConnected()) {
      throw new Error('Not connected to notification server');
    }

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Version request timeout'));
      }, NOTIFICATIONS_SERVICE.versionRequestTimeoutMs);

      // Listen for version response once
      const handleMessage = (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data) as ZMNotificationMessage;
          if (data.event === 'control' && data.type === 'version' && data.version) {
            clearTimeout(timeout);
            this.ws?.removeEventListener('message', handleMessage);
            resolve(data.version);
          }
        } catch {
          // Ignore parse errors
        }
      };

      this.ws?.addEventListener('message', handleMessage);

      this._send({
        event: 'control',
        data: { type: 'version' },
      });
    });
  }

  /**
   * Add event listener
   */
  public onEvent(callback: NotificationEventCallback): () => void {
    this.eventCallbacks.add(callback);
    return () => this.eventCallbacks.delete(callback);
  }

  /**
   * Add connection state listener
   */
  public onStateChange(callback: ConnectionStateCallback): () => void {
    this.stateCallbacks.add(callback);
    // Immediately call with current state
    callback(this.state);
    return () => this.stateCallbacks.delete(callback);
  }

  /**
   * Get current connection state
   */
  public getState(): ConnectionState {
    return this.state;
  }

  /**
   * Check if connected and authenticated
   */
  public isConnected(): boolean {
    return this.state === 'connected';
  }

  // ========== PRIVATE METHODS ==========

  private async _connect(): Promise<void> {
    if (!this.config) {
      throw new Error('No configuration provided');
    }

    const generation = ++this.connectGeneration;
    this._setState('connecting');

    const protocol = this.config.ssl ? 'wss' : 'ws';
    const path = this.config.path || '/';

    // Strip protocol if user entered it in host field
    let host = this.config.host;
    if (host.startsWith('wss://')) host = host.replace('wss://', '');
    if (host.startsWith('ws://')) host = host.replace('ws://', '');
    if (host.startsWith('https://')) host = host.replace('https://', '');
    if (host.startsWith('http://')) host = host.replace('http://', '');

    const url = `${protocol}://${host}:${this.config.port}${path}`;

    log.notifications('Connecting to notification server', LogLevel.INFO, {
      url: url.replace(/\/\/.*@/, '//***@'), // Hide credentials in logs
      ssl: this.config.ssl,
    });

    try {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        if (this.ws !== ws) return;
        this._handleOpen();
      };

      ws.onmessage = (event) => {
        if (this.ws !== ws) return;
        this._handleMessage(event);
      };

      ws.onerror = (error) => {
        if (this.ws !== ws) return;
        log.notifications('WebSocket error', LogLevel.ERROR, error);
        if (this.config?.ssl) {
          log.notifications('If using self-signed certificates, ensure they are trusted by the device/browser.', LogLevel.WARN);
        }
        this._handleError(error);
      };

      ws.onclose = (event) => {
        if (this.ws !== ws) return;
        this._handleClose(event);
      };

      // Wait for authentication to complete
      await this._waitForAuth();
    } catch (error) {
      // A newer attempt already took over (reconnectNow settles the abandoned
      // one so its auth timeout cannot outlive it). Its socket owns the state
      // now, so this tail must not report an error over it (refs #274).
      if (generation !== this.connectGeneration) {
        log.notifications('Abandoned connection attempt failed, newer attempt in progress', LogLevel.INFO, { error });
        return;
      }

      log.notifications('Failed to connect to notification server', LogLevel.ERROR, error);
      this._setState('error');
      // Don't throw: let _handleClose schedule reconnect for transport failures.
      // For auth failures, disconnect() was already called in _handleMessage.
      // With no socket left there is no close event coming, so nothing else
      // would retry: a WebSocket constructor throw (malformed URL, blocked
      // scheme) used to strand the service in 'error' until the user tapped
      // Connect (refs #274).
      if (!this.ws && !this.intentionalDisconnect) {
        this._scheduleReconnect();
      }
    }
  }

  private _handleOpen(): void {
    log.notifications('WebSocket connected, authenticating...', LogLevel.INFO);
    this._setState('authenticating');

    // Send authentication message
    if (this.config) {
      const authMessage = {
        event: 'auth',
        data: {
          user: this.config.username,
          password: this.config.password,
          appversion: this.config.appVersion,
        },
        category: 'normal',
      };

      this._send(authMessage);
    }
  }

  private async _handleMessage(event: MessageEvent): Promise<void> {
    try {
      const message = JSON.parse(event.data) as ZMNotificationMessage;

      log.notifications('Received message', LogLevel.INFO, {
        event: message.event,
        status: message.status,
        fullMessage: message, // Log full message for debugging
      });

      // Handle authentication response
      if (message.event === 'auth') {
        if (message.status === 'Success') {
          log.notifications('Authentication successful', LogLevel.INFO, { version: message.version, });
          this.reconnectAttempts = 0;
          this._setState('connected');
          this._startPingInterval();

          if (this.pendingAuth) {
            clearTimeout(this.pendingAuth.timeout);
            this.pendingAuth.resolve();
            this.pendingAuth = null;
          }
        } else {
          const error = new Error(`Authentication failed: ${message.reason || 'Unknown'}`);
          log.notifications('Authentication failed', LogLevel.ERROR, error);
          this._setState('error');
          this._rejectPendingAuth(error);

          this.disconnect();
        }
      }

      // Handle alarm events
      if (message.event === 'alarm' && message.status === 'Success' && message.events) {
        for (const event of message.events) {
          log.notifications('Alarm event received', LogLevel.INFO, {
            monitor: event.MonitorName,
            eventId: event.EventId,
            cause: event.Cause,
          });

          // Set image URL: prefer server-provided Picture, fall back to client-constructed URL
          if (event.Picture) {
            event.ImageUrl = event.Picture;
            log.notifications('Using server-provided image URL', LogLevel.INFO, {
              eventId: event.EventId,
              imageUrl: event.Picture,
            });
          } else if (event.EventId) {
            const currentToken = await this.providers.getFreshAccessToken();
            const imageUrl = this.providers.buildEventImageUrl(event.EventId, currentToken);
            if (imageUrl) {
              event.ImageUrl = imageUrl;
              log.notifications('Using client-constructed image URL (no Picture from server)', LogLevel.INFO, {
                eventId: event.EventId,
                imageUrl,
              });
            }
          }

          // Notify all listeners
          this.eventCallbacks.forEach((callback) => {
            try {
              callback(event);
            } catch (error) {
              log.notifications('Error in event callback', LogLevel.ERROR, error);
            }
          });
        }
      }
    } catch (error) {
      log.notifications('Failed to parse notification message', LogLevel.ERROR, error);
    }
  }

  private _handleError(error: Event): void {
    log.notifications('WebSocket error', LogLevel.ERROR, error);
    this._setState('error');
  }

  private _handleClose(event: CloseEvent): void {
    log.notifications('WebSocket closed', LogLevel.INFO, {
      code: event.code,
      reason: event.reason,
      wasClean: event.wasClean,
    });

    this.ws = null;
    this._clearTimers();
    this._rejectPendingAuth(new Error('Connection closed during authentication'));

    this._setState('disconnected');

    // Reconnect unless the user explicitly called disconnect()
    if (!this.intentionalDisconnect && this.config) {
      this._scheduleReconnect();
    }
  }

  private _scheduleReconnect(): void {
    // Don't schedule if already have a pending reconnect
    if (this.reconnectTimer) return;

    this.reconnectAttempts++;

    // Exponential backoff: 2s, 4s, 8s, 16s, ... capped at maxReconnectDelay.
    // A foregrounded app uses a much lower ceiling: the resume handler fires a
    // single immediate retry, and when that one fails (common right after a
    // wake, while the network is still coming back) nothing re-triggers it, so
    // the user watched a disconnected badge for up to two minutes and tapped
    // Connect instead (refs #274).
    const exponentialDelay = this.baseReconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
    const maxDelay = this._isForeground()
      ? NOTIFICATIONS_SERVICE.foregroundMaxReconnectDelayMs
      : this.maxReconnectDelay;
    const cappedDelay = Math.min(exponentialDelay, maxDelay);
    // Add jitter: ±25% to prevent thundering herd
    const jitter = cappedDelay * 0.25 * (Math.random() * 2 - 1);
    const delay = Math.round(cappedDelay + jitter);

    log.notifications('Scheduling reconnect', LogLevel.INFO, {
      attempt: this.reconnectAttempts,
      delayMs: delay,
    });

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this._connect().catch((error) => {
        log.notifications('Reconnect failed', LogLevel.ERROR, error);
      });
    }, delay);
  }

  /**
   * Trigger an immediate reconnect (e.g., after network comes back online).
   * Cancels any pending scheduled reconnect.
   *
   * @param force - Reconnect even while the state says connected. Required
   *   after a failed liveness check: a socket that survived an app suspension
   *   can read as OPEN while the peer is long gone, and without this the one
   *   caller that knows the connection is dead was refused (refs #274).
   */
  public reconnectNow(force = false): void {
    const busy = this.state === 'connected' || this.state === 'connecting' || this.state === 'authenticating';
    if (busy && !force) {
      return;
    }
    if (!this.config || this.intentionalDisconnect) {
      return;
    }

    log.notifications('Triggering immediate reconnect', LogLevel.INFO, { force, state: this.state });

    // Drop the stale socket before reconnecting. `this.ws` is cleared first so
    // the close event fails the handler's identity guard: _handleClose must not
    // schedule a competing reconnect on top of the one starting here. That guard
    // also skips the pending-auth cleanup _handleClose would have done, so do it
    // here: _waitForAuth overwrites `pendingAuth`, and an orphaned timeout would
    // later close the healthy socket this call is about to open (refs #274).
    if (this.ws) {
      const stale = this.ws;
      this.ws = null;
      stale.close();
    }
    this._rejectPendingAuth(new Error('Connection replaced by reconnect'));

    // Cancel any pending scheduled reconnect and the keepalive of the old socket
    this._clearTimers();

    // Reset attempt counter on explicit reconnect (e.g., network restored)
    this.reconnectAttempts = 0;

    this._connect().catch((error) => {
      log.notifications('Immediate reconnect failed', LogLevel.ERROR, error);
    });
  }

  /**
   * Settle a connect() promise still waiting on auth and drop its timeout.
   * Every path that abandons a socket must call this: a surviving timeout
   * fires against whatever socket is current 20 seconds later.
   */
  private _rejectPendingAuth(error: Error): void {
    if (!this.pendingAuth) return;
    clearTimeout(this.pendingAuth.timeout);
    this.pendingAuth.reject(error);
    this.pendingAuth = null;
  }

  /**
   * Whether the app is on screen. Mobile resume and tab focus both surface
   * here: a hidden WebView reports 'hidden' and has its timers throttled.
   */
  private _isForeground(): boolean {
    return typeof document === 'undefined' || document.visibilityState !== 'hidden';
  }

  private _clearTimers(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  private _startPingInterval(): void {
    // Clear any existing interval first
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
    }
    this.pingInterval = setInterval(() => {
      if (this._isConnected()) {
        log.notifications('Sending keepalive ping', LogLevel.DEBUG);
        this._send({ event: 'control', data: { type: 'version' } });
      }
    }, this.providers.getKeepaliveIntervalMs());
  }

  private _send(message: unknown): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      log.notifications('Cannot send message - WebSocket not open', LogLevel.WARN);
      return;
    }

    const messageStr = JSON.stringify(message);
    log.notifications('Sending message', LogLevel.INFO, {
      message: message, // Log full object instead of truncated string
    });
    this.ws.send(messageStr);
    }

  private _setState(state: ConnectionState): void {
      if (this.state === state) return;

    log.notifications('Connection state changed', LogLevel.INFO, {
      from: this.state,
      to: state,
    });

    this.state = state;

    // Notify all state listeners
    this.stateCallbacks.forEach((callback) => {
      try {
        callback(state);
      } catch (error) {
        log.notifications('Error in state callback', LogLevel.ERROR, error);
      }
    });
  }

  private _isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN && this.state === 'connected';
  }

  private _waitForAuth(): Promise<void> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        log.notifications('Authentication timed out after 20 seconds', LogLevel.ERROR);
        this.pendingAuth = null;
        this._setState('error');

        // Close the socket and leave `this.ws` set: every socket handler is
        // guarded by `this.ws !== ws`, so nulling it here would make the close
        // event skip _handleClose and no reconnect would ever be scheduled
        // (refs #274). _handleClose nulls it.
        //
        // Unless the socket is already gone. Suspending the app kills the
        // connection while the WebView's timers are frozen, so this timeout
        // routinely fires on a socket that is already CLOSED, and close() on it
        // emits no event: _handleClose never runs, and the catch in _connect
        // sees a non-null `this.ws` and does not retry either. Nulling it here
        // hands that catch the retry (refs #274).
        if (this.ws && this.ws.readyState === WebSocket.CLOSED) {
          this.ws = null;
        } else {
          this.ws?.close();
        }

        reject(new Error('Authentication timeout (20 seconds)'));
      }, NOTIFICATIONS_SERVICE.authTimeoutMs);

      this.pendingAuth = { resolve, reject, timeout };
    });
  }
}

// Per-profile registry: every profile can hold its own live connection
// (refs #337), so this is a Map instead of a single singleton. The service
// itself has no zustand imports and no profile-id awareness - the registry
// key is the only place "which profile" lives.
const notificationServices = new Map<string, ZMNotificationService>();

export function getNotificationService(profileId: string): ZMNotificationService {
  let service = notificationServices.get(profileId);
  if (!service) {
    service = new ZMNotificationService();
    notificationServices.set(profileId, service);
  }
  return service;
}

export function resetNotificationService(profileId: string): void {
  const service = notificationServices.get(profileId);
  if (service) {
    service.disconnect();
    notificationServices.delete(profileId);
  }
}

/** Tear down every profile's connection. Used on full logout (refs #337). */
export function resetAllNotificationServices(): void {
  for (const service of notificationServices.values()) {
    service.disconnect();
  }
  notificationServices.clear();
}
