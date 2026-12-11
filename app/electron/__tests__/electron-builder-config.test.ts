/**
 * macOS packaging config (refs #621).
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const config = JSON.parse(readFileSync(join(__dirname, '../../electron-builder.json'), 'utf8'));

describe('electron-builder mac Info.plist', () => {
  it('declares a Local Network usage description so macOS prompts for LAN access', () => {
    const text = config.mac.extendInfo?.NSLocalNetworkUsageDescription;
    expect(typeof text).toBe('string');
    expect(text.length).toBeGreaterThan(20);
  });
});
