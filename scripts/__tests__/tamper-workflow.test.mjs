/**
 * The tamper job judges a PR's edits to the gates, so it must not run the
 * copy of the gate the PR brings. Under `pull_request`, GitHub reads the
 * workflow and the checkout from the PR's merge commit: a PR could replace
 * tamper-gate.sh with `exit 0`, or drop the step, and pass (refs #643, P9-1).
 *
 * Under `pull_request_target` the workflow comes from the base branch. That
 * trigger is only safe while no file from the PR head runs, so this checks
 * the text: the head is fetched as data, never checked out, and the one
 * script that runs is the base copy of the gate.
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
const workflows = readdirSync(workflowDir)
  .filter((f) => /\.ya?ml$/.test(f))
  .map((f) => [f, readFileSync(path.join(workflowDir, f), 'utf8')]);

test('[A69] the tamper job runs from the base branch and never runs a file from the PR head', () => {
  const owners = workflows.filter(([, text]) => /^  tamper:\s*$/m.test(text));
  assert.deepEqual(
    owners.map(([f]) => f),
    ['tamper.yml'],
    'exactly one workflow, tamper.yml, defines the tamper job',
  );
  const text = owners[0][1];

  // The trigger GitHub reads from the base branch, and no other trigger.
  assert.match(text, /^on:\s*\n\s+pull_request_target:/m);
  assert.doesNotMatch(text, /^\s+pull_request:/m);

  // The approval step stays: a code owner's label is the only way past it.
  assert.match(text, /gate-change-approved/);
  assert.match(text, /GT_GATE_CHANGE_APPROVED: \$\{\{ steps\.approval\.outputs\.approved \}\}/);

  // Every checkout takes the default ref, which is the base branch.
  for (const step of text.split(/\n\s+- /).filter((s) => s.includes('actions/checkout'))) {
    assert.doesNotMatch(step, /\bref:/, `a checkout names a ref: ${step}`);
  }
  // Nothing swaps the head into the working tree.
  assert.doesNotMatch(text, /git\s+(checkout|switch|worktree|restore|reset|read-tree|merge|rebase|cherry-pick|apply|am|archive|stash)\b/);
  // The head is fetched as data, and its sha only reaches the gate as an argument.
  assert.match(text, /git fetch [^\n]*refs\/pull\/\$PR\/head/);
  for (const line of text.split('\n').filter((l) => l.includes('pull_request.head'))) {
    assert.match(line.trim(), /^HEAD: \$\{\{ github\.event\.pull_request\.head\.sha \}\}$/, line);
  }
  // The only script that runs is the gate, from the base checkout.
  const scripts = [...text.matchAll(/(?:^|[\s;|&(])((?:sh|bash|source|node|npx|npm|python3?)\s+\S+|\.\.?\/\S+)/g)]
    .map((m) => m[1]);
  assert.deepEqual([...new Set(scripts)], ['sh scripts/tamper-gate.sh']);
});
