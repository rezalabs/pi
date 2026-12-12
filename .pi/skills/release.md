---
name: release
description: Prepare, publish, verify, and recover @rezalabs/pi releases. Use for release preparation, local release smoke tests, publishing the GitHub release through CI, and failed release runs.
---

# Releasing @rezalabs/pi

Run repository commands from the repo root. All released packages (the non-private `packages/*` workspaces, listed by `scripts/release-packages.mjs`) share one lockstep version, and every release bumps all of them together. The version tracks compatibility with upstream's 1.7.x line, so a patch release carries fixes only. Nothing is published to npm: each release is a GitHub release with one install tarball, `@rezalabs/pi` with the other packages bundled inside it, attached as `rezalabs-pi.tgz` (for the stable `releases/latest/download` URL) and as `rezalabs-pi-X.Y.Z.tgz`.

1. Prepare the changelogs. Every package with user-facing changes needs entries under `## [Unreleased]` in its `packages/*/CHANGELOG.md`, following the changelog rules in AGENTS.md. The release script stamps those sections with the release version and date, so a missing entry cannot be added after the tag.

2. Smoke test an unpublished build from outside the repo with `npm run release:local -- --out <dir> --force`. The script regenerates the model data, runs `npm run check`, packs every public package, runs `./test.sh`, and installs the tarballs into isolated directories. It prints the path of each result: the isolated npm install, the Bun binary, and the Bun package install. Run each printed `pi` with `--help`, `--version`, `--list-models` and `-p "Say exactly: ok"` from a directory outside the repo, then start each one interactively and submit a prompt. Startup alone is not a passing smoke test. Failures block the release unless the user accepts the risk. Load and follow [interactive-testing.md](interactive-testing.md) for the tmux workflow when tmux is available.

3. Run the release script: `npm run release:patch` for fixes, `npm run release:minor` for breaking changes, or `node scripts/release.mjs x.y.z` for an explicit version. The script requires a clean working tree and npm 11 or newer, and it pushes `main`. It builds offline from the committed model data, bumps all versions, dates the changelogs below a fresh empty `## [Unreleased]` heading, regenerates the coding-agent install lock, runs `npm run check`, `./test.sh` and `npm run check:package-install`, commits `chore(release): bump version to X.Y.Z` as the only release commit, tags `vX.Y.Z` with an empty tag message, and pushes `main` and the tag. It does not regenerate the model catalog: when the catalog should be current, run `npm run generate:models` and commit the result on its own before the release, so the release commit holds only the version changes. `PI_RELEASE_SKIP_TESTS=1` skips only `./test.sh`; use it only with the user's approval. Never rerun the script for a version whose tag was pushed.

4. Pushing the `v*` tag starts `.github/workflows/publish.yml`. Its `github-release` job builds, checks, tests, runs `npm run check:package-install` (isolated installs of every package and of the release tarball, including an extension that imports the bundled packages), builds `rezalabs-pi.tgz` with `scripts/github-release-tarball.mjs`, extracts the release notes from the coding-agent changelog, and creates the GitHub release for the tag with the tarball attached under both names. A rerun for an existing release replaces the tarballs and keeps the notes.

5. Pushing the tag also starts `.github/workflows/nix.yml`, which builds the tagged flake on Linux and macOS and then fast-forwards the `stable` branch to the release commit, so `nix run github:rezalabs/pi/stable` runs the latest release. When the Nix build fails, `stable` stays on the previous release. The tag cannot be moved, so fix `main` and ship the fix in the next release.

6. Verify the release. Watch the run with `gh run list --repo rezalabs/pi --workflow publish.yml --limit 3` and `gh run watch <id> --repo rezalabs/pi --exit-status`. Then confirm `gh release view vX.Y.Z --repo rezalabs/pi` lists `rezalabs-pi.tgz` and `rezalabs-pi-X.Y.Z.tgz` and is marked latest, run `npm install -g --ignore-scripts --allow-remote=all https://github.com/rezalabs/pi/releases/latest/download/rezalabs-pi.tgz`, and confirm that `pi --version` prints the release version.

## Recovery

- A job that never starts and ends with "The job was not acquired by Runner of type hosted" is runner capacity. Rerun only the failed jobs with `gh run rerun <id> --repo rezalabs/pi --failed`.
- A failed `github-release` job can be rerun the same way after the cause is fixed. Do not run `npm run release:patch` or `npm run release:minor` again for the same version.
- To release a tag by hand, dispatch `publish.yml` with the `tag` input (and `source_ref` only for release recovery).
- After a rewrite of published history, the `stable` branch still points at the old release commit, so the next Nix run fails to fast-forward it; the owner resets `stable` to the new release commit with a force push.
