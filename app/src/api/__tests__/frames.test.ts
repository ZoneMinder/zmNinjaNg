/**
 * Alarm frames for the Timeline's alarm markers (refs #622).
 */
import { describe, expect, it } from 'vitest';
import { getAlarmFrames } from '../frames';
import { fakeApiClient } from '../../tests/fake-api-client';
import type { ApiClient } from '../client';

describe('getAlarmFrames', () => {
  it('asks for frames scoring above 0 inside the window and returns them as numbers', async () => {
    const client = fakeApiClient({
      '/frames/index': {
        frames: [
          { Frame: { EventId: 1067915, FrameId: 50, Delta: '1.81', Score: 255, TimeStamp: '2026-08-10 06:40:35' } },
          { Frame: { EventId: '1067916', FrameId: 7, Delta: '0.50', Score: '12' } },
        ],
      },
    });

    const frames = await getAlarmFrames(client as unknown as ApiClient, '2026-08-10 06:00:00', '2026-08-10 07:00:00');

    expect(frames).toEqual([
      { eventId: '1067915', delta: 1.81, score: 255 },
      { eventId: '1067916', delta: 0.5, score: 12 },
    ]);
    expect(decodeURIComponent(client.calls[0].url)).toBe(
      '/frames/index/TimeStamp >=:2026-08-10 06:00:00/TimeStamp <=:2026-08-10 07:00:00/Score >:0.json'
    );
  });

  it('rejects a response without a frames list', async () => {
    const client = fakeApiClient({ '/frames/index': { message: 'nope' } });
    await expect(
      getAlarmFrames(client as unknown as ApiClient, '2026-08-10 06:00:00', '2026-08-10 07:00:00')
    ).rejects.toThrow();
  });
});
