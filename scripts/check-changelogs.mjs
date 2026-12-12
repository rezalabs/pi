#!/usr/bin/env node
/**
 * Checks the structure of the CHANGELOG.md of every published package, so a release cannot lose its
 * `## [Unreleased]` heading or ship a section nobody can read:
 *
 * - the file starts with `# Changelog` and a blank line,
 * - the first section is `## [Unreleased]`, which appears once,
 * - every other section is `## [x.y.z] - YYYY-MM-DD`, newest first,
 * - the `###` headings of `## [Unreleased]` are the allowed categories, once each, in the documented order.
 *
 * Released sections are immutable (see check-released-changelogs.mjs), so only their headings are checked.
 */

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { getPublicWorkspacePackages } from "./release-packages.mjs";

const CATEGORIES = ["Breaking Changes", "Added", "Changed", "Fixed", "Removed"];
const RELEASE_HEADING_RE = /^## \[(\d+)\.(\d+)\.(\d+)\] - \d{4}-\d{2}-\d{2}$/;

function compareVersions(a, b) {
	for (let i = 0; i < 3; i++) {
		if (a[i] !== b[i]) return a[i] - b[i];
	}
	return 0;
}

/** Returns the structural problems of one changelog, empty when it is well formed. */
export function checkChangelog(content) {
	const lines = content.replaceAll("\r\n", "\n").split("\n");
	const problems = [];

	if (lines[0] !== "# Changelog" || lines[1] !== "") {
		problems.push('the file must start with "# Changelog" and a blank line');
	}

	const sections = lines
		.map((line, index) => ({ line, index }))
		.filter(({ line }) => line.startsWith("## "));

	if (sections[0]?.line !== "## [Unreleased]") {
		problems.push('the first section must be "## [Unreleased]", even when it has no entries');
	}

	let previous;
	for (const { line, index } of sections.slice(sections[0]?.line === "## [Unreleased]" ? 1 : 0)) {
		const match = RELEASE_HEADING_RE.exec(line);
		if (!match) {
			problems.push(`line ${index + 1}: "${line}" must read "## [x.y.z] - YYYY-MM-DD"`);
			continue;
		}
		const version = match.slice(1, 4).map(Number);
		if (previous && compareVersions(version, previous) >= 0) {
			problems.push(`line ${index + 1}: ${version.join(".")} must be older than the section above it`);
		}
		previous = version;
	}

	if (sections[0]?.line === "## [Unreleased]") {
		const end = sections[1]?.index ?? lines.length;
		let lastCategory = -1;
		const seen = new Set();
		for (let i = sections[0].index + 1; i < end; i++) {
			if (!lines[i].startsWith("### ")) continue;
			const category = lines[i].slice(4);
			const position = CATEGORIES.indexOf(category);
			if (position === -1) {
				problems.push(`line ${i + 1}: "${lines[i]}" is not one of ${CATEGORIES.join(", ")}`);
			} else if (seen.has(category)) {
				problems.push(`line ${i + 1}: "${lines[i]}" appears twice in [Unreleased]`);
			} else if (position < lastCategory) {
				problems.push(`line ${i + 1}: "${lines[i]}" is out of order; use ${CATEGORIES.join(", ")}`);
			}
			seen.add(category);
			lastCategory = Math.max(lastCategory, position);
		}
	}

	return problems;
}

function main() {
	let failed = 0;
	for (const { directory } of getPublicWorkspacePackages()) {
		const path = join(directory, "CHANGELOG.md");
		if (!existsSync(path)) {
			console.error(`${path}: a published package needs a CHANGELOG.md`);
			failed++;
			continue;
		}
		for (const problem of checkChangelog(readFileSync(path, "utf8"))) {
			console.error(`${path}: ${problem}`);
			failed++;
		}
	}
	if (failed > 0) process.exit(1);
	console.log("Changelog structure is valid.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	main();
}
