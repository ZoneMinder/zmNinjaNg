import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  ZMNotificationService,
  getNotificationService,
  resetNotificationService,
  resetAllNotificationServices,
} from '../notifications';

// Mock WebSocket
class MockWebSocket {
  static OPEN = 1;
  static CLOSED = 3;
  static CONNECTING = 0;
  static CLOSING = 2;

  readyState = MockWebSocket.OPEN;
  onopen: ((event: Event) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;

  private listeners: Record<string, Set<EventListener>> = {};

  send = vi.fn();

  close() {
    this.readyState = MockWebSocket.CLOSED;
  }

  addEventListener(type: string, listener: EventListener) {
    if (!this.listeners[type]) this.listeners[type] = new Set();
    this.listeners[type].add(listener);
  }

  removeEventListener(type: string, listener: EventListener) {
    this.listeners[type]?.delete(listener);
  }

  // Test helpers
  _triggerOpen() {
    this.onopen?.(new Event('open'));
  }

  _triggerMessage(data: unknown) {
    const event = { data: JSON.stringify(data) } as MessageEvent;
    this.onmessage?.(event);
    this.listeners['message']?.forEach((fn) => fn(event));
  }

  _triggerClose(wasClean = false, code = 1006) {
    this.readyState = MockWebSocket.CLOSED;
    this.onclose?.({ code, reason: '', wasClean } as CloseEvent);
  }

  _triggerError() {
    this.onerror?.(new Event('error'));
  }
}

vi.mock('../../lib/logger', () => ({
  log: {
    notifications: vi.fn(),
  },
  LogLevel: {
    DEBUG: 0,
    INFO: 1,
    WARN: 2,
    ERROR: 3,
    NONE: 4,
  },
}));

const testConfig = {
  host: 'zm.example.com',
  port: 9000,
  ssl: false,
  username: 'admin',
  password: 'secret',
  appVersion: '1.0.0',
};

/** Plain mock providers: the service must work without any zustand store. */
function createMockProviders() {
  return {
    getFreshAccessToken: vi.fn(async () => 'fresh-token'),
    buildEventImageUrl: vi.fn(
      (eventId: number, token: string | null) =>
        `http://built.example/image?eid=${eventId}&token=${token}`,
    ),
    getKeepaliveIntervalMs: vi.fn(() => 60_000),
  };
}

function createMockWebSocketConstructor() {
  const instances: MockWebSocket[] = [];
  const ctor = vi.fn(function () {
    const ws = new MockWebSocket();
    instances.push(ws);
    return ws;
  }) as unknown as typeof WebSocket & { instances: MockWebSocket[] };

  // Copy static properties so code can reference WebSocket.OPEN
  Object.defineProperty(ctor, 'OPEN', { value: 1 });
  Object.defineProperty(ctor, 'CLOSED', { value: 3 });
  Object.defineProperty(ctor, 'CONNECTING', { value: 0 });
  Object.defineProperty(ctor, 'CLOSING', { value: 2 });

  ctor.instances = instances;
  return ctor;
}

describe('ZMNotificationService', () => {
  let service: ZMNotificationService;
  let wsCtor: ReturnType<typeof createMockWebSocketConstructor>;
  let providers: ReturnType<typeof createMockProviders>;

  beforeEach(() => {
    vi.useFakeTimers();
    service = new ZMNotificationService();
    vi.clearAllMocks();

    providers = createMockProviders();
    wsCtor = createMockWebSocketConstructor();
    vi.stubGlobal('WebSocket', wsCtor);
  });

  afterEach(() => {
    service.disconnect();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    // Tests that force a hidden document define an own property over jsdom's
    Reflect.deleteProperty(document, 'visibilityState');
  });

  /** Helper: connect and authenticate */
  async function connectAndAuth(connectProviders = providers) {
    const connectPromise = service.connect(testConfig, connectProviders);
    const ws = wsCtor.instances[wsCtor.instances.length - 1];
    ws._triggerOpen();
    ws._triggerMessage({ event: 'auth', status: 'Success', version: '1.0' });
    await connectPromise;
    return ws;
  }

  describe('Connection', () => {
    it('initializes with disconnected state', () => {
      expect(service.getState()).toBe('disconnected');
      expect(service.isConnected()).toBe(false);
    });

    it('transitions through connecting -> authenticating -> connected', async () => {
      const states: string[] = [];
      service.onStateChange((state) => states.push(state));

      await connectAndAuth();

      expect(states).toEqual(['disconnected', 'connecting', 'authenticating', 'connected']);
      expect(service.isConnected()).toBe(true);
    });

    it('disconnects cleanly and prevents reconnect', async () => {
      await connectAndAuth();

      service.disconnect();
      expect(service.getState()).toBe('disconnected');
      expect(service.isConnected()).toBe(false);

      // Advance timers: no reconnect should be scheduled
      await vi.advanceTimersByTimeAsync(300_000);
      expect(wsCtor).toHaveBeenCalledTimes(1); // Only the initial connect
    });
  });

  describe('Reconnection', () => {
    it('schedules reconnect on unclean close', async () => {
      const ws = await connectAndAuth();

      ws._triggerClose(false, 1006);
      expect(service.getState()).toBe('disconnected');

      // Advance past first reconnect delay (~2s base)
      await vi.advanceTimersByTimeAsync(3000);

      expect(wsCtor).toHaveBeenCalledTimes(2);
    });

    it('does not reconnect on intentional disconnect', async () => {
      await connectAndAuth();

      service.disconnect();

      await vi.advanceTimersByTimeAsync(300_000);
      expect(wsCtor).toHaveBeenCalledTimes(1);
    });

    // refs #337 round 3 belt-and-braces: a manual/hook-triggered connect()
    // can land while a backoff timer from a previous drop is still armed -
    // state sits at 'disconnected' between attempts, so the already-
    // connected/connecting guard in connect() doesn't catch it. Without
    // clearing the armed timer first, both the manual call and the stale
    // timer would eventually create their own socket.
    it('connect() during an armed backoff timer produces only one new socket', async () => {
      const ws = await connectAndAuth();
      ws._triggerClose(false, 1006); // schedules a reconnect (~2s backoff)
      expect(service.getState()).toBe('disconnected');

      const manualConnect = service.connect(testConfig, providers);
      const newWs = wsCtor.instances[wsCtor.instances.length - 1];
      newWs._triggerOpen();
      newWs._triggerMessage({ event: 'auth', status: 'Success', version: '1.0' });
      await manualConnect;

      expect(wsCtor).toHaveBeenCalledTimes(2);

      // Advance well past the original backoff delay: if the old timer were
      // still armed, it would fire and create a THIRD socket.
      await vi.advanceTimersByTimeAsync(10_000);

      expect(wsCtor).toHaveBeenCalledTimes(2);
    });

    it('uses exponential backoff with increasing delays', async () => {
      const ws = await connectAndAuth();

      // First failure
      ws._triggerClose(false, 1006);

      // Attempt 1: ~2s delay, advance 3s to trigger it
      await vi.advanceTimersByTimeAsync(3000);
      expect(wsCtor).toHaveBeenCalledTimes(2);
      // This new socket also fails
      wsCtor.instances[1]._triggerClose(false, 1006);

      // Attempt 2: ~4s delay, advance 5s to trigger it
      await vi.advanceTimersByTimeAsync(5000);
      expect(wsCtor).toHaveBeenCalledTimes(3);
      wsCtor.instances[2]._triggerClose(false, 1006);

      // Attempt 3: ~8s delay, at 5s it should NOT have fired yet
      await vi.advanceTimersByTimeAsync(5000);
      // Might or might not have fired due to jitter, but advance more to be sure
      await vi.advanceTimersByTimeAsync(5000);
      expect(vi.mocked(wsCtor).mock.calls.length).toBeGreaterThanOrEqual(4);
    });

    // Backoff without jitter: 2s, 4s, 8s, then 15s foregrounded / 16s hidden.
    async function climbToFourthDelay() {
      vi.spyOn(Math, 'random').mockReturnValue(0.5); // no jitter
      await connectAndAuth();

      for (const delay of [2000, 4000, 8000]) {
        wsCtor.instances[wsCtor.instances.length - 1]._triggerClose(false, 1006);
        await vi.advanceTimersByTimeAsync(delay);
      }
      expect(wsCtor).toHaveBeenCalledTimes(4);
      wsCtor.instances[3]._triggerClose(false, 1006);
    }

    // Resume fires one immediate retry. When that one fails, which is normal
    // right after a wake, nothing else re-triggers while the app stays open,
    // so the ladder must not climb toward the two minute cap (refs #274).
    it('caps the reconnect backoff while the app is in the foreground', async () => {
      await climbToFourthDelay();

      await vi.advanceTimersByTimeAsync(15_000);
      expect(wsCtor).toHaveBeenCalledTimes(5);
    });

    it('lets the backoff climb past the foreground cap while hidden', async () => {
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        get: () => 'hidden',
      });

      await climbToFourthDelay();

      await vi.advanceTimersByTimeAsync(15_000);
      expect(wsCtor).toHaveBeenCalledTimes(4);

      // The full 16s exponential delay, not the foreground ceiling
      await vi.advanceTimersByTimeAsync(1000);
      expect(wsCtor).toHaveBeenCalledTimes(5);
    });

    it('reconnectNow triggers immediate reconnect', async () => {
      const ws = await connectAndAuth();
      ws._triggerClose(false, 1006);

      service.reconnectNow();

      // Should immediately create a new WebSocket (bypassing backoff)
      expect(wsCtor).toHaveBeenCalledTimes(2);
    });

    it('reconnectNow does nothing when intentionally disconnected', () => {
      service.disconnect();
      service.reconnectNow();
      expect(wsCtor).not.toHaveBeenCalled();
    });

    it('reconnectNow does nothing when already connected', async () => {
      await connectAndAuth();
      service.reconnectNow();
      expect(wsCtor).toHaveBeenCalledTimes(1);
    });

    // A socket that survived an app suspension reads as OPEN with a dead peer,
    // so the failed liveness check is the only signal it is gone (refs #274).
    it('reconnectNow(force) replaces a socket the state still calls connected', async () => {
      const stale = await connectAndAuth();

      service.reconnectNow(true);

      expect(wsCtor).toHaveBeenCalledTimes(2);
      expect(stale.readyState).toBe(MockWebSocket.CLOSED);
    });

    it('ignores the stale socket closing after a forced reconnect', async () => {
      const stale = await connectAndAuth();
      service.reconnectNow(true);

      // The old socket's close event arrives late; it must not schedule a
      // second reconnect on top of the one already running.
      stale._triggerClose(false, 1006);
      await vi.advanceTimersByTimeAsync(300_000);

      expect(wsCtor).toHaveBeenCalledTimes(2);
    });

    it('schedules a reconnect when the WebSocket constructor throws', async () => {
      (wsCtor as unknown as ReturnType<typeof vi.fn>).mockImplementationOnce(function () {
        throw new Error('SecurityError: blocked scheme');
      });

      await service.connect(testConfig, providers);
      expect(service.getState()).toBe('error');

      // Nothing produced a close event, so only the catch can retry
      await vi.advanceTimersByTimeAsync(3000);
      expect(wsCtor).toHaveBeenCalledTimes(2);
    });

    it('does not auto-reconnect after auth failure', async () => {
      const connectPromise = service.connect(testConfig);
      const ws = wsCtor.instances[0];
      ws._triggerOpen();

      // Auth fails: _handleMessage calls disconnect() which sets intentionalDisconnect
      ws._triggerMessage({ event: 'auth', status: 'Fail', reason: 'Bad credentials' });
      await connectPromise;

      // disconnect() was called, so no auto-reconnect should happen
      await vi.advanceTimersByTimeAsync(300_000);
      expect(wsCtor).toHaveBeenCalledTimes(1);
    });
  });

  describe('Auth timeout', () => {
    it('closes socket and sets error state on auth timeout', async () => {
      const connectPromise = service.connect(testConfig);
      const ws = wsCtor.instances[0];
      ws._triggerOpen();

      // Don't send auth response: let it time out
      await vi.advanceTimersByTimeAsync(20_000);
      await connectPromise;

      // State should be error (set by timeout before catch block)
      expect(service.getState()).toBe('error');
    });

    // The timeout used to null `this.ws` before closing, so the close event
    // failed the handler's identity guard and no reconnect was ever scheduled:
    // the app sat in 'error' until the user tapped Connect (refs #274).
    it('still reconnects after the socket closes following an auth timeout', async () => {
      const connectPromise = service.connect(testConfig);
      const ws = wsCtor.instances[0];
      ws._triggerOpen();

      await vi.advanceTimersByTimeAsync(20_000);
      await connectPromise;

      ws._triggerClose(false, 1006);
      await vi.advanceTimersByTimeAsync(3000);

      expect(wsCtor).toHaveBeenCalledTimes(2);
    });

    // Suspending the app kills the socket while the WebView's timers are
    // frozen, so this timeout routinely fires on an already-CLOSED socket.
    // close() on it emits no event, so nothing but the timeout can retry.
    it('retries when the auth timeout finds the socket already closed', async () => {
      const connectPromise = service.connect(testConfig);
      const ws = wsCtor.instances[0];
      ws._triggerOpen();

      // Peer went away during suspension: closed, with no close event delivered
      ws.readyState = MockWebSocket.CLOSED;

      await vi.advanceTimersByTimeAsync(20_000);
      await connectPromise;

      await vi.advanceTimersByTimeAsync(3000);
      expect(wsCtor).toHaveBeenCalledTimes(2);
    });

    // reconnectNow drops the socket without routing through _handleClose, so
    // it must settle the pending auth too: the abandoned 20s timeout would
    // otherwise close the healthy replacement socket (refs #274).
    it('does not let an abandoned auth timeout close the replacement socket', async () => {
      const connectPromise = service.connect(testConfig);
      wsCtor.instances[0]._triggerOpen();

      // 5s in, a resume forces a fresh attempt that authenticates
      await vi.advanceTimersByTimeAsync(5000);
      service.reconnectNow(true);
      const replacement = wsCtor.instances[1];
      replacement._triggerOpen();
      replacement._triggerMessage({ event: 'auth', status: 'Success', version: '1.0' });

      // The abandoned attempt settles without reporting over the live one
      await connectPromise;
      expect(service.getState()).toBe('connected');

      // Past the abandoned attempt's 20s auth timeout
      await vi.advanceTimersByTimeAsync(20_000);

      expect(service.getState()).toBe('connected');
      expect(replacement.readyState).toBe(MockWebSocket.OPEN);
      expect(wsCtor).toHaveBeenCalledTimes(2);
    });
  });

  describe('Liveness check', () => {
    it('checkAlive returns false when not connected', async () => {
      const alive = await service.checkAlive();
      expect(alive).toBe(false);
    });

    it('checkAlive returns true when server responds', async () => {
      const ws = await connectAndAuth();

      const alivePromise = service.checkAlive(5000);

      // Simulate server responding to version request
      ws._triggerMessage({ event: 'control', type: 'version', version: '1.0' });

      const alive = await alivePromise;
      expect(alive).toBe(true);
    });

    it('checkAlive returns false on timeout', async () => {
      await connectAndAuth();

      const alivePromise = service.checkAlive(3000);

      // Don't respond: let it time out
      await vi.advanceTimersByTimeAsync(3000);

      const alive = await alivePromise;
      expect(alive).toBe(false);
    });
  });

  describe('Event handling', () => {
    it('notifies event listeners on alarm messages', async () => {
      const listener = vi.fn();
      service.onEvent(listener);

      const ws = await connectAndAuth();

      ws._triggerMessage({
        event: 'alarm',
        status: 'Success',
        events: [
          {
            MonitorId: 1,
            MonitorName: 'Front Door',
            EventId: 42,
            Cause: 'Motion',
            Name: 'Front Door',
          },
        ],
      });

      // Flush microtasks: _handleMessage is async and awaits the auth store
      await vi.advanceTimersByTimeAsync(0);

      expect(listener).toHaveBeenCalledTimes(1);
      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({ EventId: 42, MonitorName: 'Front Door' }),
      );
    });

    it('builds the image URL via injected providers when the server sends no Picture', async () => {
      const listener = vi.fn();
      service.onEvent(listener);

      const ws = await connectAndAuth();

      ws._triggerMessage({
        event: 'alarm',
        status: 'Success',
        events: [
          { MonitorId: 1, MonitorName: 'Front Door', EventId: 42, Cause: 'Motion', Name: 'Front Door' },
        ],
      });

      await vi.advanceTimersByTimeAsync(0);

      expect(providers.getFreshAccessToken).toHaveBeenCalledTimes(1);
      expect(providers.buildEventImageUrl).toHaveBeenCalledWith(42, 'fresh-token');
      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({
          EventId: 42,
          ImageUrl: 'http://built.example/image?eid=42&token=fresh-token',
        }),
      );
    });

    it('prefers the server-provided Picture over the injected builder', async () => {
      const listener = vi.fn();
      service.onEvent(listener);

      const ws = await connectAndAuth();

      ws._triggerMessage({
        event: 'alarm',
        status: 'Success',
        events: [
          {
            MonitorId: 1,
            MonitorName: 'Front Door',
            EventId: 43,
            Cause: 'Motion',
            Name: 'Front Door',
            Picture: 'http://server.example/picture.jpg',
          },
        ],
      });

      await vi.advanceTimersByTimeAsync(0);

      expect(providers.buildEventImageUrl).not.toHaveBeenCalled();
      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({ EventId: 43, ImageUrl: 'http://server.example/picture.jpg' }),
      );
    });

    it('leaves ImageUrl unset when no providers were injected', async () => {
      const listener = vi.fn();
      service.onEvent(listener);

      // Connect without providers (default providers build no URL)
      const connectPromise = service.connect(testConfig);
      const ws = wsCtor.instances[0];
      ws._triggerOpen();
      ws._triggerMessage({ event: 'auth', status: 'Success', version: '1.0' });
      await connectPromise;

      ws._triggerMessage({
        event: 'alarm',
        status: 'Success',
        events: [{ MonitorId: 1, MonitorName: 'Test', EventId: 7, Cause: 'Motion', Name: 'Test' }],
      });

      await vi.advanceTimersByTimeAsync(0);

      expect(listener).toHaveBeenCalledTimes(1);
      const received = listener.mock.calls[0][0];
      expect(received.EventId).toBe(7);
      expect(received.ImageUrl).toBeUndefined();
    });

    it('unsubscribe removes event listener', async () => {
      const listener = vi.fn();
      const unsubscribe = service.onEvent(listener);

      const ws = await connectAndAuth();
      unsubscribe();

      ws._triggerMessage({
        event: 'alarm',
        status: 'Success',
        events: [{ MonitorId: 1, MonitorName: 'Test', EventId: 1, Cause: 'Motion', Name: 'Test' }],
      });

      // Flush microtasks: _handleMessage is async and awaits the auth store
      await vi.advanceTimersByTimeAsync(0);

      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('Keepalive ping', () => {
    it('sends version request every 60 seconds', async () => {
      const ws = await connectAndAuth();

      expect(providers.getKeepaliveIntervalMs).toHaveBeenCalled();
      ws.send.mockClear();

      await vi.advanceTimersByTimeAsync(60_000);

      expect(ws.send).toHaveBeenCalledTimes(1);
      const sentMessage = JSON.parse(ws.send.mock.calls[0][0]);
      expect(sentMessage.event).toBe('control');
      expect(sentMessage.data.type).toBe('version');
    });

    it('uses the injected keepalive interval', async () => {
      providers.getKeepaliveIntervalMs.mockReturnValue(5_000);
      const ws = await connectAndAuth();

      ws.send.mockClear();

      await vi.advanceTimersByTimeAsync(5_000);
      expect(ws.send).toHaveBeenCalledTimes(1);

      await vi.advanceTimersByTimeAsync(5_000);
      expect(ws.send).toHaveBeenCalledTimes(2);
    });
  });

  describe('Per-profile registry (refs #337)', () => {
    it('getNotificationService returns same instance for the same profile id', () => {
      const a = getNotificationService('profile-1');
      const b = getNotificationService('profile-1');
      expect(a).toBe(b);
    });

    it('getNotificationService returns a distinct instance per profile id', () => {
      const a = getNotificationService('profile-1');
      const b = getNotificationService('profile-2');
      expect(a).not.toBe(b);
    });

    it('resetNotificationService creates a new instance for that profile only', () => {
      const a = getNotificationService('profile-1');
      const other = getNotificationService('profile-2');
      resetNotificationService('profile-1');
      const b = getNotificationService('profile-1');
      expect(a).not.toBe(b);
      expect(getNotificationService('profile-2')).toBe(other);
    });

    it('resetAllNotificationServices tears down every profile', () => {
      const a = getNotificationService('profile-1');
      const b = getNotificationService('profile-2');

      resetAllNotificationServices();

      expect(getNotificationService('profile-1')).not.toBe(a);
      expect(getNotificationService('profile-2')).not.toBe(b);
    });
  });
});
