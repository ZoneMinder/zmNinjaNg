/**
 * Stream path probe (refs #603, #629).
 *
 * The probe loads one frame from nph-zms the way a tile does, through an
 * `<img>` element, so it passes only when the tiles can show the stream. On
 * native the app's own HTTP requests use different certificate handling from
 * the WebView, so a native request alone can pass while every tile fails.
 *
 * An `<img>` fires the same `error` for a 404, a 403, a dropped connection and
 * a refused certificate, so a failed load is followed by a native request that
 * says which. A 200 jpeg proves the path and the token work, not that a given
 * monitor is capturing: nph-zms answers a "Not connected" jpeg for a monitor
 * id that doesn't exist.
 */

import { httpGet } from '../http';
import { loadImage } from './image-load';
import { wrapWithImageProxy } from './proxy-utils';
import { log, LogLevel } from '../logger';
import { getMonitorStreamUrl } from './url-builder';
import { ZMS_PROBE } from '../zmninja-ng-constants';
import type { MonitorData } from '../../api/types';

export type ZmsProbeResult =
  | { state: 'ok' }
  /** `path` is the URL path only, so the token never reaches the UI. */
  | { state: 'failed'; status: number; path: string }
  /** The server sent a frame, but the image loader refused it (usually the certificate). */
  | { state: 'refused'; path: string }
  /** No HTTP status (network error, timeout, CORS). Never shown as red. */
  | { state: 'unknown'; reason: string };

export async function probeZms(
  recordingUrl: string,
  monitorId: string,
  token: string | null | undefined,
): Promise<ZmsProbeResult> {
  const url = getMonitorStreamUrl(recordingUrl, monitorId, {
    mode: 'single',
    scale: ZMS_PROBE.scale,
    token: token ?? undefined,
  });
  // The tiles' path: api/monitors getStreamUrl wraps the same URL in the image proxy.
  const loaded = await loadImage(wrapWithImageProxy(url), ZMS_PROBE.timeoutMs);
  if (loaded === 'loaded') return { state: 'ok' };
  if (loaded === 'timeout') return { state: 'unknown', reason: 'timeout' };
  // httpGet adds the dev proxy itself, so it gets the unwrapped URL.
  try {
    const response = await httpGet<string>(url, {
      responseType: 'base64',
      timeoutMs: ZMS_PROBE.timeoutMs,
      validateStatus: () => true,
      intent: 'Probe stream path',
    });
    const contentType = Object.entries(response.headers)
      .find(([name]) => name.toLowerCase() === 'content-type')?.[1] ?? '';
    if (response.status >= 200 && response.status < 300 && contentType.startsWith('image/')) {
      log.http('Stream path sent a frame the image loader refused', LogLevel.WARN, { url: streamUrlLabel(recordingUrl) });
      return { state: 'refused', path: new URL(recordingUrl).pathname };
    }
    if (!response.status) return { state: 'unknown', reason: 'no status' };
    // The request itself logs at DEBUG (any status is accepted here), so a
    // console filtered to warnings would hide a broken stream path.
    log.http('Stream path check failed', LogLevel.WARN, { url: streamUrlLabel(recordingUrl), status: response.status, contentType });
    return { state: 'failed', status: response.status, path: new URL(recordingUrl).pathname };
  } catch (error) {
    return { state: 'unknown', reason: error instanceof Error ? error.message : String(error) };
  }
}

/**
 * The first of `candidates` that returns a frame for `monitorId`, asked one at
 * a time in order, or null when none does (refs #613).
 */
export async function firstAnsweringStreamUrl(
  candidates: readonly string[],
  monitorId: string,
  token: string | null | undefined,
): Promise<string | null> {
  for (const url of candidates) {
    if ((await probeZms(url, monitorId, token)).state === 'ok') return url;
  }
  return null;
}

/**
 * Whether the portal page answers. Any status below 400 counts: ZM serves its
 * login page or a redirect to it. No status (network, CORS) is unknown.
 */
export async function probePortal(portalUrl: string): Promise<ZmsProbeResult> {
  try {
    const response = await httpGet<string>(portalUrl, {
      responseType: 'text',
      timeoutMs: ZMS_PROBE.timeoutMs,
      validateStatus: () => true,
      intent: 'Probe portal',
    });
    if (!response.status) return { state: 'unknown', reason: 'no status' };
    if (response.status < 400) return { state: 'ok' };
    log.http('Portal check failed', LogLevel.WARN, { url: streamUrlLabel(portalUrl), status: response.status });
    return { state: 'failed', status: response.status, path: new URL(portalUrl).pathname };
  } catch (error) {
    return { state: 'unknown', reason: error instanceof Error ? error.message : String(error) };
  }
}

export interface ZmsProbeTarget {
  recordingUrl: string;
  monitorId: string;
}

/**
 * One target per distinct stream URL, through the first monitor on it that is
 * capturing (any monitor when none is). A monitor without `Capturing` predates
 * ZM 1.38 and counts as capturing.
 */
export function pickProbeTargets(
  monitors: MonitorData[],
  urlFor: (serverId: string | null | undefined) => string,
): ZmsProbeTarget[] {
  const byUrl = new Map<string, ZmsProbeTarget & { capturing: boolean }>();
  for (const { Monitor: m } of monitors) {
    const recordingUrl = urlFor(m.ServerId);
    if (!recordingUrl) continue;
    const capturing = m.Capturing !== 'None';
    const seen = byUrl.get(recordingUrl);
    if (!seen || (!seen.capturing && capturing)) {
      byUrl.set(recordingUrl, { recordingUrl, monitorId: m.Id, capturing });
    }
  }
  return [...byUrl.values()].map(({ recordingUrl, monitorId }) => ({ recordingUrl, monitorId }));
}

/** `host/path` of a stream URL, for the user to compare with their server. */
export function streamUrlLabel(recordingUrl: string): string {
  try {
    const u = new URL(recordingUrl);
    return `${u.host}${u.pathname}`;
  } catch {
    return recordingUrl;
  }
}
