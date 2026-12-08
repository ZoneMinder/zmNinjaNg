/**
 * Logs API
 *
 * Handles fetching ZoneMinder server logs from the ZM API.
 */

import type { ApiClient } from './client';
import type { ZMLogsResponse, ZMLog } from './types';
import { ZMLogsResponseSchema } from './types';
import { validateApiResponse } from '../lib/zm/api-validator';

export interface ZMLogFilters {
  component?: string;
  level?: number;
  limit?: number;
  page?: number;
  /** Inclusive lower bound on TimeKey. */
  startTime?: Date;
  /** Inclusive upper bound on TimeKey. */
  endTime?: Date;
}

/**
 * Get ZoneMinder server logs with optional filtering.
 *
 * Fetches logs from /logs.json, or from /logs/index/<segment>/<segment>.json
 * when a component or time range is given. TimeKey is a decimal Unix time in
 * seconds, so the range goes out as `TimeKey >=:<s>` / `TimeKey <=:<s>`
 * segments (refs #627). Rows come newest first, so the limit keeps the latest
 * rows of the window.
 *
 * @param client - API client for the target profile
 * @param filters - Object containing filter criteria
 * @returns Promise resolving to ZMLogsResponse with logs and pagination info
 */
export async function getZMLogs(client: ApiClient, filters: ZMLogFilters = {}): Promise<ZMLogsResponse> {
  const params: Record<string, string | number> = {
    limit: filters.limit || 100,
    page: filters.page || 1,
    sort: 'TimeKey',
    direction: 'desc',
  };

  const segments: string[] = [];
  if (filters.component) segments.push(`Component:${filters.component}`);
  if (filters.startTime) segments.push(`TimeKey >=:${filters.startTime.getTime() / 1000}`);
  if (filters.endTime) segments.push(`TimeKey <=:${filters.endTime.getTime() / 1000}`);

  const url = segments.length
    ? `/logs/index/${segments.map((s) => encodeURIComponent(s)).join('/')}.json`
    : '/logs.json';
  const response = await client.get(url, { params });

  return validateApiResponse(ZMLogsResponseSchema, response.data, {
    endpoint: url,
    method: 'GET',
  });
}

/**
 * Convert ZM log level number to readable string.
 *
 * ZM log levels:
 * -2 = ERR (Error)
 * -1 = WAR (Warning)
 *  0 = INF (Info)
 *  1 = DEB (Debug)
 *
 * @param level - Numeric log level from ZM
 * @returns Readable log level string
 */
export function getZMLogLevel(level: number): string {
  switch (level) {
    case -2:
      return 'ERROR';
    case -1:
      return 'WARN';
    case 0:
      return 'INFO';
    case 1:
      return 'DEBUG';
    default:
      return level >= 1 ? 'DEBUG' : 'ERROR';
  }
}

/**
 * Get unique component names from ZM logs.
 *
 * Extracts all unique component values from the logs array.
 *
 * @param logs - Array of ZM logs
 * @returns Array of unique component names
 */
export function getUniqueZMComponents(logs: ZMLog[]): string[] {
  const components = new Set(logs.map(log => log.Component));
  return Array.from(components).sort();
}
