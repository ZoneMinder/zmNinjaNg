/**
 * Add-server, end to end against the real stores and a scripted server.
 *
 * Two things the old flow did that a user paid for on every first connect:
 * it logged in twice (discovery logged in to read ZM_PATH_ZMS and threw the
 * token away, then the form logged in again; ZoneMinder's login.json hashes
 * the password server-side at ~0.6s a call), and it slept a fixed second
 * before navigating. Both are asserted here as what the server saw and when
 * the user moved on, not as which function was called.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../../api/store-gates', () => import('../../tests/fake-store-gates'));
vi.mock('../../lib/security/secureStorage', () => import('../../tests/fake-secure-storage'));
const navigateSpy = vi.fn();
vi.mock('react-router-dom', () => ({
  useNavigate: () => navigateSpy,
  useSearchParams: () => [new URLSearchParams('returnTo=/monitors')],
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (k: string) => k }) }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() } }));
// The stream-path frame check (refs #613) goes through lib/http.
const httpGet = vi.fn();
vi.mock('../../lib/http', async (orig) => ({
  ...(await orig<typeof import('../../lib/http')>()),
  httpGet: (...args: unknown[]) => httpGet(...args),
}));
// Image loads answer from the same fake server as httpGet (refs #629).
vi.mock('../../lib/zm/image-load', async () => {
  const { imageFromHttp } = await import('../../tests/fake-image-load');
  return { loadImage: (url: string) => imageFromHttp(httpGet, url) };
});

// Whether the native layer is trusting any certificate right now, and the
// certificate the server presents (null: it can't be read).
const sslTrust = vi.hoisted(() => ({
  trustAll: false,
  cert: null as null | { fingerprint: string; subject: string; issuer: string; expiry: string },
}));
vi.mock('../../plugins/ssl-trust', () => ({
  SSLTrust: {
    enable: async () => { sslTrust.trustAll = true; },
    disable: async () => { sslTrust.trustAll = false; },
    setTrustedFingerprints: async () => undefined,
    getServerCertFingerprint: async () => {
      if (!sslTrust.cert) throw new Error('no certificate');
      return sslTrust.cert;
    },
  },
}));

import { toast } from 'sonner';
import ProfileForm from '../ProfileForm';
import { seedProfiles, resetProfileFixture, fakeApiClient } from '../../tests/profile-fixture';
import { installDefaultApiClient, resetFakeStoreGates, createStoreApiClient } from '../../tests/fake-store-gates';
import { useProfileStore } from '../../stores/profile';
import { useAuthStore } from '../../stores/auth';
import { useSettingsStore } from '../../stores/settings';
import { imageLoads } from '../../tests/fake-image-load';
import { HTTP_FALLBACK_TOAST_MS } from '../../lib/zmninja-ng-constants';

const server = (zmsPath = '/zm/cgi-bin/nph-zms', extra: Record<string, unknown> = {}) =>
  fakeApiClient({
    '/host/getVersion.json': { version: '1.36.0', apiversion: '2.0' },
    '/host/login.json': {
      access_token: 'tok', access_token_expires: 3600,
      refresh_token: 'ref', refresh_token_expires: 86400,
      version: '1.36.0', apiversion: '2.0',
    },
    'ZM_PATH_ZMS': { config: { Value: zmsPath } },
    'ZM_GO2RTC_PATH': { config: { Value: '' } },
    '/servers.json': { servers: [] },
    ...extra,
  });

describe('ProfileForm add-server', () => {
  let client: ReturnType<typeof server>;

  beforeEach(() => {
    seedProfiles([], { current: null });
    client = server();
    installDefaultApiClient(client);
    navigateSpy.mockClear();
    vi.mocked(toast.warning).mockClear();
  });
  afterEach(() => {
    resetProfileFixture();
    resetFakeStoreGates();
  });

  // The background glow hangs off the right edge, and the page scrolls, so
  // the glow made it swipe sideways unless clipped (refs #587).
  it('clips the background glow so the page does not scroll sideways', () => {
    render(<ProfileForm />);
    expect(screen.getByTestId('setup-background').className).toContain('overflow-hidden');
  });

  // A min-height root grows to fit the form, so nothing scrolls and iOS has
  // nothing to move when the keyboard covers a field (refs #587).
  it('scrolls inside a screen-high page so iOS can lift a field above the keyboard', () => {
    render(<ProfileForm />);
    const page = screen.getByTestId('setup-background').parentElement!;
    expect(page.className).toMatch(/\bh-dvh\b/);
    expect(page.className).not.toContain('min-h-screen');
  });

  it('logs in once, saves the profile, and moves on without a pause', async () => {
    const user = userEvent.setup();
    render(<ProfileForm />);

    await user.clear(screen.getByTestId('setup-portal-url'));
    await user.type(screen.getByTestId('setup-portal-url'), 'http://zm.example.com');
    await user.type(screen.getByTestId('setup-username'), 'admin');
    await user.type(screen.getByTestId('setup-password'), 'pw');
    await user.click(screen.getByTestId('connect-button'));

    // The destination page is the confirmation; no fixed sleep in between.
    await waitFor(() => expect(navigateSpy).toHaveBeenCalledWith('/monitors'), { timeout: 900 });

    const logins = client.calls.filter((c) => c.method === 'POST' && c.url.includes('/host/login.json'));
    expect(logins).toHaveLength(1);

    const profile = useProfileStore.getState().profiles[0];
    expect(profile?.cgiUrl).toBe('http://zm.example.com/zm/cgi-bin/nph-zms');
    expect(useAuthStore.getState().slices[profile.id]?.accessToken).toBe('tok');
    expect(toast.warning).not.toHaveBeenCalled();
  });

  // The form turns on self-signed trust for the server it is testing before
  // that server is saved. A test that fails must turn it back off, or the
  // whole app keeps trusting any certificate and API calls work while images
  // in the WebView are still refused.
  it('turns self-signed trust back off when the connection test fails', async () => {
    const { Platform } = await import('../../lib/platform');
    const native = vi.spyOn(Platform, 'isNative', 'get').mockReturnValue(true);
    let enabledDuringTest = false;
    installDefaultApiClient(fakeApiClient({}));
    try {
      const user = userEvent.setup();
      render(<ProfileForm />);
      await user.clear(screen.getByTestId('setup-portal-url'));
      await user.type(screen.getByTestId('setup-portal-url'), 'https://zm.example.com');
      await user.click(screen.getByTestId('setup-self-signed-certs-switch'));
      await user.click(screen.getByTestId('connect-button'));
      await waitFor(() => { if (sslTrust.trustAll) enabledDuringTest = true; expect(enabledDuringTest).toBe(true); });

      // The failed test offers "save anyway" once it has finished.
      await screen.findByTestId('setup-save-anyway', {}, { timeout: 5000 });
      expect(navigateSpy).not.toHaveBeenCalled();
      expect(sslTrust.trustAll).toBe(false);
    } finally {
      native.mockRestore();
    }
  });

  // Android loads tile images in the WebView, which refuses a self-signed
  // certificate until its fingerprint is pinned. So the trust question comes
  // as soon as the API answers: before the login sends the password and
  // before the stream path is checked with an image (refs #629).
  describe('with "Allow Self-Signed Certificates" on a phone', () => {
    const frame = { status: 200, statusText: '', data: '', headers: { 'content-type': 'image/jpeg' } };
    let native: { mockRestore: () => void };
    beforeEach(async () => {
      const { Platform } = await import('../../lib/platform');
      native = vi.spyOn(Platform, 'isNative', 'get').mockReturnValue(true);
      client = server('/zm/cgi-bin/nph-zms', {
        '/monitors.json': { monitors: [{ Monitor: { Id: '4', Capturing: 'Always' } }] },
      });
      installDefaultApiClient(client);
      httpGet.mockResolvedValue(frame);
      imageLoads.length = 0;
    });
    afterEach(() => {
      native.mockRestore();
      sslTrust.cert = null;
      httpGet.mockReset();
    });

    const connect = async () => {
      const user = userEvent.setup();
      render(<ProfileForm />);
      await user.clear(screen.getByTestId('setup-portal-url'));
      await user.type(screen.getByTestId('setup-portal-url'), 'https://zm.example.com');
      await user.type(screen.getByTestId('setup-username'), 'admin');
      await user.type(screen.getByTestId('setup-password'), 'pw');
      await user.click(screen.getByTestId('setup-self-signed-certs-switch'));
      await user.click(screen.getByTestId('connect-button'));
      return user;
    };
    const logins = () => client.calls.filter((c) => c.method === 'POST' && c.url.includes('/host/login.json'));

    it('asks to trust the certificate before logging in or checking the stream', async () => {
      sslTrust.cert = { fingerprint: 'AA:BB', subject: 'CN=zm', issuer: 'CN=zm', expiry: '2030-01-01' };
      const user = await connect();

      await screen.findByTestId('cert-trust-dialog');
      expect(logins()).toEqual([]);
      expect(imageLoads).toEqual([]);

      await user.click(screen.getByTestId('cert-trust-confirm'));
      await waitFor(() => expect(navigateSpy).toHaveBeenCalledWith('/monitors'), { timeout: 3000 });
      expect(imageLoads.length).toBeGreaterThan(0);
      const profile = useProfileStore.getState().profiles[0];
      expect(useSettingsStore.getState().getProfileSettings(profile.id).trustedCertFingerprint).toBe('AA:BB');
    });

    // The switch shows for any address, and an http server has no certificate.
    it('skips the certificate question for an http server', async () => {
      const user = userEvent.setup();
      render(<ProfileForm />);
      await user.clear(screen.getByTestId('setup-portal-url'));
      await user.type(screen.getByTestId('setup-portal-url'), 'http://zm.example.com');
      await user.type(screen.getByTestId('setup-username'), 'admin');
      await user.type(screen.getByTestId('setup-password'), 'pw');
      await user.click(screen.getByTestId('setup-self-signed-certs-switch'));
      await user.click(screen.getByTestId('connect-button'));

      await waitFor(() => expect(navigateSpy).toHaveBeenCalledWith('/monitors'), { timeout: 3000 });
      expect(useProfileStore.getState().profiles[0]?.portalUrl).toBe('http://zm.example.com/zm');
    });

    it('stops setup when it cannot read the certificate', async () => {
      await connect();

      expect((await screen.findByText('setup.cert_fetch_failed')).textContent).toBe('setup.cert_fetch_failed');
      expect(navigateSpy).not.toHaveBeenCalled();
      expect(logins()).toEqual([]);
      expect(useProfileStore.getState().profiles).toEqual([]);
      expect(sslTrust.trustAll).toBe(false);
    });
  });

  // A self-signed certificate with the switch off fails every API probe, which
  // reads as "API not found". The error says what to try (refs #629).
  it('[A49] says in the user\'s language that no API answered, and suggests the self-signed switch', async () => {
    installDefaultApiClient(fakeApiClient({}));
    const user = userEvent.setup();
    render(<ProfileForm />);
    await user.clear(screen.getByTestId('setup-portal-url'));
    await user.type(screen.getByTestId('setup-portal-url'), 'https://zm.example.com');
    await user.click(screen.getByTestId('connect-button'));

    const hint = await screen.findByText(/setup\.self_signed_hint/, {}, { timeout: 8000 });
    expect(hint.textContent).toBe('setup.api_not_found setup.self_signed_hint');
   }, 10_000);

  // The failure was a plain div with no toast, so a screen reader user heard
  // nothing after pressing Connect (refs #643 P8-11).
  it('[A38] announces a failed connection as an alert', async () => {
    installDefaultApiClient(fakeApiClient({}));
    const user = userEvent.setup();
    render(<ProfileForm />);
    await user.clear(screen.getByTestId('setup-portal-url'));
    await user.type(screen.getByTestId('setup-portal-url'), 'https://zm.example.com');
    await user.click(screen.getByTestId('connect-button'));

    const alert = await screen.findByRole('alert', {}, { timeout: 8000 });
    expect(alert.textContent).toMatch(/^setup\.api_not_found/);
  }, 10_000);

  // ZM 1.39.45 answers an empty ZM_PATH_ZMS (refs #584, #603): the saved path
  // is a guess, and the user hears so after the form moves on.
  it('warns that the stream path is a guess when the server reports none', async () => {
    client = server('');
    installDefaultApiClient(client);
    const user = userEvent.setup();
    render(<ProfileForm />);

    await user.clear(screen.getByTestId('setup-portal-url'));
    await user.type(screen.getByTestId('setup-portal-url'), 'http://zm.example.com');
    await user.type(screen.getByTestId('setup-username'), 'admin');
    await user.type(screen.getByTestId('setup-password'), 'pw');
    await user.click(screen.getByTestId('connect-button'));

    await waitFor(() => expect(navigateSpy).toHaveBeenCalledWith('/monitors'));
    // Long enough to read a URL; a few seconds was missed (refs #603).
    expect(toast.warning).toHaveBeenCalledWith('setup.cgi_url_guessed', { duration: 15_000, closeButton: true });
    // Kept on the profile, so the edit dialog can still say so later.
    expect(useProfileStore.getState().profiles[0]?.cgiUrlGuessed).toBe(true);
  });

  it('[A13] says the profile uses http when no scheme was typed and only http answered', async () => {
    const gate = vi.mocked(createStoreApiClient);
    const original = gate.getMockImplementation()!;
    gate.mockImplementation((base) => (base.startsWith('https://') ? fakeApiClient() : client));
    try {
      const user = userEvent.setup();
      render(<ProfileForm />);

      await user.clear(screen.getByTestId('setup-portal-url'));
      await user.type(screen.getByTestId('setup-portal-url'), 'zm.example.com');
      await user.type(screen.getByTestId('setup-username'), 'admin');
      await user.type(screen.getByTestId('setup-password'), 'pw');
      await user.click(screen.getByTestId('connect-button'));

      await waitFor(() => expect(navigateSpy).toHaveBeenCalledWith('/monitors'));
      expect(useProfileStore.getState().profiles[0]?.portalUrl).toBe('http://zm.example.com/zm');
      expect(toast.warning).toHaveBeenCalledWith('setup.http_fallback', { duration: HTTP_FALLBACK_TOAST_MS, closeButton: true });
    } finally {
      gate.mockImplementation(original);
    }
  });

  it('[A13] says nothing about http when the user typed http://', async () => {
    const user = userEvent.setup();
    render(<ProfileForm />);

    await user.clear(screen.getByTestId('setup-portal-url'));
    await user.type(screen.getByTestId('setup-portal-url'), 'http://zm.example.com');
    await user.click(screen.getByTestId('connect-button'));

    await waitFor(() => expect(navigateSpy).toHaveBeenCalledWith('/monitors'));
    expect(toast.warning).not.toHaveBeenCalledWith('setup.http_fallback', expect.anything());
  });

  // Discovery asked both stream URLs for a frame and got none (refs #613).
  it('warns when neither streaming URL returned a frame', async () => {
    client = server('/zm/cgi-bin/nph-zms', {
      '/monitors.json': { monitors: [{ Monitor: { Id: '4', Capturing: 'Always' } }] },
    });
    installDefaultApiClient(client);
    httpGet.mockResolvedValue({ status: 404, statusText: '', data: '', headers: { 'content-type': 'text/html' } });
    const user = userEvent.setup();
    render(<ProfileForm />);

    await user.clear(screen.getByTestId('setup-portal-url'));
    await user.type(screen.getByTestId('setup-portal-url'), 'http://zm.example.com');
    await user.type(screen.getByTestId('setup-username'), 'admin');
    await user.type(screen.getByTestId('setup-password'), 'pw');
    await user.click(screen.getByTestId('connect-button'));

    await waitFor(() => expect(navigateSpy).toHaveBeenCalledWith('/monitors'));
    expect(toast.warning).toHaveBeenCalledWith('setup.cgi_url_unverified', { duration: 15_000, closeButton: true });
    expect(useProfileStore.getState().profiles[0]?.cgiUrlGuessed).toBe(true);
  });

  // A failed connect used to leave nothing to do but try again (refs #613).
  it('saves a profile whose login fails when the user asks to save anyway', async () => {
    client = server('/zm/cgi-bin/nph-zms', {
      '/host/login.json': () => { throw Object.assign(new Error('Unauthorized'), { status: 401 }); },
    });
    installDefaultApiClient(client);
    const user = userEvent.setup();
    render(<ProfileForm />);

    await user.clear(screen.getByTestId('setup-portal-url'));
    await user.type(screen.getByTestId('setup-portal-url'), 'http://zm.example.com');
    await user.type(screen.getByTestId('setup-username'), 'admin');
    await user.type(screen.getByTestId('setup-password'), 'wrong');
    await user.click(screen.getByTestId('connect-button'));
    await user.click(await screen.findByTestId('setup-save-anyway'));

    await waitFor(() => expect(navigateSpy).toHaveBeenCalledWith('/monitors'));
    const profile = useProfileStore.getState().profiles[0];
    expect(profile).toMatchObject({
      portalUrl: 'http://zm.example.com/zm',
      apiUrl: 'http://zm.example.com/zm/api',
      cgiUrl: 'http://zm.example.com/zm/cgi-bin/nph-zms',
      username: 'admin',
    });
    expect(useAuthStore.getState().slices[profile.id]?.accessToken ?? null).toBeNull();
  });

  it('[A82] says the profile uses http when save anyway keeps an http-only server', async () => {
    client = server('/zm/cgi-bin/nph-zms', {
      '/host/login.json': () => { throw Object.assign(new Error('Unauthorized'), { status: 401 }); },
    });
    const gate = vi.mocked(createStoreApiClient);
    const original = gate.getMockImplementation()!;
    gate.mockImplementation((base) => (base.startsWith('https://') ? fakeApiClient() : client));
    try {
      const user = userEvent.setup();
      render(<ProfileForm />);

      await user.clear(screen.getByTestId('setup-portal-url'));
      await user.type(screen.getByTestId('setup-portal-url'), 'zm.example.com');
      await user.type(screen.getByTestId('setup-username'), 'admin');
      await user.type(screen.getByTestId('setup-password'), 'wrong');
      await user.click(screen.getByTestId('connect-button'));
      await user.click(await screen.findByTestId('setup-save-anyway'));

      await waitFor(() => expect(navigateSpy).toHaveBeenCalledWith('/monitors'));
      expect(useProfileStore.getState().profiles[0]?.portalUrl).toBe('http://zm.example.com/zm');
      expect(toast.warning).toHaveBeenCalledWith('setup.http_fallback', { duration: HTTP_FALLBACK_TOAST_MS, closeButton: true });
    } finally {
      gate.mockImplementation(original);
    }
  });
});
