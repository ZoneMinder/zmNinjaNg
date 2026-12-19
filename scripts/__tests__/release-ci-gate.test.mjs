/**
 * make_release.sh used to tag without looking at CI, and test.yml, which was
 * meant to test the released code, never ran: GitHub does not start a workflow
 * from a release published with the workflow token. A red main shipped
 * installers with no signal (refs #643, P9-3).
 *
 * The script now asks gh for the ci.yml run on the commit it starts from (the
 * commit before any version bump) and stops unless that run passed. These
 * cases run the real script with a fake gh on PATH and no terminal, so it can
 * never reach a prompt, a commit or a tag.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, chmodSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();

function runRelease(ghAnswer) {
  const bin = mkdtempSync(path.join(tmpdir(), 'release-ci-'));
  const log = path.join(bin, 'gh.log');
  writeFileSync(path.join(bin, 'gh'), `#!/bin/sh\necho "$*" >> "${log}"\nprintf '%s' "${ghAnswer}"\n`);
  // Stand-ins so a script without the gate stops early instead of calling
  // Claude: node prints nothing, and read hits end of input.
  writeFileSync(path.join(bin, 'node'), '#!/bin/sh\nexit 0\n');
  // CI runners have no bundler; the changelog-tool check runs before the CI one.
  writeFileSync(path.join(bin, 'bundle'), '#!/bin/sh\nexit 0\n');
  for (const f of ['gh', 'node', 'bundle']) chmodSync(path.join(bin, f), 0o755);
  const res = spawnSync('bash', ['scripts/make_release.sh', '--skip-e2e'], {
    cwd: root,
    encoding: 'utf8',
    input: '',
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}` },
    timeout: 60_000,
  });
  return { ...res, ghCalls: existsSync(log) ? readFileSync(log, 'utf8') : '' };
}

test('[A62] refuses to release when ci.yml failed on the starting commit', () => {
  const res = runRelease('7 completed failure');
  assert.equal(res.status, 1);
  assert.match(res.stdout, /ci\.yml has not passed on/);
  assert.match(res.ghCalls, new RegExp(`run list --workflow ci\\.yml --commit ${head}`));
  // With two remotes and no gh default repo, gh refuses to guess (2026-12-19).
  assert.match(res.ghCalls, /run list .*--repo [\w.-]+\/[\w.-]+/);
  assert.doesNotMatch(res.stdout, /How should this release be versioned/);
});

test('[A62] refuses when ci.yml has no finished run on the starting commit', () => {
  for (const answer of ['', '7 in_progress ']) {
    const res = runRelease(answer);
    assert.equal(res.status, 1, `gh answered "${answer}"`);
    assert.match(res.stdout, /ci\.yml has not passed on/);
  }
});
