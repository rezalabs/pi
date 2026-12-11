# Contributing to @rezalabs/pi

This repository is a maintained fork of [earendil-works/pi](https://github.com/earendil-works/pi), based on upstream `v1.7.0`. It exists to keep a stable, lightweight coding-agent harness: genuine bug fixes are selectively backported from upstream, and upstream features are not adopted by default. Read the fork scope and principles in [README.md](README.md#about-this-fork) and the full project rules in [AGENTS.md](AGENTS.md) before changing code; AGENTS.md is the authoritative guide for both humans and coding agents.

## The one rule

Understand your change end to end: what it does, why it is needed, what it interacts with, and how it was verified. If you cannot explain that, do not submit it. Using an agent to write code is fine; submitting output you have not reviewed is not. Run agents from the repository root so they pick up `AGENTS.md`.

## Scope and acceptance criteria

A change belongs here when it meets at least one of these bars:

- It fixes a confirmed bug that affects this fork's code, with a reproduction or code-level evidence.
- It improves reliability, safety, or maintainability without changing intended behavior.
- It is a selective backport of an upstream fix that passes the procedure in [AGENTS.md](AGENTS.md#upstream-tracking-and-backports).

Changes are likely to be declined when they:

- Add a new feature, provider surface, or configuration option without a concrete need in this fork.
- Change intended upstream behavior, prompts, or UX beyond what a proven fix requires.
- Add a dependency (see the dependency rules in AGENTS.md) or a new architectural layer without demonstrating that existing code cannot do the job.
- Promote external services, brands, or upstream programs inside the product.

When in doubt, open an issue first: describe the problem, evidence, and the smallest complete fix you propose. Short, concrete, reproducible reports get reviewed; speculation gets questions.

## Setup

```bash
npm install --ignore-scripts   # never run lifecycle scripts on install
npm run build                  # offline build from committed model data
npm run check                  # lint, format, typecheck, and repo invariants
./test.sh                      # package test suites (skips LLM-dependent tests without keys)
```

Requires Node.js 22.19 or newer. Source-only checks must be reproducible offline: model data is committed in `packages/ai/src/providers/data/` and builds never fetch a catalog (see [Model catalog](AGENTS.md#model-catalog) in AGENTS.md).

Before running `p2` (under `apps/`, outside the fork's published scope), build the env daemon as documented in AGENTS.md; most contributors only need `packages/*`.

## Working conventions

The binding rules live in [AGENTS.md](AGENTS.md) (code quality, commands, git discipline, changelog format). The essentials:

- Run `npm run check` after code changes (not docs-only changes) and fix every finding.
- Run the targeted tests for what you touched; run `./test.sh` for broad changes. Never weaken a passing test to make a change pass; update a test only when its expected behavior intentionally changed.
- Never run `npm test` at the root or the full vitest suite directly; use `./test.sh` or package-scoped runs (AGENTS.md lists the exact commands).
- Add or update tests for new behavior and for every bug fix (a regression test that fails without the fix).
- Update the affected package's `CHANGELOG.md` under `## [Unreleased]` for any user-visible change. Released sections are immutable.
- Keep changes surgical and separate from refactors. Do not rename unrelated code, reformat untouched files, or bundle unrelated fixes into one change.
- Stage and commit only your own files with explicit paths; never `git add -A`. Multiple agents may share this checkout.

## Model catalog changes

Provider/model data is generated into `packages/ai/src/providers/data/` and the typed wrappers in `packages/ai/src/providers/*.models.ts`. Never edit generated files by hand. Regenerate with `npm run generate:models` (or `npm run hydrate:model-data` for data only), review the diff, and commit the result together with the catalog definition change in `packages/ai/catalog/`. Details: [AGENTS.md](AGENTS.md#model-catalog).

## Upstream backports

Upstream fixes do not land here by merging upstream. Each candidate is verified against this fork's code first, backported surgically, and validated with tests. The full inventory, exclusion list, and procedure are in [AGENTS.md](AGENTS.md#upstream-tracking-and-backports). If your change is a backport, say which upstream issue/commit it corresponds to and what you verified.

## Releases

Versioning is lockstep across all published packages, driven by `scripts/release.mjs` and the `publish.yml` workflow on tags. Maintainers follow the release section in [AGENTS.md](AGENTS.md#releasing); contributors do not cut releases.

## Security

Report vulnerabilities privately per [SECURITY.md](SECURITY.md). Do not open public issues for security-sensitive reports.
