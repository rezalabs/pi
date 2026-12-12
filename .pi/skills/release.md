---
name: release
description: Prepare, publish, verify, and recover @rezalabs/pi releases. Use for release preparation, local release smoke tests, the first publish of a new package, publishing through CI, and failed publish runs.
---

# Releasing @rezalabs/pi

Run repository commands from the repo root. All published packages (the non-private `packages/*` workspaces, listed by `scripts/release-packages.mjs`) share one lockstep version, and every release bumps all of them together. The version tracks compatibility with upstream's 1.7.x line, so a patch release carries fixes only.

1. Prepare the changelogs. Every package with user-facing changes needs entries under `## [Unreleased]` in its `packages/*/CHANGELOG.md`, following the changelog rules in AGENTS.md. The release script stamps those sections with the release version and date, so a missing entry cannot be added after the tag.

2. Smoke test an unpublished build from outside the repo with `npm run release:local -- --out <dir> --force`. The script regenerates the model data, runs `npm run check`, packs every public package, runs `./test.sh`, and installs the tarballs into isolated directories. It prints the path of each result: the isolated npm install, the Bun binary, and the Bun package install. Run each printed `pi` with `--help`, `--version`, `--list-models` and `-p "Say exactly: ok"` from a directory outside the repo, then start each one interactively and submit a prompt. Startup alone is not a passing smoke test. Failures block the release unless the user accepts the risk. Load and follow [interactive-testing.md](interactive-testing.md) for the tmux workflow when tmux is available.

3. Run the release script: `npm run release:patch` for fixes, `npm run release:minor` for breaking changes, or `node scripts/release.mjs x.y.z` for an explicit version. The script requires a clean working tree and npm 11 or newer, and it pushes `main`. It verifies that every public package is registered on npm, builds offline from the committed model data, bumps all versions, dates the changelogs below a fresh empty `## [Unreleased]` heading, regenerates the coding-agent install lock, runs `npm run check`, `./test.sh` and `npm run check:package-install`, commits `chore(release): bump version to X.Y.Z` as the only release commit, tags `vX.Y.Z` with an empty tag message, and pushes `main` and the tag. It does not regenerate the model catalog: when the catalog should be current, run `npm run generate:models` and commit the result on its own before the release, so the release commit holds only the version changes. `PI_RELEASE_SKIP_TESTS=1` skips only `./test.sh`; use it only with the user's approval. Never rerun the script for a version whose tag was pushed. The script does not apply when the changelogs were already stamped by hand, as for the first release of this fork; in that case create the tag yourself and push it.

4. Pushing the `v*` tag starts `.github/workflows/publish.yml`. Its `publish-npm` job (GitHub environment `npm-publish`) builds, checks, tests, smoke tests the packed consumer install, and runs `node scripts/publish.mjs`. That script packs every public package and publishes the ones missing from npm with provenance through npm trusted publishing, so no local `npm publish`, OTP, or token is involved. It skips versions that are already published, so rerunning it is safe.

5. Pushing the tag also starts `.github/workflows/nix.yml`, which builds the tagged flake on Linux and macOS and then fast-forwards the `stable` branch to the release commit, so `nix run github:rezalabs/pi/stable` runs the latest release. When the Nix build fails, `stable` stays on the previous release. The tag cannot be moved, so fix `main` and ship the fix in the next release.

6. Verify the release. Watch the run with `gh run list --repo rezalabs/pi --workflow publish.yml --limit 3` and `gh run watch <id> --repo rezalabs/pi --exit-status`. Then check every public package with `npm view @rezalabs/<name> version`. A new version can show the status "Validating" on npmjs.com and stay out of the registry listing for several minutes after the job succeeds. Finally run `npm install -g @rezalabs/pi@<version> --ignore-scripts` and confirm that `pi --version` prints the release version.

## First publish of a new package

Trusted publishing cannot create a package: publishing a package that does not exist on npm fails with `E404 Not Found - PUT` even though provenance was signed (observed December 2026). Before the first CI release that includes a new package, do the following:

1. Publish a minimal placeholder from an authenticated account, for example version `0.0.1` with `npm publish <dir> --access public --tag bootstrap --ignore-scripts`. The `bootstrap` tag keeps `latest` unset until CI publishes the real version. This step needs the owner's npm sign-in and possibly a one-time code, so the owner runs it.
2. Create the GitHub environment once with `gh api -X PUT repos/rezalabs/pi/environments/npm-publish`.
3. Add a Trusted Publisher on `https://www.npmjs.com/package/<name>/access` for each public package: GitHub Actions, owner `rezalabs`, repository `pi`, workflow `publish.yml`, environment `npm-publish`. The allowed actions must include `npm publish`. A stage-only entry (only `npm stage publish`) makes CI fail with `E403 OIDC permission denied for this action`, because `scripts/publish.mjs` publishes directly (verified against docs.npmjs.com/trusted-publishers, December 2026). The owner sets this, because it needs their npm sign-in.

## Recovery

- A job that never starts and ends with "The job was not acquired by Runner of type hosted" is runner capacity. Rerun only the failed jobs with `gh run rerun <id> --repo rezalabs/pi --failed`. The `publish-npm` job skips every package already on npm.
- A failed `publish-npm` job can be rerun the same way after the cause is fixed. Do not run `npm run release:patch` or `npm run release:minor` again for the same version.
- To publish a tag by hand, dispatch `publish.yml` with the `tag` input (and `source_ref` only for release recovery).
