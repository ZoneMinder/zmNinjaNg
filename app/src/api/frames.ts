/**
 * ZoneMinder frames API: the frames of a run of events that scored above 0.
 *
 * The Timeline draws these as alarm markers on event bars (refs #622). The
 * Frames table holds alarm frames plus periodic bulk frames, so `Score >:0`
 * keeps only the alarms. ZoneMinder's frames index takes the same filter
 * segments as the events index and returns every match in one response,
 * with no paging.
 *
 * The filter anchors on EventId because Frames is keyed (EventId, FrameId)
 * with no TimeStamp index: a TimeStamp window scans the whole table, which
 * ran past the 15 s request timeout on a server with months of frames.
 */

import { z } from 'zod';
import type { ApiClient } from './client';
import { validateApiResponse } from '../lib/zm/api-validator';
import { log, LogLevel } from '../lib/logger';

const FramesResponseSchema = z.object({
  frames: z.array(
    z.object({
      Frame: z.object({
        EventId: z.coerce.string(),
        Delta: z.coerce.number(),
        Score: z.coerce.number(),
      }),
    })
  ),
});

export interface AlarmFrame {
  eventId: string;
  /** Seconds from the start of the event. */
  delta: number;
  score: number;
}

/**
 * Alarm frames of events `minEventId..maxEventId` (inclusive). Frames carry
 * no MonitorId, so the range covers every monitor's events in it; callers
 * match rows to their own events by `eventId`.
 */
export async function getAlarmFrames(
  client: ApiClient,
  minEventId: string,
  maxEventId: string,
  signal?: AbortSignal
): Promise<AlarmFrame[]> {
  const segments = [`EventId >=:${minEventId}`, `EventId <=:${maxEventId}`, 'Score >:0'];
  const url = `/frames/index${segments.map((s) => `/${encodeURIComponent(s)}`).join('')}.json`;
  const response = await client.get(url, { intent: 'Load alarm frames for the timeline', signal });
  const data = validateApiResponse(FramesResponseSchema, response.data, { endpoint: '/frames/index', method: 'GET' });
  log.api('Loaded alarm frames', LogLevel.DEBUG, { count: data.frames.length });
  return data.frames.map(({ Frame }) => ({ eventId: Frame.EventId, delta: Frame.Delta, score: Frame.Score }));
}
