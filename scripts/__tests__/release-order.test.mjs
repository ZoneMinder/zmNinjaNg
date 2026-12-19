/**
 * make_release.sh used to commit and push the version bump, then run the
 * browser e2e suite. When e2e failed, the bump was already on main, and the
 * fix had to land on top of it and wait for another ci.yml run. Now every
 * check runs, and the final "Proceed?" is answered, before anything is
 * committed or pushed. An unfinished ci.yml run is waited on instead of
 * ending the script.
 *
 * Each case runs the working-tree script in a throwaway clone whose origin is
 * a throwaway bare repo, so a push the script makes lands there and nowhere
 * else. gh, node and npm are fakes on PATH.
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, copyFileSync, chmodSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
const dirs = [];
after(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));

// before: what `gh run list` answers until `gh run watch` runs; after: what it
// answers once it has. watchExit is the exit code of `gh run watch`. bundle is
// the fake changelog tool; existingTag is pushed to origin before the run.
function runRelease({ args = [], input = '', before, after = before, watchExit = 0, bundle = 'exit 0', existingTag }) {
  const dir = mkdtempSync(path.join(tmpdir(), 'release-order-'));
  dirs.push(dir);
  const origin = path.join(dir, 'origin.git');
  const work = path.join(dir, 'work');
  const bin = path.join(dir, 'bin');
  execFileSync('git', ['clone', '-q', '--bare', root, origin]);
  execFileSync('git', ['clone', '-q', origin, work]);
  git(work, 'config', 'user.name', 'test');
  git(work, 'config', 'user.email', 'test@example.invalid');
  // CI checks the PR out detached, and so is a clone of it. Give the clone a
  // branch with an upstream, as a real release has.
  git(work, 'checkout', '-q', '-B', 'release-test');
  git(work, 'push', '-q', '-u', 'origin', 'release-test');
  copyFileSync(path.join(root, 'scripts/make_release.sh'), path.join(work, 'scripts/make_release.sh'));
  if (git(work, 'status', '--porcelain')) {
    git(work, 'commit', '-qam', 'test: working-tree make_release.sh');
    git(work, 'push', '-q');
  }
  if (existingTag) {
    git(work, 'tag', existingTag);
    git(work, 'push', '-q', 'origin', existingTag);
  }
  writeFileSync(path.join(work, 'app/.env'), 'ZM_HOST_1=http://example.invalid\n');

  execFileSync('mkdir', [bin]);
  const log = path.join(bin, 'gh.log');
  writeFileSync(
    path.join(bin, 'gh'),
    `#!/bin/sh
echo "$*" >> "${log}"
case "$1 $2" in
  "run list") if [ -f "${bin}/watched" ]; then printf '%s' "${after}"; else printf '%s' "${before}"; fi ;;
  "run watch") touch "${bin}/watched"; exit ${watchExit} ;;
esac
`,
  );
  writeFileSync(path.join(bin, 'node'), '#!/bin/sh\nexit 0\n');
  writeFileSync(path.join(bin, 'npm'), '#!/bin/sh\nexit 1\n');
  writeFileSync(path.join(bin, 'bundle'), `#!/bin/sh\n${bundle}\n`);
  for (const f of ['gh', 'node', 'npm', 'bundle']) chmodSync(path.join(bin, f), 0o755);

  const originRefs = () => git(origin, 'for-each-ref', '--format=%(refname) %(objectname)');
  const refsBefore = originRefs();
  const res = spawnSync('bash', ['scripts/make_release.sh', ...args], {
    cwd: work,
    encoding: 'utf8',
    input,
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}` },
    timeout: 60_000,
  });
  return {
    ...res,
    ghCalls: existsSync(log) ? readFileSync(log, 'utf8') : '',
    originMoved: originRefs() !== refsBefore,
    originTags: git(origin, 'tag'),
    dirty: git(work, 'status', '--porcelain'),
    version: JSON.parse(readFileSync(path.join(work, 'app/package.json'), 'utf8')).version,
    startVersion: JSON.parse(readFileSync(path.join(root, 'app/package.json'), 'utf8')).version,
  };
}

const GREEN = '7 completed success';
const [maj, min, pat] = JSON.parse(readFileSync(path.join(root, 'app/package.json'), 'utf8')).version.split('.');
const PATCH_TAG = `zmNinjaNg-${maj}.${min}.${Number(pat) + 1}`;

test('[A1] a failed e2e run stops the release before the version menu and pushes nothing', () => {
  const tagsBefore = git(root, 'tag');
  const res = runRelease({ before: GREEN });
  assert.equal(res.status, 1);
  assert.match(res.stdout, /Browser e2e failed/);
  assert.doesNotMatch(res.stdout, /How should this release be versioned/);
  assert.equal(res.originMoved, false);
  assert.equal(res.originTags, tagsBefore);
});

test('[A2] answering n at Proceed leaves the version, the commits and origin untouched', () => {
  const tagsBefore = git(root, 'tag');
  const res = runRelease({ args: ['--skip-e2e'], input: '2\nn\n', before: GREEN });
  assert.equal(res.status, 0, res.stdout + res.stderr);
  assert.match(res.stdout, /Aborted/);
  assert.equal(res.version, res.startVersion);
  assert.equal(res.originMoved, false);
  assert.equal(res.originTags, tagsBefore);
});

test('[A5] a chosen version whose tag already exists is refused before Proceed', () => {
  const res = runRelease({ args: ['--skip-e2e'], input: '2\ny\n', before: GREEN, existingTag: PATCH_TAG });
  assert.equal(res.status, 1);
  assert.match(res.stdout, new RegExp(`Tag '${PATCH_TAG}' already exists`));
  assert.doesNotMatch(res.stdout, /Proceed\?/);
  assert.equal(res.version, res.startVersion);
  assert.equal(res.originMoved, false);
});

test('[A6] a changelog failure after Proceed commits nothing and puts CHANGELOG.md back', () => {
  const res = runRelease({
    args: ['--skip-e2e'],
    input: '2\ny\n',
    before: GREEN,
    bundle: 'echo half-written >> CHANGELOG.md; exit 1',
  });
  assert.equal(res.status, 1);
  assert.match(res.stdout, /Changelog generation failed/);
  assert.equal(res.version, res.startVersion);
  assert.equal(res.originMoved, false);
  assert.equal(res.dirty, '');
});

test('[A3] an unfinished ci.yml run is watched, and the release goes on when it ends green', () => {
  const res = runRelease({ args: ['--skip-e2e'], before: '7 in_progress ', after: GREEN });
  assert.match(res.ghCalls, /run watch 7/);
  assert.match(res.stdout, /ci\.yml passed on/);
  assert.match(res.stdout, /How should this release be versioned/);
});

test('[A4] a watched ci.yml run that ends red stops the release', () => {
  const res = runRelease({
    args: ['--skip-e2e'],
    before: '7 in_progress ',
    after: '7 completed failure',
    watchExit: 1,
  });
  assert.equal(res.status, 1);
  assert.match(res.ghCalls, /run watch 7/);
  assert.match(res.stdout, /ci\.yml has not passed on/);
  assert.doesNotMatch(res.stdout, /How should this release be versioned/);
});
