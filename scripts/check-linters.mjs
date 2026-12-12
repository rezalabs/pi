#!/usr/bin/env node
/**
 * Runs the external linters that npm does not install, with the same commands locally and in CI:
 *
 *   node scripts/check-linters.mjs workflows [--offline]   actionlint and zizmor over .github/workflows
 *   node scripts/check-linters.mjs shell                   shellcheck over every tracked shell script and git hook
 *   node scripts/check-linters.mjs secrets                 gitleaks over the commits this fork added
 *
 * A linter that is not installed fails the check: a skipped check looks the same as a passing one. CI installs
 * pinned versions (see .github/workflows/ci.yml); install the same ones locally.
 */

import { execFileSync, spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

/** The upstream release this fork started from; commits before it are not ours to scan. */
const FORK_BASE_TAG = "v1.7.0";

/** The tracked shell scripts: files ending in .sh and the husky hooks, which have no extension. */
export function shellScriptsFrom(trackedPaths) {
	// .husky/_ holds the stubs husky generates; they are not ours to lint.
	return trackedPaths.filter(
		(path) => !path.startsWith(".husky/_/") && (path.endsWith(".sh") || path.startsWith(".husky/")),
	);
}

function trackedPaths() {
	return execFileSync("git", ["ls-files", "-z"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
		.split("\0")
		.filter(Boolean);
}

function run(tool, args) {
	console.log(`$ ${tool} ${args.join(" ")}`);
	const result = spawnSync(tool, args, { stdio: "inherit" });
	if (result.error) {
		console.error(`Cannot run ${tool}: ${result.error.message}. Install it, then run this check again.`);
		return false;
	}
	return result.status === 0;
}

const checks = {
	workflows: (args) => {
		const actionlint = run("actionlint", ["-color=false"]);
		// zizmor audits online by default, which needs a GitHub token (GH_TOKEN) for some audits.
		const zizmor = run("zizmor", ["--no-progress", ...(args.includes("--offline") ? ["--offline"] : []), ".github/workflows"]);
		return actionlint && zizmor;
	},
	shell: () => {
		const scripts = shellScriptsFrom(trackedPaths());
		return run("shellcheck", ["-x", ...scripts]);
	},
	secrets: () => run("gitleaks", ["git", "--no-banner", "--redact", `--log-opts=${FORK_BASE_TAG}..HEAD`]),
};

function main() {
	const [name, ...args] = process.argv.slice(2);
	const check = checks[name];
	if (!check) {
		console.error(`Usage: node scripts/check-linters.mjs <${Object.keys(checks).join("|")}>`);
		process.exit(2);
	}
	if (!check(args)) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	main();
}
