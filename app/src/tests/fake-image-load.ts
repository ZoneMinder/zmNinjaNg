/**
 * Stands in for lib/zm/image-load in tests that fake the server at httpGet
 * (refs #629). An image "loads" when the test's httpGet fake would answer the
 * same URL with a 2xx image, so one fake server answers both the tile-style
 * load and the native request. The fake's implementation is called directly,
 * not the spy, so tests that count httpGet calls see only real requests.
 */
import type { Mock } from 'vitest';
import type { ImageLoadResult } from '../lib/zm/image-load';

/** Every URL loaded as an image, unwrapped from the dev image proxy. */
export const imageLoads: string[] = [];

/** `refuse`: every image load fails while httpGet still answers, as with an unpinned certificate. */
export const imageFake = { refuse: false };

export async function imageFromHttp(httpGet: Mock, url: string): Promise<ImageLoadResult> {
  const parsed = new URL(url);
  const target = parsed.pathname === '/image-proxy' ? parsed.searchParams.get('url') ?? url : url;
  imageLoads.push(target);
  if (imageFake.refuse) return 'error';
  const answer = httpGet.getMockImplementation();
  if (!answer) return 'error';
  try {
    const response = (await answer(target, {})) as { status?: number; headers?: Record<string, string> } | undefined;
    const type = Object.entries(response?.headers ?? {}).find(([k]) => k.toLowerCase() === 'content-type')?.[1] ?? '';
    const status = response?.status ?? 0;
    return status >= 200 && status < 300 && type.startsWith('image/') ? 'loaded' : 'error';
  } catch {
    return 'error';
  }
}
