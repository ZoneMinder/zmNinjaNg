import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { classify, classifyFailures, judge, readFileResults, skipReason, proveRed, titleOf } from '../proven-red.mjs';

test('classify separates unit tests, test support, source, and non-code', () => {
  const split = classify([
    'app/src/lib/foo.ts',
    'app/src/lib/__tests__/foo.test.ts',
    'app/electron/__tests__/main.test.ts',
    'app/src/tests/setup.ts',
    'app/tests/steps/settings.steps.ts',
    'app/tests/features/settings.feature',
    'docs/user-guide/settings.md',
    'app/src/locales/en/translation.json',
  ]);
  assert.deepEqual(split.unitTests, ['app/src/lib/__tests__/foo.test.ts', 'app/electron/__tests__/main.test.ts']);
  assert.deepEqual(split.e2eTests, ['app/tests/steps/settings.steps.ts']);
  assert.deepEqual(split.testSupport, ['app/src/tests/setup.ts']);
  assert.deepEqual(split.source, ['app/src/lib/foo.ts']);
});

const split = (over = {}) => ({ unitTests: [], e2eTests: [], testSupport: [], source: ['app/src/a.ts'], ...over });

test('skipReason honors no-behavior commit types and source-less ranges', () => {
  for (const title of ['docs: tidy', 'refactor(zones): split file', 'revert(montage): drop viewport gating']) {
    const skip = skipReason(title, split());
    assert.match(skip.reason, new RegExp(`title type "${title.match(/^[a-z]+/)[0]}"`));
    // Nothing verified the title, so the skip is announced as a bypass.
    assert.equal(skip.warn, true);
  }
  assert.equal(skipReason('fix(zones): scale coords', split()), null);
  assert.equal(skipReason('feat!: breaking', split()), null);
  assert.deepEqual(skipReason('fix: x', split({ source: [] })), { reason: 'no source file changed', warn: false });
  assert.match(skipReason('fix: x', split({ e2eTests: ['app/tests/steps/a.steps.ts'] })).reason, /end-to-end/);
});

test('a test-support file does not excuse a source change with no test', () => {
  assert.equal(skipReason('feat: x', split({ testSupport: ['app/src/tests/profile-fixture.ts'] })), null);
});

/** A runTests stand-in: every file it is given gets this status, messages and tests. */
const result = (status, messages = [], tests = []) => (_appDir, files) => ({
  code: status === 'failed' ? 1 : 0,
  fileResults: files.map((file) => ({ file, status, messages, tests })),
});
const red = result('failed', ['AssertionError: expected 1 to be 2']);
const green = result('passed');

function repo() {
  const dir = mkdtempSync(join(tmpdir(), 'proven-red-repo-'));
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
  git('init', '-q');
  git('config', 'user.email', 't@example.com');
  git('config', 'user.name', 't');
  mkdirSync(join(dir, 'app/src/lib/__tests__'), { recursive: true });
  writeFileSync(join(dir, 'app/src/lib/sum.ts'), 'export const sum = (a, b) => a - b;\n');
  git('add', '.');
  git('commit', '-qm', 'chore: seed');
  const base = git('rev-parse', 'HEAD');
  writeFileSync(join(dir, 'app/src/lib/sum.ts'), 'export const sum = (a, b) => a + b;\n');
  writeFileSync(join(dir, 'app/src/lib/__tests__/sum.test.ts'), 'expect(sum(1, 2)).toBe(3)\n');
  git('add', '.');
  git('commit', '-qm', 'fix(sum): add, not subtract');
  const head = git('rev-parse', 'HEAD');
  return { dir, base, head, git };
}

test('proveRed fails when the changed test passes on the base code, and passes when it fails there', () => {
  const { dir, base, head } = repo();
  const seen = [];
  const runTests = (appDir, files) => {
    seen.push(files);
    // The worktree must hold the BASE source and the HEAD test.
    assert.equal(readFileSync(join(appDir, 'src/lib/sum.ts'), 'utf8'), 'export const sum = (a, b) => a - b;\n');
    assert.equal(readFileSync(join(appDir, 'src/lib/__tests__/sum.test.ts'), 'utf8'), 'expect(sum(1, 2)).toBe(3)\n');
    return red(appDir, files); // vitest went red on the old code
  };
  try {
    const log = () => {};
    assert.equal(proveRed({ base, head, repo: dir, title: 'fix(sum): add', runTests, log }), 0);
    assert.deepEqual(seen, [['src/lib/__tests__/sum.test.ts']]);
    assert.equal(proveRed({ base, head, repo: dir, title: 'fix(sum): add', runTests: green, log }), 1);
    // A skip-type title no longer excuses a changed test from the proof.
    assert.equal(proveRed({ base, head, repo: dir, title: 'docs: x', runTests: green, log }), 1);
    assert.equal(proveRed({ base, head, repo: dir, title: 'docs: x', runTests: red, log }), 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('proveRed measures from the fork point, not the base branch tip', () => {
  const { dir, base, head, git } = repo();

  // The base branch moves on after this branch was cut, which is what CI's
  // github.event.pull_request.base.sha points at by the time the PR runs.
  git('checkout', '-q', base);
  mkdirSync(join(dir, 'app/src/lib/__tests__'), { recursive: true });
  writeFileSync(join(dir, 'app/src/lib/other.ts'), 'export const other = () => 1;\n');
  writeFileSync(join(dir, 'app/src/lib/__tests__/other.test.ts'), 'expect(other()).toBe(1)\n');
  git('add', '.');
  git('commit', '-qm', 'feat(other): land on the base branch');
  const movedTip = git('rev-parse', 'HEAD');

  const seen = [];
  const runTests = (appDir, files) => {
    seen.push(files);
    return red(appDir, files);
  };
  const code = proveRed({
    base: movedTip,
    head,
    repo: dir,
    title: 'fix(sum): add, not subtract',
    runTests,
    log: () => {},
  });

  // Only this branch's own test is proved. Diffing straight from the moved
  // tip would drag in other.test.ts, which passes on the fork point and would
  // fail the gate for a branch that changed nothing about it.
  assert.equal(code, 0);
  assert.deepEqual(seen, [['src/lib/__tests__/sum.test.ts']]);
});

test('proveRed fails a behavior change that brings no unit test', () => {
  const { dir, base, git } = repo();
  try {
    writeFileSync(join(dir, 'app/src/lib/sum.ts'), 'export const sum = (a, b) => a + b + 0;\n');
    git('commit', '-qam', 'fix(sum): again');
    const head = git('rev-parse', 'HEAD');
    // base..head now spans two commits; the test file was added in the first, so use the second only.
    assert.equal(proveRed({ base: `${head}^`, head, repo: dir, title: 'fix(sum): again', runTests: red, log: () => {} }), 1);
    assert.equal(proveRed({ base, head, repo: dir, title: 'fix(sum): again', runTests: red, log: () => {} }), 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('[A76] a skip-type title does not excuse a feat commit that changes source with no test', () => {
  const { dir, git } = repo();
  try {
    writeFileSync(join(dir, 'app/src/lib/sum.ts'), 'export const sum = (a, b) => a + b + 1;\n');
    git('commit', '-qam', 'feat: y');
    const head = git('rev-parse', 'HEAD');
    const run = (title) => proveRed({ base: `${head}^`, head, repo: dir, title, runTests: red, log: () => {} });
    assert.equal(run('chore: y'), 1);
    assert.equal(run('feat: y'), 1);
    // A commit that is itself a skip type is still excused by the title.
    writeFileSync(join(dir, 'app/src/lib/sum.ts'), 'export const sum = (a, b) => b + a + 1;\n');
    git('commit', '-qam', 'refactor: swap');
    const refactor = git('rev-parse', 'HEAD');
    assert.equal(proveRed({ base: `${refactor}^`, head: refactor, repo: dir, title: 'chore: y', runTests: red, log: () => {} }), 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a ratchet baseline is bookkeeping, not source', () => {
  const split = classify(['app/.quality-baseline.json', 'app/.lint-baseline.json', 'app/src/hooks/__tests__/x.test.ts']);
  assert.deepEqual(split.source, []);
  assert.equal(skipReason('test: migrate', split).reason, 'no source file changed');
});

test('the static portal page under site/ is not app source', () => {
  const split = classify(['site/index.html']);
  assert.deepEqual(split.source, []);
  assert.equal(skipReason('feat(site): add a button', split).reason, 'no source file changed');
});

test('a repo-hygiene gate under app/src/tests is gate work, not a unit test to prove', () => {
  const split = classify(['app/src/tests/quality-ratchet.test.ts', 'scripts/proven-red.mjs']);
  assert.deepEqual(split.unitTests, []);
  assert.deepEqual(split.testSupport, ['app/src/tests/quality-ratchet.test.ts']);
  assert.match(skipReason('fix: x', split).reason, /only gate files changed/);
});

const A = 'src/a.test.ts';
const B = 'src/b.test.ts';
const failed = (file, message, tests = {}) => ({
  file,
  status: 'failed',
  messages: [message],
  tests: Object.entries(tests).map(([name, status]) => ({ name, status })),
});

test('a red made only of missing references is reported as such, and still passes', () => {
  const missing = failed(A, 'TypeError: (0 , resolveStartRoute) is not a function\n    at x.test.ts:3');
  const verdict = judge([A], { code: 1, fileResults: [missing] });
  assert.equal(verdict.code, 0);
  assert.match(verdict.warnings[0], /only because they reference code it does not have/);
  assert.match(verdict.warnings[0], /resolveStartRoute/);

  // A sibling file's assertion failure does not vouch for it.
  const both = judge([B, A], { code: 1, fileResults: [failed(B, 'expected 1 to be 2'), missing] });
  assert.equal(both.code, 0);
  assert.match(both.warnings[0], /src\/a\.test\.ts/);
  assert.doesNotMatch(both.warnings[0], /src\/b\.test\.ts/);
  assert.match(both.lines[0], /as they should \(1 assertion failure\(s\), 1 missing reference\(s\) across 2 file\(s\)\)/);
});

test('the gate fails when no changed test file went red', () => {
  const passed = (file) => ({ file, status: 'passed', messages: [], tests: [] });
  const verdict = judge([A, B], { code: 0, fileResults: [passed(A), passed(B)] });
  assert.equal(verdict.code, 1);
  assert.match(verdict.lines[0], /2 changed test file\(s\) pass on the pre-change code.*src\/a\.test\.ts, src\/b\.test\.ts/);

  // One red file proves the range, and the file that stayed green is named.
  const mixed = judge([A, B], { code: 1, fileResults: [passed(A), failed(B, 'expected 1 to be 2')] });
  assert.equal(mixed.code, 0);
  assert.match(mixed.warnings[0], /do not catch this change: src\/a\.test\.ts\./);
});

test('[A2] a new test that passes on the old code is named, and an old one is not', () => {
  const result = failed(A, 'expected 1 to be 2', { labels: 'failed', clamps: 'passed', swapped: 'passed' });
  const old = new Map([[A, new Set(['labels', 'clamps'])]]);
  const verdict = judge([A], { code: 1, fileResults: [result] }, old);
  assert.equal(verdict.code, 0);
  assert.equal(verdict.warnings.length, 1);
  assert.match(verdict.warnings[0], /do not catch this change: src\/a\.test\.ts > swapped\./);
});

test('a run with no report, or that never opened a changed file, is a gate that could not run', () => {
  assert.equal(judge([A], { code: 1, fileResults: [] }).code, 2);
  assert.equal(judge([A, B], { code: 1, fileResults: [failed(B, 'expected 1 to be 2')] }).code, 2);
});

// A push has no PR title. Reading only the last subject let a later docs:
// commit excuse an untested feat: before it.
test('[A1] on a push, every commit that touches source answers for itself', () => {
  const { dir, head, git } = repo();
  const change = (file, text, subject) => {
    writeFileSync(join(dir, file), text);
    git('add', '.');
    git('commit', '-qm', subject);
  };
  const push = (commits) => {
    git('checkout', '-q', '--detach', head);
    for (const [file, text, subject] of commits) change(file, text, subject);
    const lines = [];
    const runTests = () => assert.fail('there is no test to run');
    return { code: proveRed({ base: head, head: 'HEAD', repo: dir, title: '', runTests, log: (l) => lines.push(l) }), out: lines.join('\n') };
  };
  try {
    const untested = push([['app/src/lib/sum.ts', '1\n', 'feat(sum): change'], ['README.md', 'x\n', 'docs: note']]);
    assert.equal(untested.code, 1);
    assert.match(untested.out, /feat\(sum\): change/);
    assert.doesNotMatch(untested.out, /docs: note/);
    const tidy = push([['app/src/lib/sum.ts', '2\n', 'refactor(sum): tidy'], ['README.md', 'y\n', 'feat: guide']]);
    assert.equal(tidy.code, 0);
    assert.match(tidy.out, /every commit that touches source/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('classifyFailures counts assertion failures and missing references apart', () => {
  const kinds = classifyFailures([
    'AssertionError: expected 3 to be 4',
    "Error: expect(element).toHaveTextContent()",
    "Error: Cannot find module './new-thing'",
    'ReferenceError: newHook is not defined',
  ]);
  assert.deepEqual({ assertion: kinds.assertion, missing: kinds.missing }, { assertion: 2, missing: 2 });
  assert.match(kinds.sample, /Cannot find module/);
});

test('readFileResults keeps each file apart, and takes the file-level message when a file could not load', () => {
  const dir = mkdtempSync(join(tmpdir(), 'proven-red-report-'));
  const report = join(dir, 'vitest.json');
  try {
    writeFileSync(
      report,
      JSON.stringify({
        testResults: [
          {
            name: '/r/src/a.test.ts',
            status: 'failed',
            message: '',
            assertionResults: [
              { fullName: 'sum adds', status: 'failed', failureMessages: ['AssertionError: expected 1 to be 2'] },
              { fullName: 'sum is pure', status: 'passed', failureMessages: [] },
            ],
          },
          { name: '/r/src/b.test.ts', status: 'failed', message: "Error: Failed to resolve import './gone'", assertionResults: [] },
        ],
      }),
    );
    assert.deepEqual(readFileResults(report), [
      {
        file: '/r/src/a.test.ts',
        status: 'failed',
        messages: ['AssertionError: expected 1 to be 2'],
        tests: [{ name: 'sum adds', status: 'failed' }, { name: 'sum is pure', status: 'passed' }],
      },
      { file: '/r/src/b.test.ts', status: 'failed', messages: ["Error: Failed to resolve import './gone'"], tests: [] },
    ]);
    assert.deepEqual(readFileResults(join(dir, 'missing.json')), []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('proveRed reads the changed tests from the head commit, not the working tree', () => {
  const { dir, base, head, git } = repo();
  try {
    // Locally the checkout is often on another branch than the range being proved.
    git('checkout', '-q', base);
    const runTests = (appDir, files) => {
      const copied = join(appDir, 'src/lib/__tests__/sum.test.ts');
      assert.ok(existsSync(copied), 'head test file missing from the worktree');
      assert.equal(readFileSync(copied, 'utf8'), 'expect(sum(1, 2)).toBe(3)\n');
      return red(appDir, files);
    };
    assert.equal(proveRed({ base, head, repo: dir, title: 'fix(sum): add', runTests, log: () => {} }), 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('titleOf reads the PR title only when the push is that one merge commit', () => {
  const { dir, base, head, git } = repo();
  try {
    assert.equal(titleOf(base, head, dir), '');
    git('checkout', '-q', base);
    git('merge', '-q', '--no-ff', head, '-m', 'Merge pull request #1 from org/branch', '-m', 'build(deps): bump x');
    assert.equal(titleOf(base, 'HEAD', dir), 'build(deps): bump x');
    // A commit pushed along with the merge is not covered by the PR's title.
    const seed = git('commit-tree', `${base}^{tree}`, '-m', 'chore: before');
    assert.equal(titleOf(seed, 'HEAD', dir), '');
    git('commit', '-q', '--amend', '-m', 'Merge pull request #1 from org/branch');
    assert.equal(titleOf(base, 'HEAD', dir), '');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
