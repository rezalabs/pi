# Development Rules

## Conversational Style

- Keep answers short and concise
- No emojis in commits, issues, PR comments, or code
- No fluff or cheerful filler text (e.g., "Thanks @user" not "Thanks so much @user!")
- Technical prose only, be direct
- Use concise, clear, simple language. Define unavoidable jargon before using it.
- Explain non-trivial designs and problems as: problem, concrete example or short trace, then solution. State why the solution is necessary and distinguish it from optional complexity.
- Prefer concrete behavior and small illustrations over abstract summaries, dense terminology, or unexplained lists of changes.
- When the user asks a question, answer it first before making edits or running implementation commands.
- When responding to user feedback or an analysis, explicitly say whether you agree or disagree before saying what you changed.

## Code Quality

- Read files in full before wide-ranging changes, before editing files you have not fully inspected, and when asked to investigate or audit. Do not rely on search snippets for broad changes.
- Before recommending a fix design, check how sibling implementations (other adapters, providers, commands) handle the same concern, and follow that pattern. If you deviate, say why.
- No `any` unless absolutely necessary.
- Never tell the members of a typed union apart with `in` (`"report" in entry`): make it a tagged union (a `kind` field) and switch on the tag. `in` is only for values of unknown type at a trust boundary (wire input, files, Node errors), for feature detection, and for stored or frozen wire formats that a version bump would have to change (say so in a comment).
- No runtime checks of values whose types TypeScript already guarantees (no `typeof`/`instanceof`/`Array.isArray`/shape guards on typed parameters, typed callback results or typed declarations). Validate only at decided trust boundaries (wire input, schema-checked arguments and params).
- Never compare values by serializing them (`JSON.stringify`, canonical JSON, a joined text key): it allocates on every comparison, also when nothing changed. Compare by identity where the value is shared, else field by field (a set of names: same size and each name in the other). Where a text key is unavoidable (a `Map` key), build it once and keep it.
- Inline single-line helpers that have only one call site.
- Check node_modules for external API types; don't guess.
- **No inline imports** (`await import()`, `import("pkg").Type`, dynamic type imports). Top-level imports only.
- In `packages/coding-agent`, resolve package assets through helpers in `src/config.ts`. Do not use `__dirname` directly; the helpers account for source checkouts, npm installations, and standalone binaries.
- Never remove or downgrade code to fix type errors from outdated deps; upgrade the dep instead.
- Use only erasable TypeScript syntax (Node strip-only mode) in code checked by the root config (`packages/*/src`, `packages/*/test`, `packages/coding-agent/examples`): no parameter properties, `enum`, `namespace`/`module`, `import =`, `export =`, or other constructs needing JS emit. Use explicit fields with constructor assignments.
- Always ask before removing functionality or code that appears intentional.
- Do not preserve backward compatibility unless the user asks for it.
- Never hardcode key checks (e.g. `matchesKey(keyData, "ctrl+x")`). Add defaults to `TUI_KEYBINDINGS` (`packages/tui`) or `APP_KEYBINDINGS` (`packages/coding-agent`) so they stay configurable.
- Never modify `packages/ai/src/models.generated.ts` directly; update the catalog definitions in `packages/ai/catalog/` instead (see its README), then regenerate. Including the resulting `models.generated.ts` diff is always OK, even if regeneration includes unrelated upstream model metadata changes. The generated model data in `packages/ai/src/providers/data/` is committed: stage it together with the definition change that produced it (see [Model Catalog](#model-catalog)).

## This Fork

This repository is `@rezalabs/pi`, a maintained fork of [earendil-works/pi](https://github.com/earendil-works/pi) based on upstream `v1.7.0`. The `pi` command and the shared `~/.pi/agent` profile are unchanged, so it is a drop-in replacement for upstream 1.7.x workflows. The released packages are the scoped workspaces under `packages/` (`@rezalabs/pi`, `@rezalabs/pi-ai`, `@rezalabs/pi-agent-core`, `@rezalabs/pi-tui`, `@rezalabs/pi-mcp`, `@rezalabs/pi-codemode`, `@rezalabs/pi-schema`, `@rezalabs/pi-telemetry`); `@rezalabs/pi-evals` is private. None of them is published to npm: each GitHub release attaches one install tarball, which is `@rezalabs/pi` with the other packages bundled inside it (`scripts/github-release-tarball.mjs`), under two names: `rezalabs-pi.tgz` for the stable `releases/latest/download` URL and `rezalabs-pi-X.Y.Z.tgz` with the version in the name. The upstream `apps/` trees (p2, p2-mac, p3, and the others upstream carries) are not part of this fork and must not be reintroduced.

Priorities, in order: correctness and stability, then simplicity, compatibility with the upstream 1.7.x experience, and maintainability. New features are accepted only when the fork demonstrably needs them; upstream novelty is not a reason. Prefer deleting code and surgical fixes over new mechanisms, options, dependencies, or layers. Any behavior change needs a confirmed defect (reproduction or code-level proof), a regression test, and a changelog entry. Dependency additions follow [Dependency and Install Security](#dependency-and-install-security) and must justify why existing code cannot do the job.

Internal dependency direction (no cycles): leaf packages `pi-schema`, `pi-telemetry`, `pi-tui`, `pi-mcp`, and `pi-codemode` depend on no workspace package. `pi-ai` builds on schema/telemetry. `pi-agent-core` builds on pi-ai and schema. `@rezalabs/pi` (coding-agent) composes agent-core, pi-ai, codemode, pi-mcp, and pi-tui. New dependencies must respect this direction; a leaf package gaining a workspace dependency is an architectural change that needs explicit justification.

Removals register (intentionally absent; do not reintroduce without an explicit decision):

- pi.dev latest-version check, startup update banner, and self-update (`PI_SELF_UPDATE_COMMAND` and the `selfUpdateCommand` setting are gone). `pi update` for the `self` target prints the npm command that installs the latest GitHub release tarball (`RELEASE_TARBALL_URL` in `src/config.ts`); extension/package updates are unchanged.
- `/share` (Radius artifact and gist upload), `sessionShareDestination`, and `PI_SHARE_VIEWER_URL`. Local `/export` remains.
- `/bug` command, bug-report upload, and `PI_RADIUS_GATEWAY` in the coding agent. Crash and lost-terminal records are still kept locally and shown at the next start.
- Easter eggs: `/arminsayshi`, `/dementedelves`, and the header logo-click effect.
- Radius integrations beyond its model-provider role: no MCP server auto-configuration on sign-in, no `/login` promotion or intro copy, no brand shimmer, and no preferred-provider priority. Radius sign-in, its gateway catalog, and its models remain.
- pi.dev as a runtime dependency: no default remote model-catalog overlay (SDK callers may configure `catalogBaseUrl`), no hosted MCP Client ID Metadata Documents (dynamic registration only), and no pi.dev branding, installers, or schema suggestions in shipped docs.
- Upstream CI automation that served the upstream project only: contributor gates, AI issue analysis, preview-package publishing to `pkg.earendil.com`, and binary/R2 release publishing. This fork creates a GitHub release with the install tarball from the `publish.yml` workflow on tags.
- npm registry publishing: the `@rezalabs/*` packages were removed from npm, and npm's unpublish rules make a version permanent once another published package depends on it. Do not publish to npm again.
- The pi.dev catalog pinning machinery (pinned-revision hydration, pin updates, catalog publishing). Model data is committed in this repository instead (see [Model Catalog](#model-catalog)).
- Upstream's Chord, Pi Durable, and pi-env packages and their workflows: a separate framework that the `pi` command and extensions never load.

Exceptions that remain by necessity: the Radius gateway endpoint (`radius.pi.dev`) because the kept Radius provider talks to it; and schema `$id`s under `pi.dev/schemas` because editors resolve hosted schemas there.

Extension import names: extensions, including project `.pi/extensions`, import `@rezalabs/pi`, `@rezalabs/pi-ai`, `@rezalabs/pi-tui`, and `@rezalabs/pi-agent-core`. The loader aliases (`loader.ts`), the virtual modules (`virtual-modules.ts`), and the host-provided package list (`resource-loader.ts`) also map the upstream `@earendil-works/*` and legacy `@mariozechner/*` names to the same modules, so extensions built for upstream 1.7.x load unchanged. Keep all three scopes in sync in those three places.

## Reviews

- When reviewers (subagents or other sessions) report while others are still reviewing, do not summarize or relay their findings piecemeal. Wait until every report is in, then give one report that covers all of them.

## Commands

- After code changes (not docs): `npm run check` (full output, no tail). Fix all errors, warnings, and infos before committing. Does not run tests. It includes the changelog structure check (`check:changelogs`) and the line-ending check (`check:line-endings`).
- After changing a workflow, a shell script or a git hook: run `npm run check:workflows` (actionlint and zizmor), `npm run check:shell` (shellcheck), and `npm run check:secrets` (gitleaks over the commits since v1.7.0). They need those tools installed; CI runs the same commands with pinned versions in its `lint` job, together with `npm run check:commit-messages`. A missing tool fails the check instead of skipping it.
- Run `npm run build` whenever something needs built output (`dist/`): tests or benchmarks that import built packages. Never use it to type check or lint: that is `npm run check`, the preferred check.
- Model data is committed in `packages/ai/src/providers/data/`; regenerate it with `npm run hydrate:model-data` (live sources) and commit the result. Builds and checks never fetch a catalog at build time.
- Never run `npm test` unless requested by the user.
- Never run the full vitest suite directly: it includes e2e tests that activate when endpoint/auth env vars are present. For all non-e2e tests, run `./test.sh` from the repo root. It runs `packages/*` only. Otherwise run specific tests from the package root:
  - Vitest: `node "$(git rev-parse --show-toplevel)/node_modules/vitest/dist/cli.js" --run test/specific.test.ts`
  - `packages/tui` (`node:test`): `node --test test/specific.test.ts`
- If you create or modify a test file, run it and iterate on test or implementation until it passes.
- For `packages/coding-agent/test/suite/`, use `test/suite/harness.ts` + the faux provider. No real provider APIs, keys, or paid tokens.
- When regressions tests for fixing a github issue, add a comment with the github issue number next to the test.
- For ad-hoc scripts, `write` them to a temp file (e.g. `/tmp`), run, edit if needed, remove when done. Don't embed multi-line scripts in `bash` commands.
- Never commit unless the user asks.

## Dependency and Install Security

- Treat npm dep and lockfile changes as reviewed code. Direct registry deps, including internal workspace deps, stay pinned to exact versions.
- When updating `undici`, you MUST read its changelog/release notes for the target version and evaluate whether any changes may affect functionality before applying the update.
- Hydrate/update locally with `npm install --ignore-scripts`; clean/CI-style with `npm ci --ignore-scripts`. Don't run lifecycle scripts unless the user asks.
- If dep metadata changes, refresh `package-lock.json` with `npm install --package-lock-only --ignore-scripts`.
- If `packages/coding-agent/install-lock/` needs regen, run `node scripts/generate-coding-agent-install-lock.mjs` (verify with `--check` or `npm run check`). New deps with lifecycle scripts require review and an explicit allowlist entry in that script; never add one silently.
- Pre-commit blocks lockfile commits unless `PI_ALLOW_LOCKFILE_CHANGE=1`. Don't bypass unless the user wants the lockfile change committed.

## Git

Multiple pi sessions may be running in this cwd at the same time, each modifying different files. Git operations that touch unstaged, staged, or untracked files outside your own changes will stomp on other sessions' work. Follow these rules:

Committing:

- Only commit files YOU changed in THIS session.
- Stage explicit paths (`git add <path1> <path2>`); never `git add -A` / `git add .`.
- Before committing, run `git status` and verify you are only staging your files.
- `packages/ai/src/models.generated.ts` may always be included alongside your files.
- Message format: Conventional Commits, `<type>(<scope>)!: <description>`, with one of build, chore, ci, docs, feat, fix, perf, refactor, revert, style, test. The header is at most 72 characters, starts lowercase, and has no period; the body is wrapped at 72 characters. The release commit is `chore(release): bump version to X.Y.Z`. `scripts/check-commit-messages.mjs` enforces this in the commit-msg and pre-push hooks, in CI, and in the release script (`npm run check:commit-messages` checks the unpushed commits). The hooks need husky: run `npm run prepare` once in a clone that was installed with `--ignore-scripts`.

Never run (destroys other agents' work or bypasses checks):

- `git reset --hard`, `git checkout .`, `git clean -fd`, `git stash`, `git add -A`, `git add .`, `git commit --no-verify`.

If rebase conflicts occur:

- Resolve conflicts only in files you modified.
- If a conflict is in a file you did not modify, abort and ask the user.
- Never force push.

## Issues and PRs

See `CONTRIBUTING.md` for the contributor gate (auto-close workflows, `lgtm`/`lgtmi`, quality bar).

When reviewing PRs:

- Do not run `gh pr checkout`, `git switch`, or otherwise move the worktree to the PR branch unless the user explicitly asks.
- Use `gh pr view`, `gh pr diff`, `gh api`, and local `git show`/`git diff` against fetched refs to inspect PR metadata, commits, and patches without changing branches.
- If you need PR file contents, fetch/read them into temporary files or use `git show <ref>:<path>` without switching branches.

When creating issues:

- Add `pkg:*` labels for affected packages (`pkg:agent`, `pkg:ai`, `pkg:coding-agent`, `pkg:tui`); use all that apply.

When posting issue/PR comments:

- Write the comment to a temp file and post with `gh issue/pr comment --body-file` (never multi-line markdown via `--body`).
- Keep comments concise, technical, in the user's tone.
- End every AI-posted comment with a standalone line stating that the comment is AI-generated.

When closing issues via commit:

- Include `fixes #<number>` or `closes #<number>` in the message so merging auto-closes the issue. For multiple issues, repeat the keyword per issue (`closes #1, closes #2`); a shared keyword (`closes #1, #2`) only closes the first.

## Testing pi Interactive Mode with tmux

For testing pi's interactive mode, load and follow [.pi/skills/interactive-testing.md](.pi/skills/interactive-testing.md).

## Model Catalog

Provider model data is committed in `packages/ai/src/providers/data/<provider>.json` (grouped by API, keyed by `type:id`) with `.manifest.json` hashes, plus the generated typed wrappers `packages/ai/src/providers/<provider>.models.ts` and `src/models.generated.ts`. Never edit generated files by hand.

- Regenerate with `npm run generate:models` from the repository root (full) or `npm run hydrate:model-data` (data only). Both fetch the catalog definition sources in `packages/ai/catalog/` (models.dev, OpenRouter, Vercel AI Gateway, NVIDIA, Radius) and apply provider definitions, compat defaults, and corrections from `packages/ai/catalog/providers/` and `families/`. Definition changes belong there, never as post-hoc patches to generated data.
- Review the generated diff before committing it together with the definition change, and verify with `npm run check` and `npm run check:model-data`.
- Tests read provider models from a frozen copy of the catalog (`packages/ai/test/model-snapshot.ts`, data in `packages/ai/test/fixtures/catalog/`), so a regeneration cannot break them. A test that needs a model the snapshot lacks gets it by copying that provider's regenerated file over its fixture. Tests that check what the live catalog contains check rules, not model IDs.
- Builds and checks are offline: `packages/ai` `build` runs `build:offline` against the committed data. Nothing may fetch a catalog at build, test, or runtime by default. The runtime catalog overlay exists only when an SDK caller configures `catalogBaseUrl` on `ModelRuntime`.
- Catalog definition changes must work with this fork's current code only; there is no published-catalog compatibility window to preserve.

## Upstream Tracking and Backports

Remotes: `origin` is `rezalabs/pi` (this fork), `upstream` is `earendil-works/pi`. The baseline is the `v1.7.0` tag. Never merge an upstream branch wholesale, and never push to upstream.

To find candidate fixes after the baseline:

- Release tags: `git fetch upstream --tags` (ask first; fetch needs confirmation), then `git log v1.7.0..vX.Y.Z --oneline --grep=fix -- packages/ai packages/agent packages/coding-agent packages/tui packages/mcp packages/codemode packages/schema packages/telemetry`.
- Issues: `gh issue view <n> --repo earendil-works/pi` and issue search with `label:bug created:>=<baseline date>`. Most "closed" upstream issues were auto-closed by the contributor gate, not fixed; closed state proves nothing. Verify every candidate against this fork's current code.

A candidate is in scope only when all of the following hold: it fixes a genuine defect, the affected code exists in this fork (not a removed feature or a post-1.7.0 upstream addition), the fix is surgical, and it brings no new feature, prompt change, promotion, or unrelated behavior change. Exclude `apps/` changes, test-only catalog churn, and fixes whose value depends on code this fork deliberately does not have.

Backport procedure:

1. Reproduce or prove the defect in this fork first (test, script, or traced code path). If it does not affect the fork, stop and record why.
2. `git cherry-pick -n <upstream-fix-commit>` so nothing is committed yet. Drop CHANGELOG hunks and any parts outside the fork's published packages; resolve conflicts minimally and prefer the fork's current code where behavior intentionally differs.
3. Add or adapt a regression test referencing the upstream issue, and write consolidated changelog entries in the affected packages instead of the upstream ones.
4. Run the targeted tests for the touched packages, then `npm run check`. Stage only the files you touched; leave the cherry-pick uncommitted for review unless the user asks to commit.

## Changelog

Location: `packages/*/CHANGELOG.md` (one per package).

Sections under `## [Unreleased]`: `### Breaking Changes` (API changes requiring migration), `### Added`, `### Changed`, `### Fixed`, `### Removed`.

Rules:

- All new entries go under `## [Unreleased]`. Read the full section first and append to existing subsections; never duplicate them.
- Released version sections (e.g. `## [0.12.2]`) are immutable; never modify them.
- Do not create changelog entries when the work targets a branch other than `main`

Attribution:

- This fork's issues: `Fixed foo bar ([#123](https://github.com/rezalabs/pi/issues/123))`
- Upstream issues/PRs a change corresponds to keep their upstream URLs (the numbers exist only there): `Fixed foo bar ([#123](https://github.com/earendil-works/pi/issues/123))`
- External contributions: `Added feature X ([#456](https://github.com/rezalabs/pi/pull/456) by [@username](https://github.com/username))`

## Releasing

All released packages share one lockstep version (currently synced by `scripts/sync-versions.js`; bump with the root `version:patch`/`version:minor` scripts). The version communicates compatibility with upstream's 1.7.x line, not upstream's version: patch releases carry fixes only.

`scripts/release.mjs <patch|minor|x.y.z>` drives a release: it builds offline from the committed model data, bumps versions, dates the `[Unreleased]` changelog sections as the release version below a fresh empty `[Unreleased]` heading, regenerates the coding-agent install lock, runs checks and tests, and makes one release commit `chore(release): bump version to X.Y.Z` plus a signed tag with an empty message. The release commit holds only what the version changes, so commit a model catalog refresh before the release, never inside it. Pushing `main` and the `v*` tag triggers `.github/workflows/publish.yml`, which re-runs checks/tests and the packed-install smoke tests (`npm run check:package-install`, which also installs the release tarball and loads an extension), builds `rezalabs-pi.tgz`, and creates the GitHub release for the tag with it. Never publish by hand outside this flow, and never force-push or rewrite a published tag.

For release preparation, publishing, verification, or recovery, load and follow [.pi/skills/release.md](.pi/skills/release.md). Local unverified builds use `npm run release:local` (see that skill); they are for smoke tests only and are never uploaded.

## User Override

If the user's instructions conflict with any rule in this document, ask for explicit confirmation before overriding. Only then execute their instructions.
