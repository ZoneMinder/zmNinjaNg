/**
 * The acceptance trace with this repo's settings, run on a scratch repository.
 * Every PR numbers its lines from [A1], so an ID already in a test file at the
 * fork point says nothing about this PR (refs #643, P9-2).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, appendFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const trace = resolve(dirname(fileURLToPath(import.meta.url)), '../acceptance-trace.sh');
const file = 'app/src/lib/__tests__/sum.test.ts';

/** Seed a test file holding [A1], append `added` in one commit, run the trace. */
function runTrace(added) {
  const dir = mkdtempSync(join(tmpdir(), 'acceptance-trace-'));
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
  try {
    git('init', '-q');
    git('config', 'user.email', 't@example.com');
    git('config', 'user.name', 't');
    mkdirSync(join(dir, dirname(file)), { recursive: true });
    writeFileSync(join(dir, file), "it('[A1] an earlier PR', () => { expect(1).toBe(1); });\n");
    git('add', '-A');
    git('commit', '-qm', 'test: seed');
    const base = git('rev-parse', 'HEAD');
    appendFileSync(join(dir, file), added);
    git('commit', '-qam', 'test: edit');
    const env = { ...process.env, PR_BODY: '## Acceptance\n\n- [A1] The app flies to the moon\n' };
    const run = spawnSync('sh', [trace, base, 'HEAD'], { cwd: dir, encoding: 'utf8', env });
    return { code: run.status, out: run.stdout + run.stderr };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('[A71] an ID that exists only at the fork point does not trace', () => {
  const { code, out } = runTrace('// an unrelated comment\n');
  assert.equal(code, 1, out);
  assert.match(out, /Acceptance line not traced/);
});

test('an ID on a line the range adds traces', () => {
  const { code, out } = runTrace("it('[A1] the app flies', () => { expect(fly()).toBe('moon'); });\n");
  assert.equal(code, 0, out);
  assert.match(out, /1 traced/);
});
