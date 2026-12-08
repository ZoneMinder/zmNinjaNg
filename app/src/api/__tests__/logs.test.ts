/**
 * ZoneMinder server logs request shape (refs #627).
 */
import { describe, expect, it } from 'vitest';
import { getZMLogs } from '../logs';
import { fakeApiClient } from '../../tests/fake-api-client';
import type { ApiClient } from '../client';

const empty = { logs: [], pagination: { page: 1, current: 0, count: 0, prevPage: false, nextPage: false, pageCount: 1, limit: 100 } };

describe('getZMLogs', () => {
  it('sends the range as TimeKey segments in unix seconds, newest first', async () => {
    const client = fakeApiClient({ '/logs/index': empty });
    const start = new Date('2026-01-01T00:00:00Z');
    const end = new Date('2026-01-02T00:00:00Z');

    await getZMLogs(client as unknown as ApiClient, { limit: 100, startTime: start, endTime: end });

    expect(decodeURIComponent(client.calls[0].url)).toBe(
      `/logs/index/TimeKey >=:${start.getTime() / 1000}/TimeKey <=:${end.getTime() / 1000}.json`
    );
    expect(client.calls[0].url).not.toContain(' ');
  });

  it('combines the range with a component filter and sorts by TimeKey', async () => {
    const client = fakeApiClient({ '/logs/index': empty });
    const start = new Date('2026-01-01T00:00:00Z');
    const getSpy = client.get;
    let seen: unknown;
    client.get = ((url: string, cfg?: { params?: unknown }) => {
      seen = cfg?.params;
      return getSpy(url, cfg as never);
    }) as typeof client.get;

    await getZMLogs(client as unknown as ApiClient, { component: 'zmc', startTime: start, limit: 100 });

    expect(decodeURIComponent(client.calls[0].url)).toBe(
      `/logs/index/Component:zmc/TimeKey >=:${start.getTime() / 1000}.json`
    );
    expect(seen).toMatchObject({ limit: 100, sort: 'TimeKey', direction: 'desc' });
  });

  it('with no filters still asks for the newest rows first', async () => {
    const client = fakeApiClient({ '/logs.json': empty });
    let seen: unknown;
    const getSpy = client.get;
    client.get = ((url: string, cfg?: { params?: unknown }) => {
      seen = cfg?.params;
      return getSpy(url, cfg as never);
    }) as typeof client.get;

    await getZMLogs(client as unknown as ApiClient, { limit: 100 });

    expect(seen).toMatchObject({ sort: 'TimeKey', direction: 'desc' });
  });

  it('sends an open-ended range with only an end', async () => {
    const client = fakeApiClient({ '/logs/index': empty });
    const end = new Date('2026-01-02T00:00:00Z');
    await getZMLogs(client as unknown as ApiClient, { endTime: end });
    expect(decodeURIComponent(client.calls[0].url)).toBe(`/logs/index/TimeKey <=:${end.getTime() / 1000}.json`);
  });
});
