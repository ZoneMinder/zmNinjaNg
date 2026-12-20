import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { SERVER_SCOPED_SETTINGS } from '../stores/settings-scope';
import { LANGUAGE_CODES } from '../locales/resources';

const repoRoot = path.resolve(__dirname, '../../..');
const appSrc = path.resolve(repoRoot, 'app/src');

function walk(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'tests') continue;
      walk(full, acc);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      acc.push(full);
    }
  }
  return acc;
}

const sourceText = walk(appSrc)
  .map((f) => fs.readFileSync(f, 'utf8'))
  .join('\n');

function srcFiles(): string[] {
  return walk(appSrc);
}

function srcRelativePath(file: string): string {
  return path.relative(appSrc, file).split(path.sep).join('/');
}

function read(f: string): string {
  return fs.readFileSync(f, 'utf8');
}

interface Contract {
  name: string;
  body: string;
}

function parseContracts(md: string): Contract[] {
  const section = md.split('## Architecture contracts')[1]?.split('\n## ')[0] ?? '';
  return section
    .split('\n### ')
    .slice(1)
    .map((block) => {
      const [name, ...rest] = block.split('\n');
      return { name: name.trim(), body: rest.join('\n') };
    });
}

function backtickTokens(line: string): string[] {
  return [...line.matchAll(/`([^`]+)`/g)].map((m) => m[1].replace(/\(\)$/, ''));
}

describe('AGENTS.project.md architecture contracts', () => {
  const projectFile = path.join(repoRoot, 'AGENTS.project.md');

  it('exists and holds at least 12 contracts with all four lines', () => {
    const md = fs.readFileSync(projectFile, 'utf8');
    const contracts = parseContracts(md);
    expect(contracts.length).toBeGreaterThanOrEqual(12);
    for (const c of contracts) {
      for (const field of ['Owns:', 'Path:', 'Never:', 'Gate:']) {
        expect(c.body, `${c.name} missing ${field}`).toContain(field);
      }
    }
  });

  it('every symbol and path named in Path/Gate lines exists', () => {
    const md = fs.readFileSync(projectFile, 'utf8');
    for (const c of parseContracts(md)) {
      const lines = c.body
        .split('\n')
        .filter((l) => l.startsWith('Path:') || l.startsWith('Gate:'));
      for (const token of lines.flatMap(backtickTokens)) {
        if (token.includes('/')) {
          expect(
            fs.existsSync(path.join(repoRoot, token)),
            `${c.name}: path ${token} missing`,
          ).toBe(true);
        } else {
          const symbolPattern = new RegExp(`\\b${token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`);
          expect(
            symbolPattern.test(sourceText),
            `${c.name}: symbol ${token} not found in app/src`,
          ).toBe(true);
        }
      }
    }
  });

  it('the Localization contract lists every bundled locale', () => {
    // The contract names the locales so an agent knows how many files a string
    // touches. It said seven while fa made eight (refs #555).
    const md = fs.readFileSync(projectFile, 'utf8');
    const localization = parseContracts(md).find((c) => c.name === 'Localization');
    const pathLine = localization?.body.split('\n').find((l) => l.startsWith('Path:')) ?? '';
    const listed = pathLine.match(/`app\/src\/locales\/` \(([^)]+)\)/)?.[1].split(/,\s*/) ?? [];
    expect(listed.sort()).toEqual([...LANGUAGE_CODES].sort());
  });

  it('[A60] Getting Started lists every bundled locale', () => {
    // It said 7 languages and left out Persian for months after fa shipped.
    const md = fs.readFileSync(path.join(repoRoot, 'docs/user-guide/getting-started.md'), 'utf8');
    const row = md.split('\n').find((l) => l.startsWith('| Internationalization')) ?? '';
    const listed = row.match(/\(([A-Z, ]+)\)/)?.[1].split(/,\s*/).map((c) => c.toLowerCase()) ?? [];
    expect(listed.sort()).toEqual([...LANGUAGE_CODES].sort());
    expect(row).toContain(`${LANGUAGE_CODES.length} languages`);
  });
});

describe('AGENTS.md stays portable', () => {
  it('contains no project-specific tokens', () => {
    const core = fs.readFileSync(path.join(repoRoot, 'AGENTS.md'), 'utf8').toLowerCase();
    const forbidden = [
      'zmNinja',
      'ZoneMinder',
      'zoneminder',
      'getProfileSettings',
      'useBandwidthSettings',
      'ErrorBanner',
      'agents/project',
      'Capacitor',
      'Zustand',
      'app/src',
    ];
    for (const token of forbidden) {
      expect(core.includes(token.toLowerCase()), `AGENTS.md contains "${token}"`).toBe(false);
    }
  });

  it('instruction files stay inside the token budget', () => {
    // These files load into every agent session (CLAUDE.md is the
    // Claude-only shim). Raising this budget is a deliberate act that needs
    // a reason in the commit message, like the lint ratchet (C7). Lowering
    // it is always welcome.
    // 2000 -> 2050 (refs #337): the assistant tool-loop contract gained the
    // multi-server path, and the entry was already compressed to pay for most
    // of it. A contract nobody can find is worse than 50 words.
    // 2050 -> 2100 (refs #385 follow-up): P2 and C6 gained the gates M1
    // demands (proven-red job, quality ratchet), P1 the out-of-scope ledger
    // and acceptance lines; the verification section was compressed to pay
    // for half of it.
    // 2100 -> 4000 (maintainer decision, 2026-08-30): headroom, not a target.
    // Context windows stopped being the constraint; instruction-following
    // degrades with rule count, not file size, so the discipline stays the
    // same: gates over prose, playbooks over always-loaded text, and every
    // addition still answers "can a script check this instead". The files
    // sit at ~2100; treat the gap as room for future rules, not an invitation.
    const WORD_BUDGET = 4000;
    const words = (f: string) =>
      fs.readFileSync(path.join(repoRoot, f), 'utf8').split(/\s+/).filter(Boolean).length;
    const total = words('AGENTS.md') + words('AGENTS.project.md') + words('CLAUDE.md');
    expect(total, `combined ${total} words > budget ${WORD_BUDGET}`).toBeLessThanOrEqual(WORD_BUDGET);
  });
});

describe('agent entry files load the instructions', () => {
  // Compares names exactly: macOS resolves `AGENTS.MD` to AGENTS.md, so an
  // existsSync check passes here while Linux agents load nothing.
  const existsExact = (file: string) => {
    const dir = path.dirname(file);
    return fs.existsSync(dir) && fs.readdirSync(dir).includes(path.basename(file));
  };

  it.each(['CLAUDE.md', '.gemini/GEMINI.md'])('every @import in %s names a real file', (entry) => {
    const text = fs.readFileSync(path.join(repoRoot, entry), 'utf8');
    const imports = [...text.matchAll(/@(\S+\.md)\b/gi)].map((m) => m[1]);
    expect(imports.length).toBeGreaterThan(0);
    for (const imp of imports) {
      const target = path.resolve(repoRoot, path.dirname(entry), imp);
      expect(existsExact(target), `${entry} imports ${imp}`).toBe(true);
    }
  });

  it('.gemini/GEMINI.md loads both instruction files', () => {
    const text = fs.readFileSync(path.join(repoRoot, '.gemini/GEMINI.md'), 'utf8');
    expect(text).toContain('@../AGENTS.md');
    expect(text).toContain('@../AGENTS.project.md');
  });
});

describe('knowledge files stay evidence-backed and private-data-free (M5)', () => {
  // Every playbook under agents/, so a new one is checked without a list edit.
  const knowledgeFiles = (function mdUnder(dir: string): string[] {
    return fs.readdirSync(path.join(repoRoot, dir), { withFileTypes: true }).flatMap((entry) => {
      const rel = `${dir}/${entry.name}`;
      if (entry.isDirectory()) return mdUnder(rel);
      return entry.name.endsWith('.md') ? [rel] : [];
    });
  })('agents');

  it('the PR template offers the Acceptance heading the pr-gates.yml job requires', () => {
    // This asserts the template only. It is NOT the gate on P1's
    // acceptance-lines clause and was read as one for a month, during which
    // four consecutive PRs shipped with no Acceptance section: a file
    // containing a heading says nothing about any PR body. The real gate is
    // the pr-acceptance job in pr-gates.yml, which reads the body.
    const template = fs.readFileSync(path.join(repoRoot, '.github/pull_request_template.md'), 'utf8');
    expect(template).toMatch(/^## Acceptance$/m);

    const gates = fs.readFileSync(path.join(repoRoot, '.github/workflows/pr-gates.yml'), 'utf8');
    expect(gates, 'the pr-acceptance job is what actually enforces P1').toMatch(/pr-acceptance:/);
  });

  it('every issue cited in out-of-scope has a reason line', () => {
    const md = fs.readFileSync(path.join(repoRoot, 'agents/project/out-of-scope.md'), 'utf8');
    const entries = md.split('\n- ').slice(1);
    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) {
      expect(entry.split(/\s+/).length, `entry too short to carry a reason: ${entry.slice(0, 60)}`).toBeGreaterThan(12);
    }
  });

  it('[A72] every commit hash cited under agents/ exists in this repo', () => {
    // Git abbreviates to as few as 7 characters and to more as the repo grows,
    // so any length counts. A hex token with no letter or no digit is a
    // number or a word, not a hash.
    const tokens = knowledgeFiles.flatMap((file) =>
      [...fs.readFileSync(path.join(repoRoot, file), 'utf8').matchAll(/\b[0-9a-f]{7,40}\b/g)].map((m) => m[0]),
    );
    const hashes = [...new Set(tokens.filter((t) => /[a-f]/.test(t) && /\d/.test(t)))];
    expect(hashes.length).toBeGreaterThan(0);
    const results = execFileSync('git', ['cat-file', '--batch-check'], {
      cwd: repoRoot,
      input: `${hashes.map((hash) => `${hash}^{commit}`).join('\n')}\n`,
      encoding: 'utf8',
    }).trim().split(/\r?\n/);
    const missing = results.filter((result) => result.endsWith(' missing'));
    expect(missing, 'cited commit hashes must resolve to commits').toEqual([]);
  });

  it('[A72] agent knowledge files contain no emails or IP addresses', () => {
    for (const file of knowledgeFiles) {
      const text = fs.readFileSync(path.join(repoRoot, file), 'utf8');
      expect(text, `${file} contains an IP address`).not.toMatch(/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/);
      expect(text, `${file} contains an email address`).not.toMatch(/\b[\w.+-]+@[\w-]+\.[\w.]+\b/);
    }
  });
});

describe('prose stays in developer voice (P10)', () => {
  it('no rst or agent-playbook heading starts with "The "', () => {
    const offenders: string[] = [];
    const guideDir = path.join(repoRoot, 'docs/developer-guide');
    for (const file of fs.readdirSync(guideDir).filter((f) => f.endsWith('.rst'))) {
      const lines = fs.readFileSync(path.join(guideDir, file), 'utf8').split('\n');
      lines.forEach((line, i) => {
        const next = lines[i + 1] ?? '';
        const isHeading = /^[=\-~^"]{3,}\s*$/.test(next) && next.trim().length >= line.trim().length - 2;
        if (isHeading && /^The /.test(line)) offenders.push(`${file}:${i + 1} ${line}`);
      });
    }
    for (const dir of ['agents/generic', 'agents/project']) {
      const full = path.join(repoRoot, dir);
      for (const file of fs.readdirSync(full).filter((f) => f.endsWith('.md'))) {
        fs.readFileSync(path.join(full, file), 'utf8')
          .split('\n')
          .forEach((line, i) => {
            if (/^#+ The /.test(line)) offenders.push(`${dir}/${file}:${i + 1} ${line}`);
          });
      }
    }
    expect(offenders, offenders.join('; ')).toEqual([]);
  });
});

describe('developer docs cite symbols, not line numbers', () => {
  it('no rst file carries a file.ts:NN citation', () => {
    // Line numbers rot silently as code moves; symbol names are greppable
    // and survive edits. GitHub #LNN anchors are covered by the next case.
    const offenders: string[] = [];
    const guideDir = path.join(repoRoot, 'docs/developer-guide');
    for (const file of fs.readdirSync(guideDir).filter((f) => f.endsWith('.rst'))) {
      fs.readFileSync(path.join(guideDir, file), 'utf8')
        .split('\n')
        .forEach((line, i) => {
          if (/\.(ts|tsx):\d+/.test(line)) offenders.push(`${file}:${i + 1} ${line.trim()}`);
        });
    }
    expect(offenders, `line-number citations found:\n${offenders.join('\n')}`).toEqual([]);
  });

  it('no rst file teaches a retired or invented symbol', () => {
    // Nothing checked developer-guide symbol truth, and it showed: four
    // chapters taught the HTTP singleton the Sessions contract deleted, and
    // applySSLTrustSetting was cited at seven sites without ever having
    // existed (the real function is applyTrustedCertificates). A contributor
    // following the guide wrote code the contract gate then rejected.
    const RETIRED: Record<string, string> = {
      getApiClient: 'getSession(profileId).client, or createStoreApiClient',
      setApiClient: 'getSession(profileId), which owns the per-profile client',
      resetApiClient: 'resetAuthGates, or drop the session from the registry',
      registerApiClientResetHook: 'resetAuthGates',
      applySSLTrustSetting: 'applyTrustedCertificates(candidate?: TrustCandidate)',
      // [A59] Only Ondemand monitors get frames=1 snapshots (useMonitorStream).
      ZM_DECODING_ALWAYS: 'ZM_DECODING_ONDEMAND: only Ondemand monitors get frames=1 snapshots',
      eventsData: 'useScopedEvents, whose pages branch on profileErrors.length',
    };

    // A name that comes back for real must update this list, not sit here
    // passing while the guide is right and the test is wrong.
    const revived = Object.keys(RETIRED).filter((name) =>
      srcFiles().some((f) => !f.endsWith('agents-contracts.test.ts') && new RegExp(`\\b${name}\\b`).test(read(f))),
    );
    expect(revived, `these are back in app/src; drop them from RETIRED: ${revived.join(', ')}`).toEqual([]);

    const offenders: string[] = [];
    const guideDir = path.join(repoRoot, 'docs/developer-guide');
    for (const file of fs.readdirSync(guideDir).filter((f) => f.endsWith('.rst'))) {
      fs.readFileSync(path.join(guideDir, file), 'utf8')
        .split('\n')
        .forEach((line, i) => {
          for (const [name, replacement] of Object.entries(RETIRED)) {
            if (new RegExp(`\\b${name}\\b`).test(line)) {
              offenders.push(`${file}:${i + 1} ${name} -> ${replacement}`);
            }
          }
        });
    }
    expect(offenders, `developer guide teaches symbols that do not exist:\n${offenders.join('\n')}`).toEqual([]);
  });

  it('[A59] no rst code sample uses a call shape from before per-profile sessions', () => {
    // Samples called getMonitors() and read state.accessToken off useAuthStore
    // long after every API function took the client first and the auth store
    // moved to per-profile slices. A copied sample did not compile.
    const clientFirst = new Set<string>();
    for (const f of fs.readdirSync(path.join(appSrc, 'api')).filter((n) => n.endsWith('.ts'))) {
      const text = read(path.join(appSrc, 'api', f));
      for (const m of text.matchAll(/export (?:async )?function (\w+)\s*(?:<[^>]*>)?\(\s*\w+\s*:\s*ApiClient\b/g)) {
        clientFirst.add(m[1]);
      }
    }
    expect(clientFirst.has('getMonitors'), 'the API scan found no client-first functions').toBe(true);
    const call = new RegExp(`(?<![\\w.])(${[...clientFirst].join('|')})\\(([^)]*)`, 'g');
    const flatAuth = /useAuthStore\(\(?\s*(\w+)\s*\)?\s*=>\s*\1\.(accessToken|refreshToken|isAuthenticated|accessTokenExpires)\b/;

    const offenders: string[] = [];
    const guideDir = path.join(repoRoot, 'docs/developer-guide');
    for (const file of fs.readdirSync(guideDir).filter((f) => f.endsWith('.rst'))) {
      let inCode = false;
      fs.readFileSync(path.join(guideDir, file), 'utf8')
        .split('\n')
        .forEach((line, i) => {
          if (/^\s*\.\. code(-block)?::/.test(line)) return void (inCode = true);
          if (inCode && line.trim() && !/^\s/.test(line)) inCode = false;
          if (!inCode) return;
          const code = line.replace(/\/\/.*$/, '').replace(/\s#\s.*$/, '');
          if (flatAuth.test(code)) offenders.push(`${file}:${i + 1} flat auth state: ${line.trim()}`);
          for (const m of code.matchAll(call)) {
            if (/function\s+$/.test(code.slice(0, m.index))) continue;
            const first = m[2].split(',')[0].trim();
            if (/\bclient\b|(getSession|getCurrentSession|resolveClient)\(/.test(first)) continue;
            offenders.push(`${file}:${i + 1} ${m[1]} without the client first: ${line.trim()}`);
          }
        });
    }
    expect(offenders, `old call shapes in the developer guide:\n${offenders.join('\n')}`).toEqual([]);
  });

  it('no source link pins a line number', () => {
    // A #LNN anchor is a line number wearing a URL. All 246 of them had
    // rotted: call-flows cited Monitors.tsx#L66 for the monitor-list query,
    // which by then was a group-filter comment, and the reader lands
    // confidently in the wrong place. The bare file link stays useful as the
    // code moves; the prose names the symbol.
    const offenders: string[] = [];
    const guideDir = path.join(repoRoot, 'docs/developer-guide');
    for (const file of fs.readdirSync(guideDir).filter((f) => f.endsWith('.rst'))) {
      fs.readFileSync(path.join(guideDir, file), 'utf8')
        .split('\n')
        .forEach((line, i) => {
          if (/blob\/[^\s>`]*#L\d+/.test(line)) offenders.push(`${file}:${i + 1} ${line.trim()}`);
        });
    }
    expect(offenders, `source links pinned to a line number:\n${offenders.join('\n')}`).toEqual([]);
  });

  it('no mermaid block contains a semicolon', () => {
    // Mermaid parses ";" as a statement separator, so a semicolon inside a
    // message label truncates the statement and the whole diagram renders as
    // "Syntax error in text" on readthedocs.
    const offenders: string[] = [];
    const guideDir = path.join(repoRoot, 'docs/developer-guide');
    for (const file of fs.readdirSync(guideDir).filter((f) => f.endsWith('.rst'))) {
      const lines = fs.readFileSync(path.join(guideDir, file), 'utf8').split('\n');
      let inMermaid = false;
      lines.forEach((line, i) => {
        if (/^\s*\.\. mermaid::/.test(line)) {
          inMermaid = true;
          return;
        }
        if (inMermaid && line.trim() && !/^\s/.test(line)) inMermaid = false;
        if (inMermaid && line.includes(';')) offenders.push(`${file}:${i + 1} ${line.trim()}`);
      });
    }
    expect(offenders, `semicolons inside mermaid blocks:\n${offenders.join('\n')}`).toEqual([]);
  });
});

/**
 * The Never clauses that a grep can decide.
 *
 * Eleven contracts in AGENTS.project.md cited this file as their gate while it
 * asserted only that the prose parsed and that the symbols it names exist. A
 * reader who skips review of anything a gate enforces was skipping eleven
 * unenforced contracts (M2). The clauses below are the ones a grep can settle;
 * the rest now say `Gate: review.` and mean it.
 *
 * Comments are stripped before matching, so a doc comment that names a
 * forbidden call (useBandwidthSettings.ts, providers/openai.ts) is not a hit.
 */
describe('contract Never clauses a grep can decide', () => {
  const stripComments = (code: string) =>
    code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

  /** Every non-test source file as [repo-relative path, comment-free text]. */
  const codeFiles = (): [string, string][] =>
    srcFiles()
      .filter((f) => !f.includes('__tests__'))
      .map((f) => [srcRelativePath(f), stripComments(read(f))]);

  const offenders = (pattern: RegExp, exempt: (rel: string) => boolean = () => false) =>
    codeFiles()
      .filter(([rel, code]) => !exempt(rel) && pattern.test(code))
      .map(([rel]) => rel);

  it('Logging: no console calls outside the logger itself', () => {
    expect(
      offenders(/\bconsole\.\w/, (f) => f === 'lib/logger.ts' || f.startsWith('lib/log-file/')),
    ).toEqual([]);
  });

  // AppLayout's cue watches <main>; a page that scrolls inside its own
  // container never makes <main> overflow, so it has to mount the cue itself.
  it('Scroll cue: every page with its own scroller mounts MoreBelowCue', () => {
    const exempt = new Set([
      // Its own scroller is the fullscreen overlay; the page view scrolls in <main>.
      'pages/LiveActivity.tsx',
      // Has its own scroll pad and pinch zoom.
      'pages/Montage.tsx',
      // First-run setup, rendered outside AppLayout.
      'pages/ProfileForm.tsx',
    ]);
    const missing = codeFiles()
      .filter(([rel, code]) => /^pages\/[^/]+\.tsx$/.test(rel) && /\boverflow-(y-)?auto\b/.test(code))
      .filter(([rel, code]) => !exempt.has(rel) && !code.includes('<MoreBelowCue'))
      .map(([rel]) => rel);
    expect(missing).toEqual([]);
  });

  it('HTTP: no raw fetch or axios outside lib/http', () => {
    expect(offenders(/(^|[^.\w])fetch\s*\(|\baxios\b/, (f) => f.startsWith('lib/http'))).toEqual(
      [],
    );
  });

  // Every Capacitor plugin the app depends on, whatever its scope
  // (@capacitor, @capacitor-community, @aparajita, @capawesome, ...), read
  // from package.json so a new plugin is covered without a gate edit.
  // @capacitor/core holds Capacitor/registerPlugin themselves, not a plugin.
  const pluginSpecifier = (() => {
    const pkg = JSON.parse(read(path.join(repoRoot, 'app/package.json'))) as {
      dependencies: Record<string, string>;
    };
    const names = Object.keys(pkg.dependencies).filter(
      (name) => /capacitor|capawesome/.test(name) && name !== '@capacitor/core',
    );
    return names.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  })();

  it('[A73] Native: Capacitor plugins are imported dynamically, never statically', () => {
    expect(pluginSpecifier.split('|')).toContain('@aparajita/capacitor-secure-storage');
    // A type-only import is erased and loads nothing at runtime.
    expect(
      offenders(new RegExp(String.raw`^import\s+(?!type\b)[^;]*?from\s+['"](?:${pluginSpecifier})['"/]`, 'm')),
    ).toEqual([]);
  });

  it('Native: no promise resolves with a registerPlugin proxy', () => {
    // The proxy answers every property access with a native method call, so
    // resolving a promise with it makes the runtime probe `.then` as a plugin
    // method. iOS rejects it ("App.then() is not implemented on ios"), the
    // promise that adopted the proxy never settles, and the awaiter hangs for
    // good: the listener never registers and no catch ever runs (refs #507).
    // Resolve with an object the plugin sits inside and destructure after the
    // await. Unit tests cannot see this - a mock plugin is a plain object,
    // which is not a thenable - so the shapes are caught here instead.
    const plugin = String.raw`['"](?:@capacitor(?:-\w+)*\/(?!core)[^'"]+|(?:${pluginSpecifier})[^'"]*|[^'"]*\/plugins\/[^'"]+)['"]`;
    const shapes = [
      // .then((m) => m.App), whether the import is inline or ref-cached.
      // A plugin export is capitalized, which keeps a data-shaped
      // `.then((r) => r.rows)` out of the match.
      /\.then\(\s*\(?\s*(\w+)\s*\)?\s*=>\s*\1\.[A-Z]\w*/,
      // return (await import('@capacitor/app')).App
      new RegExp(String.raw`(?:return|=>)\s*\(\s*await\s+import\(\s*${plugin}\s*\)\s*\)\.\w+`),
    ];
    // const { App } = await import('@capacitor/app'); ... return App;
    const returnsBinding = (code: string) =>
      [
        ...code.matchAll(
          new RegExp(String.raw`const\s*\{([^}]*)\}\s*=\s*await\s+import\(\s*${plugin}\s*\)`, 'g'),
        ),
      ]
        .flatMap((m) => m[1].split(',').map((part) => part.split(':').pop()!.trim()))
        .filter(Boolean)
        .some((binding) => new RegExp(String.raw`return\s+${binding}\s*;`).test(code));

    expect(
      codeFiles()
        .filter(([, code]) => shapes.some((s) => s.test(code)) || returnsBinding(code))
        .map(([rel]) => rel),
    ).toEqual([]);
  });

  it('[A23] Aggregation: entity paths come from eventPath and monitorPath', () => {
    // A hand-built path is how two sites lost the owning server (refs #643).
    expect(
      offenders(/`\/all\/(events|monitors)\/\$\{/, (f) => f === 'lib/navigation.ts' || f === 'App.tsx'),
    ).toEqual([]);
    expect(offenders(/navigate\(\s*`\/events\/\$\{/)).toEqual([]);
  });

  it('Server queries: no inline queryKey arrays outside the key factory', () => {
    expect(offenders(/queryKey:\s*\[/, (f) => f.startsWith('lib/query/'))).toEqual([]);
  });

  it('Service boundary: no service statically imports a store', () => {
    // Type-only imports are erased and reach no store at runtime; the gate in
    // no-circular-deps.test.ts skips them for the same reason.
    expect(
      offenders(
        /^import\s+(?!type\b)[^;]*?from\s+['"][^'"]*\/stores\//m,
        (f) => !f.startsWith('services/'),
      ),
    ).toEqual([]);
  });

  it('Stores: no whole-store subscription', () => {
    // `useXStore()` with no selector re-renders on every store write. The
    // contract's sanctioned shape is a selector per field (useShallow for
    // several); the count was zero when this landed, so zero is the number.
    expect(offenders(/\buse[A-Z]\w*Store\(\)/)).toEqual([]);
  });

  it('[A74] Polling: no literal refresh interval outside the bandwidth hook', () => {
    // Users tune every interval through useBandwidthSettings; a literal
    // 30000 in a component is a bug even though it works (Polling contract).
    // Two seconds and up counts as a refresh. Faster literals are display
    // ticks (an elapsed-seconds counter runs at 1000) and cost no bandwidth.
    // A literal is a number or a product of numbers (30 * 1000).
    const literal = String.raw`\d[\d_]*(?:\s*\*\s*\d[\d_]*)*`;
    const ms = (expr: string) =>
      expr.split('*').reduce((product, n) => product * Number(n.trim().replace(/_/g, '')), 1);
    /** The literal delays in one file: option values, and setInterval's last argument. */
    const delays = (code: string) => {
      const found = [...code.matchAll(new RegExp(String.raw`\b(?:refetchInterval|staleTime)\s*:\s*(${literal})`, 'g'))]
        .map((m) => m[1]);
      // Walk each setInterval( to its closing paren, so a block body with
      // semicolons in it still reaches the delay after `}, `.
      for (const m of code.matchAll(/\bsetInterval\(/g)) {
        let depth = 1;
        let i = m.index! + m[0].length;
        for (; i < code.length && depth > 0; i++) {
          if (code[i] === '(') depth++;
          else if (code[i] === ')') depth--;
        }
        const last = new RegExp(String.raw`,\s*(${literal})\s*,?\s*\)$`).exec(code.slice(m.index, i));
        if (last) found.push(last[1]);
      }
      return found.filter((expr) => ms(expr) >= 2000);
    };
    // The gate's own reading of the two forms it once missed.
    expect(delays('useQuery({ refetchInterval: 30 * 1000 })')).toEqual(['30 * 1000']);
    expect(delays('setInterval(() => { refetch(); }, 30000)')).toEqual(['30000']);
    expect(delays('setInterval(tick, 1000); setTimeout(() => { a(); }, 5000)')).toEqual([]);
    expect(
      codeFiles()
        .filter(([rel, code]) => !rel.startsWith('hooks/useBandwidthSettings') && delays(code).length > 0)
        .map(([rel]) => rel),
    ).toEqual([]);
  });

  it('Date and time: no literal date-fns pattern in a component or page', () => {
    // Rendering goes through useDateTimeFormat / formatAppDate so the user's
    // locale and 12/24-hour choice apply everywhere. A `format(d, 'yyyy-MM-dd')`
    // in a component bypasses both.
    expect(
      offenders(/\bformat\([^;\n]*?,\s*['"][^'"]*(?:yyyy|MM|dd|HH|mm|ss)/, (f) =>
        !/^(components|pages)\//.test(f),
      ),
    ).toEqual([]);
  });

  it('Settings: no server-scoped key read off useCurrentProfile() settings', () => {
    // With an aggregate selected, useCurrentProfile() is the aggregate's own
    // bucket, so a server-scoped key read there ignores the owning server's
    // value. Read it from useProfileById(ownerProfileId) instead. The Settings
    // page edits these keys and is exempt; its writers are its own contract.
    const keys = SERVER_SCOPED_SETTINGS.join('|');
    const readsServerKey = (code: string) =>
      [...code.matchAll(/\{([^}]*)\}\s*=\s*useCurrentProfile\(\)/g)]
        .map((m) => /\bsettings\s*(?::\s*(\w+))?/.exec(m[1]))
        .filter((m): m is RegExpExecArray => m !== null)
        .map((m) => m[1] ?? 'settings')
        .some((name) =>
          new RegExp(
            String.raw`\b${name}\??\.(?:${keys})\b|\{[^}]*\b(?:${keys})\b[^}]*\}\s*=\s*${name}\b`,
          ).test(code),
        ) || new RegExp(String.raw`useCurrentProfile\(\)\.settings\??\.(?:${keys})\b`).test(code);
    expect(
      codeFiles()
        .filter(
          ([rel, code]) =>
            !rel.startsWith('components/settings/') && rel !== 'pages/Settings.tsx' && readsServerKey(code),
        )
        .map(([rel]) => rel),
    ).toEqual([]);
  });

  it('Error handling: abort checks go through isAbortError', () => {
    // DOMException does not extend Error in browsers and an abort can arrive
    // wrapped; the helper checks the name, which is the part that holds.
    expect(offenders(/instanceof\s+DOMException/, (f) => f === 'lib/is-abort-error.ts')).toEqual([]);
  });

  it('Montage layout: only useMontageGrid writes a workingLayout, and only useFillHeight measures', () => {
    // useMontageGrid stamps sizedAt on every write; a write from elsewhere
    // loses the size, and the next open rebuilds a template out of shape.
    const isMontage = (f: string) => f === 'pages/Montage.tsx' || f.startsWith('components/montage/');
    const writers = codeFiles().filter(([, code]) => /\bworkingLayout\s*:/.test(code)).map(([rel]) => rel);
    expect(writers.sort()).toEqual(['components/montage/hooks/useMontageGrid.ts', 'stores/settings.ts']);
    // The montage scroller is as tall as its content, so a height read from it
    // feeds back into itself.
    const measures = codeFiles()
      .filter(([rel, code]) => isMontage(rel) && /\b(?:(?:client|offset|scroll)Height|getBoundingClientRect)\b/.test(code))
      .map(([rel]) => rel);
    expect(measures).toEqual(['components/montage/hooks/useFillHeight.ts']);
  });

  it('Controls: a hover reveal applies only where the screen can hover', () => {
    // On touch, WebKit counts a tap that reveals content as a hover and drops
    // its click. A pointer-events-none overlay takes no tap, so it may reveal.
    const reveals = codeFiles().flatMap(([rel, code]) =>
      code
        .split('\n')
        .filter((line) => /(?<![\w\])]:)(?:group-|peer-)?hover(?:\/[\w-]+)?:(?:opacity-100|visible|block|flex|inline-flex)\b/.test(line))
        .filter((line) => /(?<![\w:-])(?:opacity-0|invisible|hidden)\b/.test(line) && !line.includes('pointer-events-none'))
        .map((line) => `${rel}: ${line.trim()}`),
    );
    expect(reveals).toEqual([]);
  });

  it('Localization: no English literal in a text attribute, a toast, or one-line JSX text', () => {
    expect(
      offenders(
        /\s(?:title|placeholder|aria-label|alt|label)="[A-Z][a-z]+[^"]*"|\btoast(?:\.\w+)?\(\s*['"`][A-Z]|<[a-z]\w*(?:\s[^<>]*)?>\s*[A-Z][a-z]+(?:\s+[A-Za-z]+)*[.!?:]?\s*<\//,
      ),
    ).toEqual([]);
  });

  // JSX text on its own line, between a tag that ends one line and a tag that
  // starts the next, slipped past the one-line pattern (refs #643 P3-1).
  it('[A5] Localization: no English JSX text on its own line', () => {
    expect(
      offenders(/[^=]>[ \t]*\n[ \t]*[A-Z][a-z]+(?:[ \t]+[A-Za-z]+)*[.!?:]?[ \t]*\n[ \t]*</),
    ).toEqual([]);
  });

  // An English phrase ahead of an expression (`<p>Error loading video: {error}</p>`)
  // slipped past the one-line pattern, as did an English fallback handed to
  // setError (refs #643 P11-6).
  it('[A50] Localization: no English JSX text before an expression, and no English fallback in setError(', () => {
    expect(
      offenders(
        /<[a-z]\w*(?:\s[^<>]*)?>\s*[A-Z][a-z]+(?:\s+[A-Za-z]+)*[.!?:]?\s*\{|\bsetError\([^;]*?(?:\|\||\?\?|:)\s*['"`][A-Z][a-z]/,
      ),
    ).toEqual([]);
  });
});

describe('Sessions contract', () => {
  // ApiClient is built either directly (createApiClient, api/client.ts) or
  // via its store-wired wrapper (createStoreApiClient, api/store-gates.ts).
  // Sanctioned callers, per grep evidence (refs #337):
  //  - api/store-gates.ts    the gate factory; sole caller of createApiClient
  //  - services/sessions.ts  the live per-profile session registry
  //  - services/discovery.ts, pages/ProfileForm.tsx
  //                          pre-save probe flows: build a client for an
  //                          un-saved profile before it has a session
  const SANCTIONED = [
    'api/store-gates.ts',
    'services/sessions.ts',
    'services/discovery.ts',
    'pages/ProfileForm.tsx',
  ];

  it('ApiClient is constructed only in sanctioned files', () => {
    const offenders = srcFiles().filter(
      (f) =>
        !SANCTIONED.some((ok) => srcRelativePath(f).endsWith(ok)) &&
        !f.includes('__tests__') &&
        !srcRelativePath(f).endsWith('api/client.ts') &&
        /\bcreate(?:Store)?ApiClient\s*\(/.test(read(f)),
    );
    expect(offenders).toEqual([]);
  });

  it('the deleted singleton stays deleted', () => {
    const offenders = srcFiles().filter((f) => /\b(getApiClient|setApiClient)\b/.test(read(f)));
    expect(offenders).toEqual([]);
  });

  it('the profile-id sentinels and the virtual prefix live only beside the brand', () => {
    // The virtual prefix joins the two sentinels here: it is the shape
    // isVirtualProfileId/isAggregateProfileId test for, so a second copy of
    // the literal is a second definition of what "aggregate" means. Callers
    // import the helpers instead, and mint ids with mintVirtualProfileId().
    //
    // The prefix match is open-ended, unlike the two sentinels: those are
    // whole ids, but this is a prefix, so '__virtual_legacy' hand-written
    // anywhere is the same second definition and has to be caught too.
    // Refs #337.
    const offenders = srcFiles().filter(
      (f) =>
        (read(f).includes("'__all_profiles__'") ||
          read(f).includes("'__probe__'") ||
          /['"`]__virtual_/.test(read(f))) &&
        !srcRelativePath(f).endsWith('api/types.ts'),
    );
    expect(offenders).toEqual([]);
  });

  it('stores/auth.ts never statically imports services/sessions.ts', () => {
    // sessions.ts injects a gate instead (see its file header) precisely to
    // avoid this cycle; a static import here would reintroduce it.
    const authFile = srcFiles().find((f) => srcRelativePath(f).endsWith('stores/auth.ts'))!;
    expect(/from\s+['"][^'"]*services\/sessions['"]/.test(read(authFile))).toBe(false);
  });
});

/**
 * Native contract: ACCESS_LOCAL_NETWORK is declared with the targetSdk bump
 * that makes it mandatory, never before it.
 *
 * Android grants local network access implicitly through INTERNET while an app
 * targets API 36 or lower, and Google's guide is explicit that such an app must
 * not declare the permission. Declaring it early forfeits the implicit grant on
 * an Android 17 device: the toggle shows up default-denied, the app never asks
 * for it, and every LAN server times out (#350).
 */
/**
 * Native logging never passes through the Logging contract's sanitizer, which
 * lives on the JS side. `agents/project/native.md` said of it "Nothing gates
 * it, so it is on you", and M1 predicts what happens next: the rule has now
 * been broken on both platforms (#307 on Android, the iOS extension since).
 *
 * The check is a heuristic, deliberately. It strips string literals so a
 * static message mentioning "URL" is not a hit, then looks for a risky
 * identifier among what is left, which is the arguments. It will occasionally
 * flag something harmless. That is the point: every hit has to carry a written
 * `// log-safe:` reason, so the decision is recorded next to the code instead
 * of being rediscovered by the next review.
 */
describe('Native contract: no bridge URL or raw error in a native log', () => {
  const NATIVE_ROOTS = ['app/ios/App', 'app/android/app/src/main/java'];
  const SKIP_DIRS = ['DerivedData', 'Pods', 'build'];
  const LOG_CALL = /(NSLog|os_log|CAPLog\.print|Log\.[dewiv])\s*\(/;
  const RISKY = /\b(url|uri|absoluteString|getMessage\(\)|localizedDescription)\b/i;
  const STRING_LITERAL = /"(?:[^"\\]|\\.)*"/g;
  const EXCUSED = /\/\/\s*log-safe:/;

  const nativeSources = (): string[] => {
    const out: string[] = [];
    const walk = (dir: string) => {
      if (!fs.existsSync(dir)) return;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) {
          if (SKIP_DIRS.includes(entry.name)) continue;
          walk(path.join(dir, entry.name));
        } else if (/\.(swift|java)$/.test(entry.name)) {
          out.push(path.join(dir, entry.name));
        }
      }
    };
    for (const root of NATIVE_ROOTS) walk(path.join(repoRoot, root));
    return out;
  };

  it('finds native sources to scan at all', () => {
    // Without this the suite passes by scanning nothing after any path move.
    expect(nativeSources().length).toBeGreaterThan(5);
  });

  it('every logged URL or raw error carries a written log-safe reason', () => {
    const offenders: string[] = [];
    for (const file of nativeSources()) {
      const lines = read(file).split('\n');
      lines.forEach((line, i) => {
        if (!LOG_CALL.test(line)) return;
        if (!RISKY.test(line.replace(STRING_LITERAL, '""'))) return;
        if (EXCUSED.test(line) || (i > 0 && EXCUSED.test(lines[i - 1]))) return;
        offenders.push(`${path.relative(repoRoot, file)}:${i + 1} ${line.trim().slice(0, 90)}`);
      });
    }
    expect(
      offenders,
      `native log of a URL or raw error with no // log-safe: reason:\n${offenders.join('\n')}`,
    ).toEqual([]);
  });
});

describe('Native contract: Android String.format is locale-independent', () => {
  it('[A56] every String.format in the Android sources passes Locale.ROOT', () => {
    // Without a Locale, %f follows the device language: German prints
    // "960,000000" and Persian prints its own digits, so a formatted script
    // such as TvCursorLayout's edge scroll is a JavaScript syntax error there.
    const javaRoot = path.join(repoRoot, 'app/android/app/src/main/java');
    const javaFiles: string[] = [];
    const walkJava = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walkJava(full);
        else if (entry.name.endsWith('.java')) javaFiles.push(full);
      }
    };
    walkJava(javaRoot);
    expect(javaFiles.length).toBeGreaterThan(5);

    const offenders: string[] = [];
    for (const file of javaFiles) {
      for (const m of read(file).matchAll(/String\.format\(\s*([^,]*)/g)) {
        if (m[1].trim() !== 'Locale.ROOT') offenders.push(`${path.relative(repoRoot, file)}: ${m[0].trim().slice(0, 40)}`);
      }
    }
    expect(offenders, `String.format without Locale.ROOT:\n${offenders.join('\n')}`).toEqual([]);
  });
});

describe('Native contract: iOS cookie jar stays empty', () => {
  it('AppDelegate refuses cookies, so Capacitor cannot flood the WebKit networking process', () => {
    // Capacitor's iOS HTTP plugin runs setCookiesFromResponse on every single
    // response, and that ends in syncCookiesToWebView(): a loop over the whole
    // shared cookie jar that pushes one WKHTTPCookieStore.setCookie IPC message
    // per cookie held. ZoneMinder sets ZMSESSID on every reply, so the jar fills
    // and each later response re-pushes all of it. A montage of monitors makes
    // one event-count request per tile, which queued 129 of those messages at
    // the networking process - the same process that serves every <img> MJPEG
    // load ("Too many messages (129) in the queue to remote PID ... most common:
    // 129 WebCookieManager_SetCookie messages", refs #507). Android has no such
    // path: its CookieManager is in-process, which is why only iOS showed this.
    // The plugin exposes no flag to turn the sync off. Refusing cookies at the
    // jar leaves that loop nothing to iterate. The app reads no cookie anywhere
    // and authenticates with a token in the query string.
    const source = read(path.join(repoRoot, 'app/ios/App/App/AppDelegate.swift'));
    expect(source).toMatch(/HTTPCookieStorage\.shared\.cookieAcceptPolicy\s*=\s*\.never/);
  });
});

describe('Native contract: Android local network permission', () => {
  it('declares ACCESS_LOCAL_NETWORK only once targetSdk requires it', () => {
    const androidDir = path.join(repoRoot, 'app/android');
    const target = Number(
      /targetSdkVersion\s*=\s*(\d+)/.exec(read(path.join(androidDir, 'variables.gradle')))?.[1],
    );
    expect(target).toBeGreaterThanOrEqual(36);

    const manifest = read(path.join(androidDir, 'app/src/main/AndroidManifest.xml'));
    const declared = /<uses-permission[^>]*android\.permission\.ACCESS_LOCAL_NETWORK/.test(manifest);

    if (target < 37) {
      expect(declared, 'ACCESS_LOCAL_NETWORK must not be declared below targetSdk 37').toBe(false);
      return;
    }
    // From 37 the permission is mandatory, and a declaration nobody requests at
    // runtime leaves users with the same dead LAN.
    expect(declared, 'targetSdk 37+ must declare ACCESS_LOCAL_NETWORK').toBe(true);
    expect(
      sourceText.includes('ACCESS_LOCAL_NETWORK'),
      'targetSdk 37+ needs a runtime permission request in app code',
    ).toBe(true);
  });
});

describe('Native contract: Android push notifications have a status-bar icon', () => {
  it('ships the ic_stat_notification drawable the event server names, and defaults to it', () => {
    // zmeventnotification sends android.notification.icon = "ic_stat_notification"
    // on every push. Without that drawable Android draws the launcher icon's
    // silhouette, a blank white circle (refs #540).
    const mainDir = path.join(repoRoot, 'app/android/app/src/main');
    const icon = read(path.join(mainDir, 'res/drawable/ic_stat_notification.xml'));
    expect(icon).toMatch(/<vector[\s>]/);

    const manifest = read(path.join(mainDir, 'AndroidManifest.xml'));
    expect(manifest).toMatch(
      /android:name="com\.google\.firebase\.messaging\.default_notification_icon"\s+android:resource="@drawable\/ic_stat_notification"/,
    );
  });
});

describe('Native contract: R8 keeps Capacitor plugin metadata', () => {
  it('does not optimize the release build without keeping PluginHandle', () => {
    const androidDir = path.join(repoRoot, 'app/android');
    const gradle = read(path.join(androidDir, 'app/build.gradle'));
    const optimizing = /getDefaultProguardFile\('proguard-android-optimize\.txt'\)/.test(gradle);
    if (!optimizing) return;

    // -optimize drops -dontoptimize, and R8's field optimization then deletes
    // PluginHandle.pluginAnnotation, so getPluginAnnotation() returns null and
    // every Capacitor permission check NPEs in Bridge.getPermissionStates.
    // That shipped in 2.2.1 and crashed the app on open. Optimizing
    // again is fine, but only with the reflective metadata kept.
    const rules = read(path.join(androidDir, 'app/proguard-rules.pro'));
    expect(
      /-keepclassmembers class com\.getcapacitor\.PluginHandle/.test(rules),
      'proguard-android-optimize.txt needs a keep rule for com.getcapacitor.PluginHandle members',
    ).toBe(true);
  });
});

describe('developer docs reference valid rule IDs', () => {
  it('every "rule <id>" reference resolves', () => {
    // Derived from AGENTS.md so adding or removing a rule cannot desync
    // this set (it did once, when M5 landed without a matching update).
    const core = fs.readFileSync(path.join(repoRoot, 'AGENTS.md'), 'utf8');
    const valid = new Set([...core.matchAll(/^- ([IPCM][0-9]+)\./gm)].map((m) => m[1]));
    expect(valid.size).toBeGreaterThanOrEqual(20);
    const guideDir = path.join(repoRoot, 'docs/developer-guide');
    for (const file of fs.readdirSync(guideDir).filter((f) => f.endsWith('.rst'))) {
      const text = fs.readFileSync(path.join(guideDir, file), 'utf8');
      for (const m of text.matchAll(/\brules? ([IPCM]?[0-9]+)\b/gi)) {
        expect(valid.has(m[1].toUpperCase()), `${file}: unknown rule id "${m[1]}"`).toBe(true);
      }
    }
  });
});

/**
 * Localization contract, mechanical half: a translated string may say anything
 * it likes, but it has to interpolate the same values `en` does.
 *
 * A dropped or renamed `{{param}}` is invisible to the existing key gate,
 * which only checks that keys exist. The string still renders - it just
 * renders without the monitor name, the count, or the server it was about, in
 * one language only, which nobody reviewing an English diff would notice.
 */
describe('Localization contract', () => {
  const localesDir = path.join(appSrc, 'locales');

  /** Every leaf string, keyed by its dotted path. */
  function flatten(node: unknown, prefix = '', acc = new Map<string, string>()): Map<string, string> {
    if (typeof node === 'string') {
      acc.set(prefix, node);
    } else if (node && typeof node === 'object') {
      for (const [key, value] of Object.entries(node)) {
        flatten(value, prefix ? `${prefix}.${key}` : key, acc);
      }
    }
    return acc;
  }

  /** Names only: `{{count}}` and `{{count, number}}` are the same parameter. */
  function placeholders(text: string): Set<string> {
    return new Set([...text.matchAll(/\{\{\s*([^}\s,]+)/g)].map((m) => m[1]));
  }

  function load(locale: string): Map<string, string> {
    return flatten(JSON.parse(read(path.join(localesDir, locale, 'translation.json'))));
  }

  it('every locale interpolates the same values as en, key for key', () => {
    const en = load('en');
    // 1380 today. A floor with real slack in it would let a partial parse
    // through and report parity over a handful of keys.
    expect(en.size).toBeGreaterThan(1000);

    const others = fs
      .readdirSync(localesDir, { withFileTypes: true })
      .filter((e) => e.isDirectory() && e.name !== 'en' && e.name !== '__tests__')
      .map((e) => e.name);
    expect(others.length).toBeGreaterThanOrEqual(4);

    const mismatches: string[] = [];
    for (const locale of others) {
      for (const [key, text] of load(locale)) {
        const enText = en.get(key);
        // Keys en does not have are the key gate's business, not this one.
        if (enText === undefined) continue;
        const expected = placeholders(enText);
        const actual = placeholders(text);
        const missing = [...expected].filter((p) => !actual.has(p));
        const extra = [...actual].filter((p) => !expected.has(p));
        if (missing.length || extra.length) {
          const parts = [
            missing.length ? `missing ${missing.map((p) => `{{${p}}}`).join(', ')}` : '',
            extra.length ? `unexpected ${extra.map((p) => `{{${p}}}`).join(', ')}` : '',
          ].filter(Boolean);
          mismatches.push(`${locale}: ${key} - ${parts.join(', ')}`);
        }
      }
    }

    expect(mismatches, `Placeholder drift against en:\n${mismatches.join('\n')}`).toEqual([]);
  });

  it('no locale holds an English string copied over', () => {
    // Key parity passes on a copy of the English file, and two branches came in
    // that way (6c4005000, cf83f5c39). One-word strings are often the same word.
    const sameOnPurpose = new Set([
      ...LANGUAGE_CODES.flatMap((code) => [`${code}: assistant.title`, `${code}: notification_settings.mode_es`]),
      // Spelled the same in that language.
      'de: monitors.alarm_max_fps',
      'de: settings.app_version',
      'de: settings.zm_version',
      'it: settings.all_mode_streaming_per_server',
      // The feature's name.
      'it: monitor_detail.pip',
      'ru: live_activity.title',
      'ru: sidebar.live_activity',
    ]);
    const en = load('en');
    const words = (text: string) =>
      text.replace(/\{\{.*?\}\}/g, '').split(/\s+/).filter((w) => /[a-z]{2}/.test(w)).length;
    const long = [...en].filter(([, text]) => words(text) >= 2);
    expect(long.length).toBeGreaterThan(500);

    const copied = LANGUAGE_CODES.filter((code) => code !== 'en').flatMap((code) => {
      const locale = load(code);
      return long.filter(([key, text]) => locale.get(key) === text).map(([key]) => `${code}: ${key}`);
    });
    expect(copied.filter((c) => !sameOnPurpose.has(c))).toEqual([]);
  });
});
