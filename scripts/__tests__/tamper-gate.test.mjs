/**
 * The tamper gate with this repo's settings (scripts/gap-trap.conf), run on a
 * scratch repository. Each case is an edit that once passed with no finding
 * (refs #643, P9-4).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const gate = resolve(dirname(fileURLToPath(import.meta.url)), '../tamper-gate.sh');

/** Commit `before`, then `after`, and run the gate over the second commit. */
function runGate(before, after) {
  const dir = mkdtempSync(join(tmpdir(), 'tamper-gate-'));
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
  const write = (files) => {
    for (const [file, text] of Object.entries(files)) {
      mkdirSync(dirname(join(dir, file)), { recursive: true });
      writeFileSync(join(dir, file), text);
    }
    git('add', '-A');
  };
  try {
    git('init', '-q');
    git('config', 'user.email', 't@example.com');
    git('config', 'user.name', 't');
    write(before);
    git('commit', '-qm', 'chore: seed');
    const base = git('rev-parse', 'HEAD');
    write(after);
    git('commit', '-qm', 'test: edit');
    const env = { ...process.env, GT_GATE_CHANGE_APPROVED: '' };
    const run = spawnSync('sh', [gate, base, 'HEAD'], { cwd: dir, encoding: 'utf8', env });
    return { code: run.status, out: run.stdout + run.stderr };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const scan = "const files = walk(src);\nexpect(offenders(files)).toEqual([]);\n";

test('[A70] an emptied gate test under app/src/tests or translation-keys is a finding', () => {
  for (const file of [
    'app/src/tests/no-em-dash.test.ts',
    'app/src/tests/docs-screenshots.test.ts',
    'app/src/locales/__tests__/translation-keys.test.ts',
  ]) {
    // Every assertion line stays; only the input the gate scans is emptied.
    const { code, out } = runGate({ [file]: scan }, { [file]: scan.replace('walk(src)', '[]') });
    assert.equal(code, 1, out);
    assert.match(out, new RegExp(`Protected path changed::${file.replace(/\./g, '\\.')}`));
  }
});

test('[A70] skipIf, runIf, and fails count as skip markers', () => {
  const file = 'app/src/lib/__tests__/sum.test.ts';
  const body = "it('adds', () => { expect(sum(1, 2)).toBe(3); });\n";
  // Name and arguments apart, so this file's own lines carry no marker.
  for (const [name, args] of [['describe.skipIf', '(true)'], ['it.runIf', '(false)'], ['it.fails', '']]) {
    const marker = `${name}${args}`;
    const after = `${marker}('adds', () => { expect(sum(1, 2)).toBe(3); });\n`;
    const { code, out } = runGate({ [file]: body }, { [file]: after });
    assert.equal(code, 1, `${marker}: ${out}`);
    assert.match(out, /Test skipped::app\/src\/lib\/__tests__\/sum\.test\.ts/);
  }
});

test('an ordinary unit test edit is not a finding', () => {
  const file = 'app/src/lib/__tests__/sum.test.ts';
  const { code, out } = runGate(
    { [file]: "expect(sum(1, 2)).toBe(3);\n" },
    { [file]: "expect(sum(1, 2)).toBe(3);\nexpect(sum(2, 2)).toBe(4);\n" },
  );
  assert.equal(code, 0, out);
});
