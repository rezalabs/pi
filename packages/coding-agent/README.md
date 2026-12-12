<p align="center">
  <a href="https://github.com/rezalabs/pi/releases/latest"><img alt="GitHub release" src="https://img.shields.io/github/v/release/rezalabs/pi?style=flat-square&logo=github&logoColor=white" /></a>
</p>

> `@rezalabs/pi` is a maintained fork of [earendil-works/pi](https://github.com/earendil-works/pi). See [CONTRIBUTING.md](https://github.com/rezalabs/pi/blob/main/CONTRIBUTING.md).

# Pi

Pi is a minimal, extensible agent harness that you can make your own.

Adapt Pi to your workflows, not the other way around. Customize Pi with [extensions](docs/extensions.md), [skills](docs/skills.md), [prompt templates](docs/prompt-templates.md), and [themes](docs/themes.md). Bundle them as [Pi packages](docs/packages.md) and share via npm or git.

Pi ships with powerful defaults but skips features like sub-agents and plan mode. Ask Pi to build what you want, or install a package that does it your way.

Use Pi [interactively](docs/usage.md), automate it in [print or JSON mode](docs/cli.md), control it over [RPC](docs/rpc.md), or build apps with the [Pi TypeScript SDK](docs/sdk.md).

## Getting started

Install the command-line interface:

```bash
npm install -g --ignore-scripts --allow-remote=all https://github.com/rezalabs/pi/releases/latest/download/rezalabs-pi.tgz
```

npm 12 refuses to install from a URL unless `--allow-remote=all` allows it; older npm versions accept the option too. The tarball is attached to every [GitHub release](https://github.com/rezalabs/pi/releases), also as `rezalabs-pi-X.Y.Z.tgz` for a specific version; run the same command to update, and `pi --version` to see the installed version. (npm does not pin transitive dependencies.)

Pi requires Node.js 22.19 or newer. Pi does not require dependency lifecycle scripts for a normal npm installation.

On macOS and Linux, Nix users can install the latest release with `nix profile add github:rezalabs/pi/stable`. See the [quickstart](docs/quickstart.md#1-install-pi) for updating and pinning releases.

Start Pi in the directory where you want it to work:

```bash
cd /path/to/project
pi
```

For a built-in AI provider, run `/login` inside Pi to connect a subscription or API key. Then give Pi a task.

See the [documentation](docs/index.md) for full setup and usage instructions.

## Development

Clone the repository, install its dependencies, and run Pi from source:

```bash
git clone https://github.com/rezalabs/pi
cd pi
npm install --ignore-scripts
./pi-test.sh
```

`pi-test.sh` can be called from any directory and preserves the caller's working directory.

Before submitting changes, run:

```bash
npm run check
./test.sh
```

Read [CONTRIBUTING.md](https://github.com/rezalabs/pi/blob/main/CONTRIBUTING.md) before opening an issue or pull request. It defines the contribution gate, issue quality bar, and required checks. Read [AGENTS.md](https://github.com/rezalabs/pi/blob/main/AGENTS.md) for repository-specific implementation, testing, dependency, and release rules.

## License

MIT
