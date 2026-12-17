# Contributing to zmNinjaNg

PRs are welcome, including ones an agent wrote. The rules are the same either way.

## If you use a coding agent

Point it at [AGENTS.md](AGENTS.md) first, then [AGENTS.project.md](AGENTS.project.md) and the playbook that file lists for your area. Claude Code, Codex, Cursor, Copilot and Gemini pick these up on their own through `CLAUDE.md`, `AGENTS.md` and `.gemini/GEMINI.md`, but check that yours did. The contracts in `AGENTS.project.md` name the one approved way to do things like HTTP requests, logging and settings, and CI fails a PR that goes around several of them.

Install [slop-mop](https://github.com/pliablepixels/slop-mop) too. The rules ask agents to write commit messages, PR bodies and docs with it.

## Setup

```bash
git clone https://github.com/ZoneMinder/zmNinjaNg.git
cd zmNinjaNg
npm install          # repo root, once: installs the git hooks
cd app
npm install
```

Skip the root `npm install` and the pre-commit hook never runs. It blocks a commit that breaks accessibility lint, the React correctness lint or `tsc`, so without it you only find out from CI.

## Before you open a PR

1. Open or find an issue, and agree on the approach there for anything bigger than a bug fix (P1, P7 in `AGENTS.md`). A change that `scripts/scope.sh` calls `small` or `docs` needs no issue.
2. Write the failing test first (P2). UI behavior changes also need an e2e scenario.
3. Keep the PR to one change (P5). Fixes you ran into along the way go in their own PR.
4. Run `npm run gates` from `app/` and get it green. If a test fails on a clean checkout of `main`, say so in the PR. Don't edit the test to match your machine.
5. Fill in the PR template: `Refs #<issue>`, the issue's acceptance lines, the spec for a `feat`, and the checks you ran. Give each acceptance line an ID such as `[A1]` and use it in the name of the test that checks the line.

If a rule looks wrong, propose a change to it in the PR instead of working around it.

## More detail

- [Contributing chapter](docs/developer-guide/09-contributing.rst): the full workflow, hooks and what reviewers check.
- [Agent development model](docs/developer-guide/14-agent-development-model.rst): how agents work in this repo.
