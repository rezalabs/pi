#!/usr/bin/env node
/**
 * Release script for the @rezalabs/pi packages
 *
 * Usage:
 *   node scripts/release.mjs <major|minor|patch>
 *   node scripts/release.mjs <x.y.z>
 *
 * Steps:
 * 1. Check the npm version and for uncommitted changes
 * 2. Verify every public workspace package is registered on npm,
 *    then build offline from the committed model data
 * 3. Bump version via npm run version:xxx or set an explicit version
 * 4. Update CHANGELOG.md files: date the [Unreleased] entries as [version] - date and keep an empty
 *    [Unreleased] heading above them
 * 5. Regenerate the files derived from the version
 * 6. Run checks and tests
 * 7. Commit the release as `chore(release): bump version to X.Y.Z` and tag it without a tag message
 * 8. Push main and the tag to trigger CI publication
 *
 * The release commit holds only what the version changes: manifests, lockfiles, changelogs, and the files
 * derived from the version. Refresh the model catalog (`npm run generate:models`) and commit it before the
 * release, so the release commit never carries unrelated data.
 */

import { execSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { checkCommitMessage } from "./check-commit-messages.mjs";
import { stampChangelogForRelease } from "./release-changelog.mjs";
import { getPublicWorkspacePackages } from "./release-packages.mjs";

const RELEASE_TARGET = process.argv[2];
const BUMP_TYPES = new Set(["major", "minor", "patch"]);
const SEMVER_RE = /^\d+\.\d+\.\d+$/;

if (!RELEASE_TARGET || (!BUMP_TYPES.has(RELEASE_TARGET) && !SEMVER_RE.test(RELEASE_TARGET))) {
	console.error("Usage: node scripts/release.mjs <major|minor|patch|x.y.z>");
	process.exit(1);
}

const releaseCommitMessage = (version) => `chore(release): bump version to ${version}`;

// Refuse to start with a message the commit convention rejects, before anything is changed.
const releaseMessageProblems = checkCommitMessage(releaseCommitMessage("0.0.0"));
if (releaseMessageProblems.length > 0) {
	console.error(`Error: the release commit message breaks the commit convention:\n  - ${releaseMessageProblems.join("\n  - ")}`);
	process.exit(1);
}

function run(cmd, options = {}) {
	console.log(`$ ${cmd}`);
	try {
		return execSync(cmd, { encoding: "utf-8", stdio: options.silent ? "pipe" : "inherit", ...options });
	} catch (e) {
		if (!options.ignoreError) {
			console.error(`Command failed: ${cmd}`);
			process.exit(1);
		}
		return null;
	}
}

function getVersion() {
	const pkg = JSON.parse(readFileSync("packages/ai/package.json", "utf-8"));
	return pkg.version;
}

function assertPackagesAreRegisteredWithNpm() {
	const packageNames = getPublicWorkspacePackages().map((pkg) => pkg.name);
	const unregisteredPackages = [];

	console.log("Checking npm package registration...");
	for (const packageName of packageNames) {
		// Through a shell: on Windows npm is a .cmd file, which Node refuses to spawn directly (EINVAL).
		const result = spawnSync(`npm view ${packageName} version --json`, {
			shell: true,
			encoding: "utf8",
			stdio: ["ignore", "pipe", "pipe"],
		});

		if (result.status === 0 && result.stdout.trim()) {
			console.log(`  ${packageName}`);
			continue;
		}

		const output = [result.stdout, result.stderr, result.error?.message].filter(Boolean).join("\n");
		if (output.includes("E404") || output.includes("404 Not Found")) {
			unregisteredPackages.push(packageName);
			continue;
		}

		throw new Error(output ? `Failed to query npm registration for ${packageName}\n${output}` : `Failed to query npm registration for ${packageName}`);
	}

	if (unregisteredPackages.length > 0) {
		throw new Error(`The following public workspace packages are not registered on npm:\n${unregisteredPackages.map((packageName) => `  ${packageName}`).join("\n")}\nRegister them before running a release.`);
	}

	console.log("  All public workspace packages are registered on npm\n");
}

// Release tags are immutable, so the tagged checkout must build the release
// from its committed model data. Build offline before tagging: this catches
// e.g. source that references a model the committed catalog lacks.
function buildOfflineWithCommittedModelCatalog() {
	console.log("$ npm run build:offline");
	// Through a shell: on Windows npm is a .cmd file, which Node refuses to spawn directly (EINVAL).
	const result = spawnSync("npm run build:offline", { shell: true, stdio: "inherit" });
	// Only a build that ran and exited non-zero says anything about the catalog.
	if (result.error || result.signal) {
		const cause = result.error ? result.error.message : `it was stopped by ${result.signal}`;
		console.error(`Error: npm run build:offline did not complete: ${cause}.`);
		process.exit(1);
	}
	if (result.status !== 0) {
		console.error(
			"Error: the offline build with the committed model catalog failed; the Nix build of the release tag would fail too.\n" +
				"If the errors concern model IDs, types, or APIs, regenerate the catalog (`npm run hydrate:model-data`), commit the result, and rerun the release.\n" +
				"Otherwise fix the build (e.g. run `npm ci --ignore-scripts` if node_modules is out of date).",
		);
		process.exit(1);
	}
}

function compareVersions(a, b) {
	const aParts = a.split(".").map(Number);
	const bParts = b.split(".").map(Number);

	for (let i = 0; i < 3; i++) {
		const diff = (aParts[i] || 0) - (bParts[i] || 0);
		if (diff !== 0) {
			return diff;
		}
	}

	return 0;
}

function removeStaleWorkspaceLockEntries() {
	const workspaceVersions = new Map(
		getPublicWorkspacePackages().map((pkg) => [pkg.name, pkg.version]),
	);
	const lockPath = "package-lock.json";
	const lock = JSON.parse(readFileSync(lockPath, "utf8"));
	let removed = 0;

	for (const [path, pkg] of Object.entries(lock.packages)) {
		if (!path.startsWith("packages/") || pkg.link === true) {
			continue;
		}
		for (const [name, version] of workspaceVersions) {
			if (path.endsWith(`/node_modules/${name}`) && pkg.version !== version) {
				delete lock.packages[path];
				removed++;
				break;
			}
		}
	}

	if (removed > 0) {
		writeFileSync(lockPath, `${JSON.stringify(lock, null, "\t")}\n`);
		console.log(`Removed ${removed} stale workspace package lock ${removed === 1 ? "entry" : "entries"}.`);
	}
}

function stageChangedFiles() {
	const output = run("git ls-files -m -o -d --exclude-standard", { silent: true });
	const paths = [...new Set((output || "").split("\n").map((line) => line.trim()).filter(Boolean))];
	if (paths.length === 0) {
		return;
	}

	// Passed as arguments, not through a shell: on Windows, execSync runs cmd.exe, which keeps quotes in paths.
	console.log(`$ git add -- ${paths.join(" ")}`);
	const result = spawnSync("git", ["add", "--", ...paths], { stdio: "inherit" });
	if (result.status !== 0) {
		console.error("Command failed: git add");
		process.exit(1);
	}
}

function bumpOrSetVersion(target) {
	const currentVersion = getVersion();

	if (BUMP_TYPES.has(target)) {
		console.log(`Bumping version (${target})...`);
		run(`npm run version:${target}`);
	} else {
		if (compareVersions(target, currentVersion) <= 0) {
			console.error(`Error: explicit version ${target} must be greater than current version ${currentVersion}.`);
			process.exit(1);
		}

		console.log(`Setting explicit version (${target})...`);
		run(`npm version ${target} --workspace packages --no-git-tag-version --no-workspaces-update && node scripts/sync-versions.js && npm install --package-lock-only --ignore-scripts`);
	}

	// npm version can temporarily install the previous workspace versions before
	// sync-versions updates inter-package ranges. Remove those stale lock entries,
	// refresh the lockfile, then hydrate from the final dependency graph.
	removeStaleWorkspaceLockEntries();
	run("npm install --package-lock-only --ignore-scripts");
	run("npm ci --ignore-scripts");
	return getVersion();
}

function getChangelogs() {
	return getPublicWorkspacePackages()
		.map(({ directory }) => join(directory, "CHANGELOG.md"))
		.filter((path) => existsSync(path));
}

function updateChangelogsForRelease(version) {
	const date = new Date().toISOString().split("T")[0];
	const changelogs = getChangelogs();

	for (const changelog of changelogs) {
		const content = readFileSync(changelog, "utf-8");

		const updated = stampChangelogForRelease(content, version, date);
		if (updated === undefined) {
			console.log(`  Skipping ${changelog}: no [Unreleased] section`);
			continue;
		}

		writeFileSync(changelog, updated);
		console.log(`  Updated ${changelog}`);
	}
}

// Main flow
console.log("\n=== Release Script ===\n");

// 1. Check the npm version and for uncommitted changes
// The release rewrites package-lock.json. npm 10 (bundled with Node 22) drops the `libc`
// fields that tell npm which native packages are glibc and which are musl builds.
console.log("Checking npm version...");
const npmVersion = run("npm --version", { silent: true }).trim();
if (Number(npmVersion.split(".")[0]) < 11) {
	console.error(`Error: the release needs npm 11 or newer to write package-lock.json; found npm ${npmVersion}.`);
	console.error("Run `npm install -g npm@11` or use a Node version that bundles npm 11 or newer.");
	process.exit(1);
}
console.log(`  npm ${npmVersion}\n`);

console.log("Checking for uncommitted changes...");
const status = run("git status --porcelain", { silent: true });
if (status && status.trim()) {
	console.error("Error: Uncommitted changes detected. Commit or stash first.");
	console.error(status);
	process.exit(1);
}
console.log("  Working directory clean\n");

// 2. Verify npm package registration before modifying the worktree.
assertPackagesAreRegisteredWithNpm();

// Verify the committed model catalog builds offline before modifying versions,
// so a failure leaves the worktree clean.
console.log("Building offline with the committed model catalog...");
buildOfflineWithCommittedModelCatalog();
console.log();

// 3. Bump or set version
const version = bumpOrSetVersion(RELEASE_TARGET);
console.log(`  New version: ${version}\n`);

// 4. Update changelogs
console.log("Updating CHANGELOG.md files...");
updateChangelogsForRelease(version);
console.log();

// 5. Regenerate the files derived from the version. The model catalog is not among them: it is committed
// before the release, and regenerating it here would put unrelated data into the release commit.
console.log("Regenerating release artifacts...");
run("npm run check:model-data");
run("npm run install-lock:coding-agent");
console.log();

// 6. Run checks and tests
console.log("Running checks...");
run("npm run check");
console.log();

console.log("Building packages for tests...");
run("npm run build:offline");
console.log();

// PI_RELEASE_SKIP_TESTS=1 skips the test suite, e.g. when it already passed in `npm run release:local`
// and an overloaded machine makes timing-sensitive tests fail. Checks and the install check still run.
if (process.env.PI_RELEASE_SKIP_TESTS === "1") {
	console.log("Skipping tests (PI_RELEASE_SKIP_TESTS=1)\n");
} else {
	console.log("Running tests...");
	// Through bash: on Windows, execSync runs cmd.exe, which cannot run ./test.sh.
	run("bash test.sh");
	console.log();
}

console.log("Checking the packed coding-agent consumer install...");
run("npm run check:package-install");
console.log();

// 7. Commit and tag. The tag is annotated and signed (tag.gpgsign), and its message is empty: the dated
// changelog section in the release commit is the release notes.
console.log("Committing and tagging...");
stageChangedFiles();
run(`git commit -m "${releaseCommitMessage(version)}"`);
run(`git tag -m "" v${version}`);
console.log();

// 8. Push. Every commit about to be pushed must follow the commit convention, whatever created it.
console.log("Checking the commit messages about to be pushed...");
run("node scripts/check-commit-messages.mjs --range origin/main..HEAD");
console.log();

console.log("Pushing to remote...");
run("git push origin main");
run(`git push origin v${version}`);
console.log();

console.log(`=== Prepared release v${version}; CI publication starts after the tag push ===`);
