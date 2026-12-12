#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { installConsumer, packageConsumerDirectoryName, smokeTestNpmConsumer } from "./local-package-install.mjs";
import { produceArtifactSet } from "./package-artifacts.mjs";
import { codingAgentName, isolatedEnvironment, smokeTestCodingAgent } from "./coding-agent-smoke.mjs";
import { buildGithubReleaseTarball } from "./github-release-tarball.mjs";
import { execNpmSync } from "./npm-command.mjs";

// Extensions import the workspace packages, also under the upstream scope; the CLI must serve all of them.
const extensionProbe = `import * as agentCore from "@rezalabs/pi-agent-core";
import * as piAi from "@rezalabs/pi-ai";
import * as upstreamAi from "@earendil-works/pi-ai";
import * as piTui from "@rezalabs/pi-tui";

export default function probe(): void {
	const counts = [piAi, upstreamAi, agentCore, piTui].map((module) => Object.keys(module).length);
	if (counts.some((count) => count === 0)) throw new Error(\`empty extension import: \${counts.join(", ")}\`);
	console.error("extension probe loaded");
}
`;

// The GitHub release tarball must install with no @rezalabs/* package from a registry and run both the SDK and
// the CLI with extensions.
function checkReleaseTarball(artifactSet, root) {
	const tarballPath = buildGithubReleaseTarball({ artifactSet, outDir: join(root, "release") });
	const directory = join(root, "consumers", "github-release");
	mkdirSync(directory, { recursive: true });
	writeFileSync(join(directory, "package.json"), '{"private":true,"type":"module"}\n');
	execNpmSync(["install", "--ignore-scripts", "--omit=dev", "--no-audit", "--no-fund", tarballPath], {
		cwd: directory,
		stdio: "inherit",
		timeout: 300_000,
	});
	smokeTestCodingAgent(directory);

	const packageDir = join(directory, "node_modules", codingAgentName);
	const manifest = JSON.parse(readFileSync(join(packageDir, "package.json"), "utf8"));
	const probePath = join(directory, "extension-probe.ts");
	writeFileSync(probePath, extensionProbe);
	const home = mkdtempSync(join(tmpdir(), "pi-release-tarball-home-"));
	try {
		const result = spawnSync(
			process.execPath,
			[join(packageDir, manifest.bin.pi), "-ne", "-e", probePath, "--list-models", "no-such-model"],
			{ cwd: directory, encoding: "utf8", env: isolatedEnvironment(home), timeout: 60_000 },
		);
		if (result.status !== 0 || !result.stderr.includes("extension probe loaded")) {
			throw new Error(
				`The release tarball CLI failed to load an extension (exit ${result.status ?? result.signal ?? result.error?.message}):\n${result.stdout ?? ""}${result.stderr ?? ""}`,
			);
		}
	} finally {
		rmSync(home, { force: true, recursive: true });
	}
	console.log("Verified the GitHub release tarball: SDK, CLI, and extension imports.");
}

const root = mkdtempSync(join(tmpdir(), "pi-package-install-"));
try {
	const artifactSet = produceArtifactSet({ build: false, outDir: join(root, "artifacts"), repoRoot: process.cwd() });
	for (const pkg of artifactSet.packages) {
		const directory = join(root, "consumers", packageConsumerDirectoryName(pkg.name));
		installConsumer({ artifactSet, directory, packageNames: [pkg.name] });
		smokeTestNpmConsumer({ artifactSet, directory, packageName: pkg.name });
		if (pkg.name === codingAgentName) smokeTestCodingAgent(directory);
	}
	console.log(`Verified ${artifactSet.packages.length} isolated package consumers.`);
	checkReleaseTarball(artifactSet, root);
} finally {
	rmSync(root, { force: true, recursive: true });
}
