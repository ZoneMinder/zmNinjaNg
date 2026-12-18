/**
 * Control consistency gate.
 *
 * A pressable control has to look pressed the same way everywhere. Three
 * conventions had grown up side by side - default/outline, secondary/ghost,
 * default/ghost - so the same state read as "filled", "tinted", or "no change"
 * depending on the screen. And several toggles announced nothing at all to a
 * screen reader, which only sees aria-pressed, not colour.
 *
 * This scans source rather than rendering, because the point is the rule, not
 * one component's output: a new toggle written the old way fails here even if
 * nobody wrote a test for it.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { globSync } from 'glob';

const SRC = join(__dirname, '..');

/**
 * Segmented pickers, where the choices sit inside one bordered group and an
 * outline on each would draw a box in a box. They are exempt from the
 * variant rule, not from aria-pressed.
 */
const SEGMENTED = ['pages/Logs.tsx', 'components/ui/quick-date-range-buttons.tsx'];

/**
 * Buttons whose variant ternary marks something other than a pressed state.
 * The Events filter button opens a popover (Radix announces aria-expanded);
 * its fill says that filters are active.
 */
const NOT_TOGGLES = ['data-testid="events-filter-button"'];

/**
 * Opening tags of `<name ...>`, which may span lines. A `>` inside braces or
 * quotes (an arrow function in `onClick`, a comparison) does not end the tag;
 * a plain `[^>]*` pattern cut those tags short and missed what came after.
 */
export function openingTags(source: string, name: string): string[] {
  const tags: string[] = [];
  const start = new RegExp(`<${name}\\b`, 'g');
  for (const m of source.matchAll(start)) {
    let depth = 0;
    let quote: string | null = null;
    for (let i = m.index + m[0].length; i < source.length; i++) {
      const c = source[i];
      if (quote) {
        if (c === '\\') i++;
        else if (c === quote) quote = null;
      } else if (c === '"' || c === "'" || c === '`') quote = c;
      else if (c === '{') depth++;
      else if (c === '}') depth--;
      else if (c === '>' && depth === 0) {
        tags.push(source.slice(m.index, i + 1));
        break;
      }
    }
  }
  return tags;
}

/** Opening tags of <Button ...>. */
function buttonTags(source: string): string[] {
  return openingTags(source, 'Button');
}

/** The value of `className={...}` in one tag, or '' when it is a plain string. */
function classNameExpression(tag: string): string {
  const at = tag.indexOf('className={');
  if (at < 0) return '';
  let depth = 0;
  for (let i = at + 'className='.length; i < tag.length; i++) {
    if (tag[i] === '{') depth++;
    else if (tag[i] === '}' && --depth === 0) return tag.slice(at, i + 1);
  }
  return '';
}

/**
 * A class that switches on a selection or mode value. Layout switches
 * (collapsed, mobile) are not state a screen reader needs.
 */
const SELECTION_TERNARY = /\b(is\w*Selected|selected|isActive|active|\w*[mM]ode\b[^?]*===)[^?]*\?/;

function sourceFiles(pattern = '{pages,components}/**/*.tsx'): { path: string; rel: string; text: string }[] {
  return globSync(pattern, { cwd: SRC, absolute: false })
    .filter((rel) => !rel.includes('__tests__'))
    .map((rel) => {
      const normalizedRel = rel.replaceAll('\\', '/');
      return {
        path: join(SRC, rel),
        rel: normalizedRel,
        text: readFileSync(join(SRC, rel), 'utf8'),
      };
    });
}

describe('pressable controls', () => {
  it('show the pressed state as default over outline, everywhere', () => {
    const offenders: string[] = [];

    for (const { rel, text } of sourceFiles()) {
      if (SEGMENTED.includes(rel)) continue;
      for (const tag of buttonTags(text)) {
        const ternary = tag.match(/variant=\{[^}]*\?\s*['"](\w+)['"]\s*:\s*['"](\w+)['"]\s*\}/);
        if (!ternary) continue;
        const [, pressed, unpressed] = ternary;
        if (pressed !== 'default' || unpressed !== 'outline') {
          offenders.push(`${rel}: ${pressed}/${unpressed}`);
        }
      }
    }

    expect(offenders).toEqual([]);
  });

  it('announce the pressed state to a screen reader', () => {
    const offenders: string[] = [];

    for (const { rel, text } of sourceFiles()) {
      for (const tag of buttonTags(text)) {
        const isToggle = /variant=\{[^}]*\?\s*['"]\w+['"]\s*:\s*['"]\w+['"]\s*\}/.test(tag);
        if (!isToggle || NOT_TOGGLES.some((marker) => tag.includes(marker))) continue;
        if (!tag.includes('aria-pressed')) offenders.push(rel);
      }
    }

    expect(offenders).toEqual([]);
  });

  it('announce the pressed state on native buttons whose class follows a selection', () => {
    const offenders: string[] = [];

    for (const { rel, text } of sourceFiles()) {
      for (const tag of openingTags(text, 'button')) {
        if (!SELECTION_TERNARY.test(classNameExpression(tag))) continue;
        if (!/aria-(pressed|selected|checked|current)/.test(tag)) offenders.push(rel);
      }
    }

    expect(offenders).toEqual([]);
  });
});

/**
 * Spans of `<SettingsRow ...>...</SettingsRow>` that name their control: the
 * row gives its label element an id and the shared Switch, SelectTrigger and
 * Input take it as aria-labelledby. That needs a label in the row: a
 * `<RowLabel>` (settings) or the row's own `label` prop (monitor dialog).
 */
function labelledRowSpans(source: string): Array<[number, number]> {
  const spans: Array<[number, number]> = [];
  for (const m of source.matchAll(/<SettingsRow\b/g)) {
    const end = source.indexOf('</SettingsRow>', m.index);
    if (end < 0) continue;
    const body = source.slice(m.index, end);
    const opening = openingTags(body, 'SettingsRow')[0] ?? '';
    if (/\blabel=/.test(opening) || body.includes('<RowLabel')) spans.push([m.index, end]);
  }
  return spans;
}

/** Form controls that render no text of their own, so need a name given. */
const UNNAMED_BY_DEFAULT = ['SelectTrigger', 'Switch', 'Input'];

describe('form controls', () => {
  it('[A35] every select, switch and input has an accessible name', () => {
    const offenders: string[] = [];

    for (const { rel, text } of sourceFiles('{pages,components,hooks}/**/*.tsx')) {
      if (rel.startsWith('components/ui/')) continue;
      const rows = labelledRowSpans(text);
      for (const name of UNNAMED_BY_DEFAULT) {
        let from = 0;
        for (const tag of openingTags(text, name)) {
          const at = text.indexOf(tag, from);
          from = at + 1;
          if (/\baria-label(ledby)?=|\btitle=|\bplaceholder=/.test(tag)) continue;
          const id = tag.match(/\bid=("[^"]+"|\{[^}]+\})/);
          if (id && text.includes(`htmlFor=${id[1]}`)) continue;
          if (rows.some(([start, end]) => at > start && at < end)) continue;
          offenders.push(`${rel}:${text.slice(0, at).split('\n').length} <${name}>`);
        }
      }
    }

    expect(offenders).toEqual([]);
  });
});

describe('the tag scanner', () => {
  it('reads past a > inside braces and quotes', () => {
    const tags = openingTags(
      `<Button onClick={() => go(a > b)} title="x > y" variant={on ? 'default' : 'outline'}>`,
      'Button',
    );
    expect(tags).toHaveLength(1);
    expect(tags[0]).toContain("variant={on ? 'default' : 'outline'}");
  });
});
