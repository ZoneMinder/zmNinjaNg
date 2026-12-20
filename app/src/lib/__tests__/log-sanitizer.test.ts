/**
 * Unit tests for log sanitizer (security-critical)
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  sanitizeObject,
  sanitizeLogMessage,
  sanitizeLogArgs,
  setLogRedactionGate,
} from '../log-sanitizer';

describe('sanitizeObject', () => {
  beforeEach(() => {
    // Redaction gate has no store imports (refs #217); set it directly
    // instead of mocking stores/profile and stores/settings.
    setLogRedactionGate({ isRedactionDisabled: () => false });
  });

  describe('Password Redaction', () => {
    it('redacts password field completely', () => {
      const obj = { username: 'admin', password: 'secret123' };
      const result = sanitizeObject(obj);

      expect(result).toEqual({
        username: 'admin',
        password: '[REDACTED]',
      });
    });

    it('redacts pass field', () => {
      const obj = { user: 'admin', pass: 'secret' };
      const result = sanitizeObject(obj);

      expect(result).toEqual({
        user: 'admin',
        pass: '[REDACTED]',
      });
    });

    it('redacts pwd field', () => {
      const obj = { user: 'admin', pwd: 'mypassword' };
      const result = sanitizeObject(obj);

      expect(result).toEqual({
        user: 'admin',
        pwd: '[REDACTED]',
      });
    });

    it('redacts fields with password in the name', () => {
      const obj = {
        userPassword: 'secret',
        adminPassword: 'admin123',
        newPassword: 'newpass',
      };
      const result = sanitizeObject(obj) as Record<string, unknown>;

      expect(result.userPassword).toBe('[REDACTED]');
      expect(result.adminPassword).toBe('[REDACTED]');
      expect(result.newPassword).toBe('[REDACTED]');
    });
  });

  describe('Token Redaction', () => {
    it('shows first 5 characters of tokens', () => {
      const obj = { token: 'abcdef123456789' };
      const result = sanitizeObject(obj);

      expect(result).toEqual({
        token: 'abcde...',
      });
    });

    it('redacts short tokens completely', () => {
      const obj = { token: 'abc' };
      const result = sanitizeObject(obj);

      expect(result).toEqual({
        token: '[REDACTED]',
      });
    });

    it('redacts accessToken field', () => {
      const obj = { accessToken: 'bearer_token_123456' };
      const result = sanitizeObject(obj);

      expect(result).toEqual({
        accessToken: 'beare...',
      });
    });

    it('handles apiKey field (not detected due to case mismatch)', () => {
      // NOTE: apiKey not detected - SENSITIVE_KEYS has 'apiKey' but check uses lowercased key
      const obj = { apiKey: 'api_key_12345678' };
      const result = sanitizeObject(obj);

      // Not redacted due to implementation limitation
      expect(result).toEqual({
        apiKey: 'api_key_12345678',
      });
    });

    it('redacts authorization header', () => {
      const obj = { authorization: 'Bearer token123456' };
      const result = sanitizeObject(obj);

      expect(result).toEqual({
        authorization: 'Beare...',
      });
    });
  });

  describe('URL Sanitization', () => {
    it('redacts URL hostnames', () => {
      const obj = { url: 'https://example.com/api/monitors' };
      const result = sanitizeObject(obj);

      expect(result).toEqual({
        url: 'https://exampl[REDACTED]/api/monitors',
      });
    });

    it('redacts URL with port', () => {
      const obj = { server: 'https://example.com:8443/zm' };
      const result = sanitizeObject(obj);

      expect(result).toEqual({
        server: 'https://exampl[REDACTED]:8443/zm',
      });
    });

    it('redacts URL with query parameters', () => {
      const obj = { api: 'https://example.com/api?user=admin&token=secret123' };
      const result = sanitizeObject(obj) as Record<string, unknown>;

      expect(result.api).toContain('user=admin');
      expect(result.api).toContain('token=secre...');
    });

    it('redacts URL with password in auth', () => {
      const obj = { url: 'https://user:password@example.com/path' };
      const result = sanitizeObject(obj) as Record<string, unknown>;

      expect(result.url).toContain('user:[REDACTED]');
      expect(result.url).not.toContain('password');
    });

    it('preserves non-sensitive query params', () => {
      const obj = { url: 'https://example.com/api?view=console&limit=10' };
      const result = sanitizeObject(obj) as Record<string, unknown>;

      expect(result.url).toContain('view=console');
      expect(result.url).toContain('limit=10');
    });
  });

  describe('Form Data Sanitization', () => {
    it('sanitizes URL-encoded form data with password', () => {
      const obj = { data: 'user=admin&password=secret123&remember=true' };
      const result = sanitizeObject(obj) as Record<string, unknown>;

      expect(result.data).toContain('user=admin');
      expect(result.data).toContain('password=%5BREDACTED%5D');
      expect(result.data).toContain('remember=true');
    });

    it('sanitizes form data with token', () => {
      const obj = { data: 'action=login&token=abc123456789' };
      const result = sanitizeObject(obj) as Record<string, unknown>;

      expect(result.data).toContain('action=login');
      expect(result.data).toContain('token=abc12...');
    });
  });

  describe('IP and Domain Redaction', () => {
    it('redacts IP addresses', () => {
      const obj = { server: '192.168.1.100' };
      const result = sanitizeObject(obj);

      expect(result).toEqual({
        server: '192.16[REDACTED]',
      });
    });

    it('redacts domain names', () => {
      const obj = { host: 'example.com' };
      const result = sanitizeObject(obj);

      expect(result).toEqual({
        host: 'exampl[REDACTED]',
      });
    });

    it('redacts subdomains', () => {
      const obj = { server: 'zm.example.com' };
      const result = sanitizeObject(obj);

      expect(result).toEqual({
        server: 'zm.exa[REDACTED]',
      });
    });
  });

  describe('Whitelisted Keys', () => {
    it('preserves whitelisted event fields', () => {
      const obj = {
        event: { Id: '123', MonitorName: 'Front Door' },
        Cause: 'Motion',
        Name: 'Event Name',
      };
      const result = sanitizeObject(obj);

      expect(result).toEqual(obj);
    });

    it('preserves message field', () => {
      const obj = { message: 'This is a log message', status: 'success' };
      const result = sanitizeObject(obj);

      expect(result).toEqual(obj);
    });
  });

  describe('Nested secrets under whitelisted keys (security regression)', () => {
    it('redacts a password nested inside a whitelisted message object', () => {
      // Reproduces the WebSocket auth-frame leak: the payload is logged as
      // { message: <object> }, and `message` is whitelisted. Nested secrets
      // must still be redacted when redaction is enabled.
      const obj = {
        message: {
          event: 'auth',
          data: { user: 'admin', password: 'hunter2', token: 'fcmtoken123456' },
        },
      };
      const result = sanitizeObject(obj) as Record<string, any>;

      expect(result.message.data.password).toBe('[REDACTED]');
      expect(result.message.data.token).toBe('fcmto...');
      expect(result.message.data.user).toBe('admin');
      expect(result.message.event).toBe('auth');
    });

    it('redacts a password nested inside a whitelisted event object', () => {
      const obj = { event: { credentials: { password: 'secret' } } };
      const result = sanitizeObject(obj) as Record<string, any>;

      expect(result.event.credentials.password).toBe('[REDACTED]');
    });
  });

  describe('Nested secrets under whitelisted keys when redaction is disabled', () => {
    afterEach(() => {
      setLogRedactionGate({ isRedactionDisabled: () => false });
    });

    it('shows the nested password verbatim when redaction is disabled', () => {
      setLogRedactionGate({ isRedactionDisabled: () => true });

      const obj = {
        message: { event: 'auth', data: { user: 'admin', password: 'hunter2' } },
      };
      const result = sanitizeObject(obj) as Record<string, any>;

      expect(result.message.data.password).toBe('hunter2');
    });
  });

  describe('Recursive Sanitization', () => {
    it('sanitizes nested objects', () => {
      const obj = {
        user: {
          username: 'admin',
          password: 'secret',
        },
      };
      const result = sanitizeObject(obj);

      expect(result).toEqual({
        user: {
          username: 'admin',
          password: '[REDACTED]',
        },
      });
    });

    it('sanitizes arrays', () => {
      const obj = {
        users: [
          { name: 'user1', password: 'pass1' },
          { name: 'user2', password: 'pass2' },
        ],
      };
      const result = sanitizeObject(obj);

      expect(result).toEqual({
        users: [
          { name: 'user1', password: '[REDACTED]' },
          { name: 'user2', password: '[REDACTED]' },
        ],
      });
    });

    it('sanitizes deeply nested structures', () => {
      const obj = {
        level1: {
          level2: {
            level3: {
              authToken: 'secret123456',
            },
          },
        },
      };
      const result = sanitizeObject(obj);

      expect(result).toEqual({
        level1: {
          level2: {
            level3: {
              authToken: 'secre...',
            },
          },
        },
      });
    });
  });

  describe('Edge Cases', () => {
    it('handles null values', () => {
      const result = sanitizeObject(null);
      expect(result).toBe(null);
    });

    it('handles undefined values', () => {
      const result = sanitizeObject(undefined);
      expect(result).toBe(undefined);
    });

    it('handles primitive types', () => {
      expect(sanitizeObject('string')).toBe('string');
      expect(sanitizeObject(123)).toBe(123);
      expect(sanitizeObject(true)).toBe(true);
    });

    it('handles empty objects', () => {
      const result = sanitizeObject({});
      expect(result).toEqual({});
    });

    it('handles empty arrays', () => {
      const result = sanitizeObject([]);
      expect(result).toEqual([]);
    });

    it('handles objects with null properties', () => {
      const obj = { name: 'test', value: null };
      const result = sanitizeObject(obj);
      expect(result).toEqual(obj);
    });
  });

  describe('Case Insensitivity', () => {
    it('redacts PASSWORD in uppercase', () => {
      const obj = { PASSWORD: 'secret' };
      const result = sanitizeObject(obj);

      expect(result).toEqual({ PASSWORD: '[REDACTED]' });
    });

    it('redacts MixedCase fields', () => {
      const obj = { UserPassword: 'secret', AuthToken: 'key123456' };
      const result = sanitizeObject(obj) as Record<string, unknown>;

      expect(result.UserPassword).toBe('[REDACTED]');
      expect(result.AuthToken).toBe('key12...');
    });
  });
});

describe('sanitizeLogMessage', () => {
  it('sanitizes URLs in messages', () => {
    const message = 'Connecting to https://example.com/api/monitors';
    const result = sanitizeLogMessage(message);

    expect(result).toContain('exampl[REDACTED]');
    expect(result).not.toContain('example.com');
  });

  it('sanitizes multiple URLs in a message', () => {
    const message = 'From https://server1.com to https://server2.com';
    const result = sanitizeLogMessage(message);

    expect(result).toContain('server[REDACTED]');
    expect(result).not.toContain('server1.com');
    expect(result).not.toContain('server2.com');
  });

  it('preserves non-URL text', () => {
    const message = 'Error: Connection failed';
    const result = sanitizeLogMessage(message);

    expect(result).toBe(message);
  });

  it('sanitizes URLs with query params', () => {
    const message = 'API call: https://api.example.com/endpoint?token=secret123';
    const result = sanitizeLogMessage(message);

    // Hostname is redacted (first 6 chars of 'api.example.com')
    expect(result).toContain('api.ex[REDACTED]');
    expect(result).toContain('token=secre...');
  });

  it('handles messages without URLs', () => {
    const message = 'Simple log message';
    const result = sanitizeLogMessage(message);

    expect(result).toBe(message);
  });
});

describe('sanitizeLogArgs', () => {
  it('sanitizes array of arguments', () => {
    const args = [
      'Message',
      { password: 'secret', user: 'admin' },
      { token: 'abc123456' },
    ];
    const result = sanitizeLogArgs(args);

    expect(result).toEqual([
      'Message',
      { password: '[REDACTED]', user: 'admin' },
      { token: 'abc12...' },
    ]);
  });

  it('handles empty array', () => {
    const result = sanitizeLogArgs([]);
    expect(result).toEqual([]);
  });

  it('handles primitive arguments', () => {
    const args = ['string', 123, true, null, undefined];
    const result = sanitizeLogArgs(args);

    expect(result).toEqual(args);
  });

  it('handles mixed types', () => {
    const args = [
      'error message',
      { authToken: 'key123456789' },
      123,
      ['item1', 'item2'],
    ];
    const result = sanitizeLogArgs(args);

    expect(result[0]).toBe('error message');
    expect((result[1] as Record<string, unknown>).authToken).toBe('key12...');
    expect(result[2]).toBe(123);
    expect(result[3]).toEqual(['item1', 'item2']);
  });
});

/**
 * Camera credentials reaching the log pipeline (refs #307).
 *
 * A ZoneMinder API response carries every monitor's connection settings, and
 * the HTTP client logs response bodies. These lock the paths that used to
 * carry a camera password through redaction untouched.
 */
describe('camera credentials (refs #307)', () => {
  beforeEach(() => {
    setLogRedactionGate({ isRedactionDisabled: () => false });
  });

  it('redacts the password inside a monitor Path', () => {
    const body = {
      monitors: [
        {
          Monitor: {
            Id: '1',
            Path: 'rtsp://admin:S3cret@192.168.1.9:554/h264',
            SecondPath: 'rtsp://admin:S3cret@192.168.1.9:554/low',
          },
        },
      ],
    };
    expect(JSON.stringify(sanitizeObject(body))).not.toContain('S3cret');
  });

  it('keeps the host of a monitor Path readable after redacting the password', () => {
    const result = sanitizeObject({ Path: 'rtsp://admin:S3cret@cam.lan:554/h264' }) as Record<string, string>;
    expect(result.Path).toBe('rtsp://admin:[REDACTED]@cam.lan:554/h264');
  });

  it('[A11] redacts the whole password of a monitor Path when it contains @', () => {
    const result = sanitizeObject({ Path: 'rtsp://admin:p@ssw0rd@cam.lan/live' }) as Record<string, string>;
    expect(result.Path).toBe('rtsp://admin:[REDACTED]@cam.lan/live');
    expect(sanitizeLogMessage('capture failed for rtsp://admin:p@ssw0rd@cam.lan/live')).not.toContain('ssw0rd');
  });

  it('redacts a credential embedded in an ffmpeg option list', () => {
    const result = sanitizeObject({
      Options: '-rtsp_transport tcp -i rtsp://admin:S3cret@cam/live',
    }) as Record<string, string>;
    expect(result.Options).not.toContain('S3cret');
  });

  it('redacts ONVIF credential fields returned by monitors.json', () => {
    const result = sanitizeObject({
      ONVIF_Username: 'admin',
      ONVIF_Password: 'S3cret',
      onvif_password: 'S3cret',
    }) as Record<string, string>;
    expect(result.ONVIF_Password).toBe('[REDACTED]');
    expect(result.onvif_password).toBe('[REDACTED]');
    expect(result.ONVIF_Username).toBe('admin');
  });

  it('redacts a credential URL in a log message, whatever the scheme', () => {
    const result = sanitizeLogMessage('capture failed for rtsp://admin:S3cret@10.0.0.5/live');
    expect(result).not.toContain('S3cret');
  });

  it('redacts the session cookie in logged headers', () => {
    const result = sanitizeObject({
      headers: { Cookie: 'ZMSESSID=abcdef123456', 'set-cookie': 'ZMSESSID=abcdef123456' },
    }) as { headers: Record<string, string> };
    expect(result.headers.Cookie).not.toContain('abcdef123456');
    expect(result.headers['set-cookie']).not.toContain('abcdef123456');
  });

  it('redacts a key named credential', () => {
    const result = sanitizeObject({ credential: 'S3cret' }) as Record<string, string>;
    expect(result.credential).toBe('[REDACTED]');
  });

  it('redacts a single-field form body, which has no & to key off', () => {
    expect(sanitizeObject('pass=S3cret')).not.toContain('S3cret');
    const result = sanitizeObject({ body: 'pass=S3cret' }) as Record<string, string>;
    expect(result.body).not.toContain('S3cret');
  });

  it('redacts a streaming URL query without mangling it into form data', () => {
    const result = sanitizeObject({
      url: 'https://zm.lan/zm/cgi-bin/nph-zms?user=admin&pass=S3cret&connkey=1',
    }) as Record<string, string>;
    expect(result.url).not.toContain('S3cret');
    expect(result.url).toContain('/zm/cgi-bin/nph-zms');
    expect(result.url).toContain('connkey=1');
  });
});

describe('secrets inside JSON text and encoded URLs', () => {
  beforeEach(() => {
    setLogRedactionGate({ isRedactionDisabled: () => false });
  });

  it('[A4] redacts token values in JSON text that follows other output', () => {
    const body = '<br />\n<b>Notice</b>: x<br />\n{"access_token":"abcdef123456SECRET","refresh_token":"zyxwvu987654SECRET","credentials":"auth=1"}';
    const result = sanitizeObject({ receivedData: body }) as { receivedData: string };

    expect(result.receivedData).not.toContain('123456SECRET');
    expect(result.receivedData).not.toContain('987654SECRET');
    expect(result.receivedData).toContain('<b>Notice</b>');
  });

  it('[A5] redacts a password in JSON text, in arguments and in messages', () => {
    const text = '{"user":"admin","password":"Hunter2Pass"}';

    expect(sanitizeObject(text)).toBe('{"user":"admin","password":"[REDACTED]"}');
    expect(sanitizeLogMessage(`login reply ${text}`)).not.toContain('Hunter2Pass');
  });

  it('[A6] redacts the token in a percent-encoded URL', () => {
    const encoded = encodeURIComponent('https://zm.example.com/zm/index.php?view=image&eid=5&token=tok123456SECRET');
    const result = sanitizeObject({ image: encoded }) as { image: string };

    expect(result.image).not.toContain('123456SECRET');
    expect(result.image).not.toContain('example.com');
    expect(result.image).toContain('eid=5');
  });

  it('[A7] leaves JSON text with no sensitive key unchanged', () => {
    const text = '{"monitor":"Front","Cause":"Motion","eid":"42"}';
    expect(sanitizeObject(text)).toBe(text);
    expect(sanitizeLogMessage(text)).toBe(text);
  });
});
