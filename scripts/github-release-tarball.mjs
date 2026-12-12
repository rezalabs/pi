#!/usr/bin/env node
/**
 * Builds the single tarball that a GitHub release ships: the `@rezalabs/pi` package with the other workspace
 * packages bundled inside it, so `npm install -g <tarball URL>` needs no `@rezalabs/*` package from a registry.
 *
 * Usage: node scripts/github-release-tarball.mjs --out <dir> [--skip-build]
 */

import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { codingAgentName } from "./coding-agent-smoke.mjs";
import { execNpmSync } from "./npm-command.mjs";
import { produceArtifactSet } from "./package-artifacts.mjs";

/** The release asset name stays the same in every release, so `releases/latest/download/<name>` always works. */
const releaseAssetName = "rezalabs-pi.tgz";

/**
 * Returns the coding-agent manifest for the release tarball: the workspace packages it depends on become
 * bundled dependencies, and the third-party dependencies of every bundled package become its own, so npm
 * installs them next to the bundle where Node resolves them.
 */
export function mergeBundledManifest(rootManifest, bundledManifests) {
	const bundledNames = new Set(bundledManifests.map((manifest) => manifest.name));
	const dependencies = { ...rootManifest.dependencies };
	for (const manifest of bundledManifests) {
		for (const [name, version] of Object.entries(manifest.dependencies ?? {})) {
			if (bundledNames.has(name)) continue;
			if (dependencies[name] !== undefined && dependencies[name] !== version) {
				throw new Error(
					`${manifest.name} needs ${name}@${version}, but the release tarball already depends on ${name}@${dependencies[name]}`,
				);
			}
			dependencies[name] = version;
		}
	}
	const bundleDependencies = Object.keys(rootManifest.dependencies ?? {})
		.filter((name) => bundledNames.has(name))
		.sort();
	return { ...rootManifest, dependencies: sortKeys(dependencies), bundleDependencies };
}

function sortKeys(object) {
	return Object.fromEntries(Object.entries(object).sort(([left], [right]) => left.localeCompare(right)));
}

// tar reads the archive from stdin and extracts into its working directory: GNU tar on Windows rejects
// drive-letter paths such as `C:\...` as archive or directory arguments.
function extract(tarballPath, destination, stripComponents = 0) {
	mkdirSync(destination, { recursive: true });
	const args = ["-xzf", "-"];
	if (stripComponents > 0) args.push(`--strip-components=${stripComponents}`);
	execFileSync("tar", args, { cwd: destination, input: readFileSync(tarballPath), stdio: ["pipe", "inherit", "inherit"] });
}

export function buildGithubReleaseTarball({ artifactSet, outDir }) {
	const stage = mkdtempSync(join(tmpdir(), "pi-github-release-"));
	try {
		const packageDirectory = join(stage, "package");
		extract(artifactSet.getPackage(codingAgentName).tarballPath, stage);
		const bundled = artifactSet.packages.filter((pkg) => pkg.name !== codingAgentName);
		for (const pkg of bundled) extract(pkg.tarballPath, join(packageDirectory, "node_modules", ...pkg.name.split("/")), 1);

		const manifestPath = join(packageDirectory, "package.json");
		const bundledManifests = bundled.map((pkg) =>
			JSON.parse(readFileSync(join(packageDirectory, "node_modules", ...pkg.name.split("/"), "package.json"), "utf8")),
		);
		const manifest = mergeBundledManifest(JSON.parse(readFileSync(manifestPath, "utf8")), bundledManifests);
		writeFileSync(manifestPath, `${JSON.stringify(manifest, null, "\t")}\n`);

		const output = resolve(outDir);
		mkdirSync(output, { recursive: true });
		const parsed = JSON.parse(
			execNpmSync(["pack", "--ignore-scripts", "--json", "--pack-destination", output], {
				cwd: packageDirectory,
				encoding: "utf8",
				stdio: ["inherit", "pipe", "inherit"],
			}),
		);
		// Depending on its version, npm prints an array of results or an object keyed by package name.
		const packed = Array.isArray(parsed) ? (parsed.length === 1 ? parsed[0] : undefined) : parsed?.[codingAgentName];
		if (packed?.name !== codingAgentName || typeof packed.filename !== "string") {
			throw new Error("npm pack returned an unexpected result for the release tarball");
		}
		const tarballPath = join(output, releaseAssetName);
		renameSync(join(output, packed.filename), tarballPath);
		console.log(`Release tarball: ${tarballPath} (${packed.bundled.length} bundled packages, ${packed.size} bytes)`);
		return tarballPath;
	} finally {
		rmSync(stage, { force: true, recursive: true });
	}
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	const { values } = parseArgs({ options: { out: { type: "string" }, "skip-build": { type: "boolean", default: false } } });
	if (!values.out) throw new Error("Usage: node scripts/github-release-tarball.mjs --out <dir> [--skip-build]");
	const artifactSet = produceArtifactSet({ build: !values["skip-build"], repoRoot: process.cwd() });
	try {
		buildGithubReleaseTarball({ artifactSet, outDir: values.out });
	} finally {
		rmSync(artifactSet.artifactDirectory, { force: true, recursive: true });
	}
}
