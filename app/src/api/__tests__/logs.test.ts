/**
 * ZoneMinder server logs request shape (refs #627).
 */
import { describe, expect, it } from 'vitest';
import { getZMLogs } from '../logs';
import { fakeApiClient } from '../../tests/fake-api-client';
import type { ApiClient } from '../client';

const empty = { logs: [], pagination: { page: 1, current: 0, count: 0, prevPage: false, nextPage: false, pageCount: 1, limit: 100 } };

describe('getZMLogs', () => {
  // ZoneMinder returns the oldest rows first by default, so without these
  // params the Logs page's ZM tab showed the oldest 100 rows.
  it('asks for the newest rows first', async () => {
    const client = fakeApiClient({ '/logs.json': empty });
    let seen: unknown;
    const getSpy = client.get;
    client.get = ((url: string, cfg?: { params?: unknown }) => {
      seen = cfg?.params;
      return getSpy(url, cfg as never);
    }) as typeof client.get;

    await getZMLogs(client as unknown as ApiClient, { limit: 100 });

    expect(seen).toMatchObject({ limit: 100, sort: 'TimeKey', direction: 'desc' });
  });
});
