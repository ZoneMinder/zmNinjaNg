/**
 * ci.yml runs `npm ci`, with every dependency's install scripts, on each push
 * and same-repo PR, and build-all.yml builds with the same tree. The repo's
 * default token can write, and actions/checkout leaves it in the git config,
 * so both workflows drop it to read at the top (refs #643, P9-5).
 *
 * The release jobs run third-party actions with write access. A tag can be
 * moved by its owner, so those actions are pinned to a commit.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const workflowDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../.github/workflows',
);
const read = (f) => readFileSync(path.join(workflowDir, f), 'utf8');

test('[A75] ci.yml and build-all.yml read the repository and nothing more', () => {
  for (const file of ['ci.yml', 'build-all.yml']) {
    // A top-level block, so a new job inherits it.
    const block = /^permissions:\n((?:[ \t]+.*\n)+)/m.exec(read(file));
    assert.ok(block, `${file} has no top-level permissions block`);
    assert.deepEqual(block[1].trim().split('\n').map((l) => l.trim()), ['contents: read'], file);
  }
});

test('[A75] release actions from outside GitHub are pinned to a commit', () => {
  const uses = readdirSync(workflowDir)
    .filter((f) => /\.ya?ml$/.test(f))
    .flatMap((f) => read(f).split('\n').map((line) => [f, line.trim()]))
    .filter(([, line]) => /uses:\s*(softprops\/action-gh-release|ruby\/setup-ruby)@/.test(line));
  assert.ok(uses.length >= 6, `found ${uses.length} uses of the two actions`);
  for (const [file, line] of uses) {
    assert.match(line, /@[0-9a-f]{40} # v\d/, `${file}: ${line}`);
  }
});
