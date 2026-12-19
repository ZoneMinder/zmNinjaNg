// @vitest-environment node
import { afterEach, describe, expect, it } from 'vitest';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import tls from 'node:tls';
import { X509Certificate } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startProxyServer, trustExtraCa } from '../../../proxy-server.js';

const servers: http.Server[] = [];

function listening(server: http.Server): Promise<AddressInfo> {
  servers.push(server);
  return new Promise((resolve) => {
    if (server.listening) resolve(server.address() as AddressInfo);
    else server.once('listening', () => resolve(server.address() as AddressInfo));
  });
}

function get(port: number, path: string, headers: Record<string, string>): Promise<{ status: number; type: string; body: string }> {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port, path, headers }, (res) => {
      let body = '';
      res.on('data', (c) => { body += c; });
      res.on('end', () => resolve({ status: res.statusCode ?? 0, type: String(res.headers['content-type']), body }));
    }).on('error', reject);
  });
}

afterEach(async () => {
  await Promise.all(servers.splice(0).map((s) => new Promise((r) => s.close(r))));
});

describe('dev proxy server', () => {
  it('[A8] listens on the loopback address only', async () => {
    const { address } = await listening(startProxyServer(0));
    expect(address).toBe('127.0.0.1');
  });

  it('[A9] removes X-Target-Host before forwarding', async () => {
    let seen: http.IncomingHttpHeaders = {};
    const upstream = http.createServer((req, res) => { seen = req.headers; res.end('ok'); }).listen(0, '127.0.0.1');
    const up = await listening(upstream);
    const proxy = await listening(startProxyServer(0));

    const res = await get(proxy.port, '/proxy/api/host/getVersion.json', { 'X-Target-Host': `http://127.0.0.1:${up.port}` });

    expect(res.body).toBe('ok');
    expect(seen['x-target-host']).toBeUndefined();
    expect(seen['accept-encoding']).toBe('identity');
  });

  it('[A10] answers a refused upstream with a JSON error', async () => {
    const closed = http.createServer().listen(0, '127.0.0.1');
    const { port: deadPort } = await listening(closed);
    await new Promise((r) => closed.close(r));
    servers.splice(servers.indexOf(closed), 1);
    const proxy = await listening(startProxyServer(0));

    const res = await get(proxy.port, '/proxy/x', { 'X-Target-Host': `http://127.0.0.1:${deadPort}` });

    expect(res.status).toBe(500);
    expect(res.type).toContain('application/json');
    expect(JSON.parse(res.body)).toHaveProperty('error');
  });
});

describe('trustExtraCa', () => {
  it('adds the PEM named by ZM_CA_FILE to the CAs Node trusts', () => {
    const before = tls.getCACertificates('default');
    const pem = tls.rootCertificates[0];
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'proxy-ca-')), 'ca.pem');
    fs.writeFileSync(file, pem);
    try {
      // Start from an empty list, so the CA can only be there because of the call.
      tls.setDefaultCACertificates([]);
      trustExtraCa(file);
      const fingerprint = (c: string) => new X509Certificate(c).fingerprint256;
      expect(tls.getCACertificates('default').map(fingerprint)).toEqual([fingerprint(pem)]);
    } finally {
      tls.setDefaultCACertificates(before);
    }
  });

  it('leaves the trusted CAs alone when ZM_CA_FILE is unset', () => {
    const before = tls.getCACertificates('default');
    trustExtraCa(undefined);
    expect(tls.getCACertificates('default')).toEqual(before);
  });
});
