/**
 * The docs gate (P10) with this repo's settings, run on a scratch repository.
 * A spec under docs/superpowers/ or an agent playbook under agents/ is not a
 * user or developer doc, so neither answers P10 (refs #643, P9-7).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const gate = resolve(dirname(fileURLToPath(import.meta.url)), '../docs-gate.sh');

/** One commit with `message` that changes app source and `doc`; run the gate on it. */
function runGate(doc, message = 'feat: x') {
  const dir = mkdtempSync(join(tmpdir(), 'docs-gate-'));
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
  const write = (file, text) => {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), text);
  };
  try {
    git('init', '-q');
    git('config', 'user.email', 't@example.com');
    git('config', 'user.name', 't');
    write('app/src/a.ts', 'export const a = 1;\n');
    git('add', '-A');
    git('commit', '-qm', 'chore: seed');
    const base = git('rev-parse', 'HEAD');
    write('app/src/a.ts', 'export const a = 2;\n');
    write(doc, 'words\n');
    git('add', '-A');
    git('commit', '-qm', message);
    const env = { ...process.env, PR_TITLE: '', PR_BODY: '' };
    const run = spawnSync('sh', [gate, base, 'HEAD'], { cwd: dir, encoding: 'utf8', env });
    return { code: run.status, out: run.stdout + run.stderr };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('[A77] a spec or an agent playbook does not count as documentation', () => {
  for (const doc of ['docs/superpowers/specs/2026-12-18-x-design.md', 'agents/project/domain-context.md']) {
    const { code, out } = runGate(doc);
    assert.equal(code, 1, `${doc}: ${out}`);
    assert.match(out, /Docs did not move/);
  }
});

test('[A77] a Docs: line still excuses a range that changes only a spec', () => {
  const { code, out } = runGate('docs/superpowers/specs/x.md', 'feat: x\n\nDocs: none, internal refactor');
  assert.equal(code, 0, out);
});

test('a user or developer guide change counts as documentation', () => {
  for (const doc of ['docs/user-guide/x.rst', 'docs/developer-guide/x.rst', 'docs/building/x.rst']) {
    const { code, out } = runGate(doc);
    assert.equal(code, 0, `${doc}: ${out}`);
  }
});
