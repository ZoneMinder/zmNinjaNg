/**
 * WCAG AA contrast on the theme tokens (I3: accessibility is never traded for
 * simplicity or speed).
 *
 * `text-muted-foreground` is the app-wide secondary-text class and destructive
 * is the delete and disconnect confirmations, so a token pair below 4.5:1 is
 * not a corner case, it is most of the screen. Five themes ship and nothing
 * checked any of them; cream secondary text sat at 3.16:1 on muted.
 *
 * Normal text needs 4.5:1 (WCAG 2.1 SC 1.4.3). Large text would allow 3:1, but
 * none of these pairs is large-text only.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const cssPath = path.resolve(__dirname, '../index.css');
const THEMES = [':root', '.dark', '.slate', '.amber', '.cream'] as const;
const MIN_RATIO = 4.5;

/** The pairs a user reads as normal body text. */
const PAIRS: Array<[fg: string, bg: string]> = [
  ['--foreground', '--background'],
  ['--card-foreground', '--card'],
  ['--muted-foreground', '--background'],
  ['--muted-foreground', '--card'],
  ['--muted-foreground', '--muted'],
  ['--destructive-foreground', '--destructive'],
  // Error text. `--destructive` is a button fill, dark enough to sit behind
  // white text, so it cannot also be text on a dark page (1.69:1 in slate).
  ['--destructive-text', '--background'],
  ['--destructive-text', '--card'],
  ['--destructive-text', '--popover'],
];

/** Text drawn on a tint: `ErrorBanner` is `bg-destructive/10` over the page or a card. */
const TINTED_PAIRS: Array<[fg: string, tint: string, alpha: number, bg: string]> = [
  ['--destructive-text', '--destructive', 0.1, '--background'],
  ['--destructive-text', '--destructive', 0.1, '--card'],
];

/**
 * `--token: H S% L%` for one theme block.
 *
 * Matches the block that actually declares the palette, not merely the first
 * one with this selector: `:root` is also used earlier for safe-area and
 * toolbar variables, and matching that one silently yielded an empty palette.
 */
function readTheme(css: string, selector: string): Record<string, string> {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const blocks = [...css.matchAll(new RegExp(`\\n\\s*${escaped}\\s*\\{([\\s\\S]*?)\\n\\s*\\}`, 'g'))];
  const palettes = blocks
    .map((block) => {
      const tokens: Record<string, string> = {};
      for (const m of block[1].matchAll(/(--[\w-]+):\s*([^;]+);/g)) tokens[m[1]] = m[2].trim();
      return tokens;
    })
    .filter((tokens) => '--background' in tokens && '--foreground' in tokens);

  if (palettes.length !== 1) {
    throw new Error(`expected exactly one palette block for ${selector}, found ${palettes.length}`);
  }
  return palettes[0];
}

/** HSL string ("222.2 84% 4.9%") to sRGB channels in 0..1. */
function hslToRgb(value: string): [number, number, number] {
  const [h, s, l] = value.split(/\s+/).map((p) => parseFloat(p));
  const sat = s / 100;
  const lig = l / 100;
  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = lig - c / 2;
  const seg = Math.floor(((h % 360) + 360) % 360 / 60);
  const [r, g, b] = [
    [c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x],
  ][seg];
  return [r + m, g + m, b + m];
}

/** WCAG relative luminance of an HSL string or sRGB channels. */
function luminance(value: string | number[]): number {
  const rgb = typeof value === 'string' ? hslToRgb(value) : value;
  const [r, g, b] = rgb.map((channel) =>
    channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** `tint` at `alpha` over `bg`, blended in sRGB as the browser paints it. */
function blend(tint: string, alpha: number, bg: string): number[] {
  const [t, b] = [hslToRgb(tint), hslToRgb(bg)];
  return t.map((channel, i) => channel * alpha + b[i] * (1 - alpha));
}

function contrast(fg: string, bg: string | number[]): number {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}

describe('theme tokens meet WCAG AA for normal text', () => {
  const css = fs.readFileSync(cssPath, 'utf8');

  it('computes a known ratio correctly', () => {
    // Black on white is 21:1. Without this the gate could pass by measuring
    // nothing (M2).
    expect(contrast('0 0% 0%', '0 0% 100%')).toBeCloseTo(21, 1);
  });

  for (const theme of THEMES) {
    describe(theme, () => {
      const tokens = readTheme(css, theme);
      for (const [fg, bg] of PAIRS) {
        it(`${fg} on ${bg}`, () => {
          // Assert the parsed value, not merely that a key exists: a token
          // that is present but unparseable would otherwise sail through.
          expect(tokens[fg] ?? '', `${theme} is missing ${fg}`).toMatch(/^[\d.]+ [\d.]+% [\d.]+%$/);
          expect(tokens[bg] ?? '', `${theme} is missing ${bg}`).toMatch(/^[\d.]+ [\d.]+% [\d.]+%$/);
          const ratio = contrast(tokens[fg], tokens[bg]);
          expect(
            Number(ratio.toFixed(2)),
            `${theme} ${fg} on ${bg} is ${ratio.toFixed(2)}:1, below ${MIN_RATIO}:1`,
          ).toBeGreaterThanOrEqual(MIN_RATIO);
        });
      }
      for (const [fg, tint, alpha, bg] of TINTED_PAIRS) {
        it(`[A33] ${fg} on ${tint}/${alpha * 100} over ${bg}`, () => {
          for (const token of [fg, tint, bg]) {
            expect(tokens[token] ?? '', `${theme} is missing ${token}`).toMatch(/^[\d.]+ [\d.]+% [\d.]+%$/);
          }
          const ratio = contrast(tokens[fg], blend(tokens[tint], alpha, tokens[bg]));
          expect(
            Number(ratio.toFixed(2)),
            `${theme} ${fg} on ${tint}/${alpha * 100} over ${bg} is ${ratio.toFixed(2)}:1`,
          ).toBeGreaterThanOrEqual(MIN_RATIO);
        });
      }
    });
  }
});

describe('text-destructive reads the text token, not the fill', () => {
  it('[A33] maps the text colour to --destructive-text and keeps the fill on --destructive', async () => {
    const { default: resolveConfig } = await import('tailwindcss/resolveConfig');
    const configPath = path.resolve(__dirname, '../../tailwind.config.js');
    const { default: config } = await import(/* @vite-ignore */ configPath);
    const theme = resolveConfig(config).theme as unknown as {
      textColor: Record<string, Record<string, string>>;
      backgroundColor: Record<string, Record<string, string>>;
    };
    expect(theme.textColor.destructive.DEFAULT).toBe('hsl(var(--destructive-text))');
    // The button label on a destructive fill keeps its own class.
    expect(theme.textColor.destructive.foreground).toBe('hsl(var(--destructive-foreground))');
    expect(theme.backgroundColor.destructive.DEFAULT).toBe('hsl(var(--destructive))');
  });
});

/**
 * `text-muted-foreground` passes at full strength only. At /70 it is 3.57:1 in
 * slate and 2.89:1 in light, and at /50 lower still. Icons may fade (they are
 * components, or marked aria-hidden); an element that holds text may not.
 */
describe('secondary text is never faded', () => {
  it('[A34] no text element uses text-muted-foreground/NN', () => {
    const src = path.resolve(__dirname, '..');
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name !== '__tests__') walk(full);
        } else if (entry.name.endsWith('.tsx')) {
          const text = fs.readFileSync(full, 'utf8');
          // Opening tags of plain elements (lowercase), which may span lines.
          for (const m of text.matchAll(/<([a-z][\w]*)\b[^<>]*?text-muted-foreground\/\d+[^<>]*>/g)) {
            if (/aria-hidden=["{]/.test(m[0])) continue;
            offenders.push(`${path.relative(src, full)}: <${m[1]}>`);
          }
        }
      }
    };
    walk(src);
    expect(offenders).toEqual([]);
  });
});
