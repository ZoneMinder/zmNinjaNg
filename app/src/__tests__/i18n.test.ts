/**
 * Screen readers choose a voice from <html lang>, and the page always said
 * "en", so German or Russian text was read with English pronunciation
 * (refs #643 P8-5).
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import i18n from '../i18n';

describe('document language', () => {
  it('[A40] is set when i18n starts', () => {
    expect(document.documentElement.lang).toBe(i18n.resolvedLanguage);
    expect(document.documentElement.lang).not.toBe('');
  });

  it('[A40] follows a language change', async () => {
    await i18n.changeLanguage('de');
    expect(document.documentElement.lang).toBe('de');
    await i18n.changeLanguage('fa');
    expect(document.documentElement.lang).toBe('fa');
    await i18n.changeLanguage('en');
    expect(document.documentElement.lang).toBe('en');
  });

  // The layout is not mirrored for Persian, so the release notice must not
  // say it is.
  it('[A40] no release notice promises a right-to-left layout', () => {
    const notices = fs.readFileSync(path.resolve(__dirname, '../../../docs/notices.json'), 'utf8');
    expect(notices).not.toMatch(/right-to-left/i);
  });
});
