<p align="center">
  <a href="https://github.com/rezalabs/pi/releases/latest"><img alt="GitHub release" src="https://img.shields.io/github/v/release/rezalabs/pi?style=flat-square" /></a>
</p>

> This is `@rezalabs/pi`, a maintained fork of [earendil-works/pi](https://github.com/earendil-works/pi). See [About this fork](#about-this-fork) for purpose, scope, and differences from upstream, and [CONTRIBUTING.md](CONTRIBUTING.md) for development and maintenance.

# Pi

Pi is a minimal, extensible agent harness that you can make your own.

Adapt Pi to your workflows, not the other way around. Customize Pi with [extensions](packages/coding-agent/docs/extensions.md), [skills](packages/coding-agent/docs/skills.md), [prompt templates](packages/coding-agent/docs/prompt-templates.md), and [themes](packages/coding-agent/docs/themes.md). Bundle them as [Pi packages](packages/coding-agent/docs/packages.md) and share via npm or git.

Pi ships with powerful defaults but skips features like sub-agents and plan mode. Ask Pi to build what you want, or install a package that does it your way.

Use Pi [interactively](packages/coding-agent/docs/usage.md), automate it in [print or JSON mode](packages/coding-agent/docs/cli.md), control it over [RPC](packages/coding-agent/docs/rpc.md), or build apps with the [Pi TypeScript SDK](packages/coding-agent/docs/sdk.md).

## About this fork

`@rezalabs/pi` is a stability-focused fork of upstream Pi, based on the upstream `v1.7.0` release. It keeps upstream's core behavior and the familiar `pi` command and `~/.pi/agent` profile, and selectively backports genuine bug fixes from later upstream releases. It does not chase upstream features.

Guiding principles, in priority order:

- Stability and reliability first: a change must make the existing system more correct or more robust, never merely newer.
- Simplicity: prefer deleting code and small direct fixes over new mechanisms, options, or dependencies.
- Compatibility: stay a drop-in replacement for the upstream 1.7.x experience, including extensions built for it, unless a fix requires otherwise.
- Maintainability: every change must be understandable, tested, and documented well enough for the next maintainer to verify it.

Extensions built for upstream 1.7.x load unchanged: the loader maps the `@earendil-works/*` and `@mariozechner/*` imports to the running `@rezalabs/*` packages. Extensions built for newer upstream releases may use APIs this fork does not have, so they can fail even though they load. Use the `@rezalabs/*` import names in new extensions (`@rezalabs/pi` replaces `@earendil-works/pi-coding-agent`).

Intentionally absent (see the removals register in [AGENTS.md](AGENTS.md#this-fork)): upstream update checks and self-update, session sharing to Radius/gists, the `/bug` reporting flow, pi.dev catalog fetching and branding, and the upstream contributor-gate automation. Radius remains available as an ordinary model provider.

Upstream issues and releases are tracked through the `upstream` git remote; the selection and backport procedure is documented in [AGENTS.md](AGENTS.md#upstream-tracking-and-backports).

## Getting started

Install the command-line interface:

```bash
npm install -g --ignore-scripts --allow-remote=all https://github.com/rezalabs/pi/releases/latest/download/rezalabs-pi.tgz
```

npm 12 refuses to install from a URL unless `--allow-remote=all` allows it; older npm versions accept the option too. Every [GitHub release](https://github.com/rezalabs/pi/releases) attaches this tarball: `@rezalabs/pi` with the other workspace packages bundled inside it, so nothing of this fork is fetched from the npm registry. Each release attaches it twice, as `rezalabs-pi.tgz` for the command above and as `rezalabs-pi-X.Y.Z.tgz` with the version in the name. Run the same command to update and `pi --version` to see the installed version; to install a specific release, use its versioned tarball, such as `https://github.com/rezalabs/pi/releases/download/v1.7.4/rezalabs-pi-1.7.4.tgz`. (npm does not pin transitive dependencies.)

Pi requires Node.js 22.19 or newer. Pi does not require dependency lifecycle scripts for a normal npm installation.

Start Pi in the directory where you want it to work:

```bash
cd /path/to/project
pi
```

For a built-in AI provider, run `/login` inside Pi to connect a subscription or API key. Then give Pi a task.

See the [documentation](packages/coding-agent/docs/usage.md) for full setup and usage instructions.

## Run with Nix

```bash
nix run github:rezalabs/pi/stable
```

`stable` points at the latest release. Install it with `nix profile add github:rezalabs/pi/stable` and update with `nix profile upgrade pi`. Use a release tag such as `github:rezalabs/pi/v1.0.0` to pin a version, or `github:rezalabs/pi` for unreleased changes on `main`. Nix builds Pi from source.

Supports ARM64 and x86-64 on Linux and macOS. Use `nix build .` or `nix run .` to build or run your checkout.

Nix builds are offline and use the model data committed in this repository (`packages/ai/src/providers/data/`). Refresh it by regenerating and committing (see [AGENTS.md](AGENTS.md#model-catalog)).

## Packages

This monorepo contains the Pi CLI and its supporting libraries.

| Package | Description |
|---------|-------------|
| **[@rezalabs/pi-telemetry](packages/telemetry)** | Vendor-neutral telemetry contracts, reference adapter, conformance tests, and typed schemas |
| **[@rezalabs/pi-ai](packages/ai)** | Unified multi-provider LLM API (OpenAI, Anthropic, Google, etc.) |
| **[@rezalabs/pi-agent-core](packages/agent)** | Agent runtime with tool calling and state management |
| **[@rezalabs/pi](packages/coding-agent)** | Interactive coding agent CLI |
| **[@rezalabs/pi-tui](packages/tui)** | Terminal UI library with differential rendering |
| **[@rezalabs/pi-codemode](packages/codemode)** | Sandboxed script execution over an agent's tools (`codemode`) |
| **[@rezalabs/pi-mcp](packages/mcp)** | Model Context Protocol client, transports, and OAuth |
| **[@rezalabs/pi-schema](packages/schema)** | Shared schema and validation primitives |

None of these packages is published to a registry: the libraries ship bundled inside the `@rezalabs/pi` release tarball, and [local packages](#using-local-packages-outside-the-monorepo) serve other projects. `@rezalabs/pi-evals` (private) holds evaluation tooling. Internal dependency direction: leaf packages (`pi-schema`, `pi-telemetry`, `pi-tui`, `pi-mcp`, `pi-codemode`) have no internal dependencies; `pi-ai` builds on schema/telemetry; `pi-agent-core` builds on `pi-ai`; `@rezalabs/pi` composes agent-core, ai, codemode, mcp, and tui. See [AGENTS.md](AGENTS.md#this-fork) for the full map.

For Slack/chat automation and workflows see [earendil-works/pi-chat](https://github.com/earendil-works/pi-chat).

## Permissions & Containerization

Pi does not include a built-in permission system for restricting filesystem, process, network, or credential access. By default, it runs with the permissions of the user and process that launched it.

If you need stronger boundaries, containerize or sandbox Pi. See [packages/coding-agent/docs/containerization.md](packages/coding-agent/docs/containerization.md) for three patterns:

- **Gondolin extension**: keep `pi` and provider auth on the host while routing built-in tools and `!` commands into a local Linux micro-VM.
- **Plain Docker**: run the whole `pi` process in a local container for simple isolation.
- **OpenShell**: run the whole `pi` process in a policy-controlled sandbox.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for how to work on this fork and [AGENTS.md](AGENTS.md) for the full project rules (for both humans and agents), including the fork's scope, upstream backport procedure, model catalog maintenance, and release process.

## Development

```bash
npm install --ignore-scripts  # Install all dependencies without running lifecycle scripts
npm run build         # Build all packages from the committed model data (offline)
npm run build:offline # Same offline build (explicit form)
npm run check         # Lint, format, and type check
./test.sh            # Run tests (skips LLM-dependent tests without API keys)
./pi-test.sh         # Run pi from sources (can be run from any directory)
```

### Using local packages outside the monorepo

Build every public package into one coherent local artifact set:

```bash
npm run pack:packages -- --out .artifacts/pi-packages
```

Pass `--offline-model-data` to skip refreshing model data entirely; the committed data is used as-is.

Then configure an external project to consume one package and resolve all of
its Pi dependencies from the same artifact set. npm is the default:

```bash
node scripts/use-local-packages.mjs \
  --manifest .artifacts/pi-packages/manifest.json \
  --consumer ../my-project \
  --package @rezalabs/pi-ai \
  --package @rezalabs/pi-agent-core
cd ../my-project
npm install --ignore-scripts
```

For a pnpm project, point `--consumer` at the workspace root:

```bash
node scripts/use-local-packages.mjs \
  --manifest .artifacts/pi-packages/manifest.json \
  --consumer ../my-project \
  --package @rezalabs/pi-agent-core \
  --package-manager pnpm
cd ../my-project
pnpm install --ignore-scripts
```

Repeat `--package` for each direct dependency. The command updates the
consumer's `package.json` with content-addressed local `file:` references. It
writes transitive overrides to `package.json` for npm or `pnpm-workspace.yaml`
for pnpm. Keep the artifact directory available while installing or updating
the consumer. Re-run both commands after changing Pi source.

## Building standalone binaries locally

The supported distribution channel for this fork is the install tarball attached to each GitHub release. For local experiments, the standalone binary build script can still build a bundled executable from a checkout:

```bash
./scripts/build-binaries.sh --offline-model-data --platform linux-x64 --out "$PWD/out"
```

`--offline-model-data` uses the committed model data without refreshing provider catalogs. The script installs dependencies and builds the executable with its runtime assets; pass `--skip-install` if dependencies are already provided. Binary releases are not published by CI for this fork.

## Supply-chain hardening

We treat npm dependency changes as reviewed code changes.

- Direct external dependencies and internal workspace packages are pinned to exact versions.
- `.npmrc` sets `save-exact=true` and `min-release-age=2` to avoid same-day dependency releases during npm resolution.
- `package-lock.json` is the dependency ground truth. Pre-commit blocks accidental lockfile commits unless `PI_ALLOW_LOCKFILE_CHANGE=1` is set.
- `npm run check` verifies pinned direct deps, native TypeScript import compatibility, and the generated coding-agent install lock.
- The standalone installer installs from `packages/coding-agent/install-lock/`, generated from the root lockfile, to pin transitive deps. The release tarball does not pin transitive deps.
- Local release smoke tests and GitHub releases use the same tarball packer; the release tarball bundles the validated package tarballs rather than repacking workspace directories.
- Local release installs and documented npm installs use `--ignore-scripts` where supported.
- CI installs with `npm ci --ignore-scripts`, and a scheduled GitHub workflow runs `npm audit --omit=dev` plus `npm audit signatures --omit=dev`.
- Install lock generation has an explicit allowlist for dependency lifecycle scripts; new lifecycle-script deps fail checks until reviewed.

## License

MIT
