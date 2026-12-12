import assert from "node:assert/strict";
import test from "node:test";
import { checkChangelog } from "./check-changelogs.mjs";

const valid =
	"# Changelog\n\n## [Unreleased]\n\n### Added\n\n- Added a thing\n\n### Fixed\n\n- Fixed a thing\n\n## [1.0.1] - 2026-02-02\n\n## [1.0.0] - 2026-01-01\n";

test("accepts a well-formed changelog", () => {
	assert.deepEqual(checkChangelog(valid), []);
});

test("accepts an empty [Unreleased] section and CRLF line endings", () => {
	assert.deepEqual(checkChangelog("# Changelog\r\n\r\n## [Unreleased]\r\n\r\n## [1.0.0] - 2026-01-01\r\n"), []);
});

// The release script once dropped the heading from six changelogs without failing.
test("rejects a changelog whose first section is a release, not [Unreleased]", () => {
	const problems = checkChangelog("# Changelog\n\n## [1.7.2] - 2026-12-12\n\n## [1.7.1] - 2026-12-11\n");
	assert.equal(problems.length, 1);
	assert.match(problems[0], /first section must be "## \[Unreleased\]"/);
});

test("rejects a missing title", () => {
	assert.ok(checkChangelog("## [Unreleased]\n").some((problem) => problem.includes("# Changelog")));
});

test("rejects a malformed release heading", () => {
	assert.ok(checkChangelog("# Changelog\n\n## [Unreleased]\n\n## 1.0.0\n").some((p) => p.includes("YYYY-MM-DD")));
	assert.ok(
		checkChangelog("# Changelog\n\n## [Unreleased]\n\n## [1.0.0] - 2026-1-1\n").some((p) => p.includes("YYYY-MM-DD")),
	);
});

test("rejects releases that are not newest first", () => {
	const problems = checkChangelog(
		"# Changelog\n\n## [Unreleased]\n\n## [1.0.0] - 2026-01-01\n\n## [1.0.1] - 2026-02-02\n",
	);
	assert.equal(problems.length, 1);
	assert.match(problems[0], /must be older/);
});

test("rejects a category outside the documented list, a repeat, and a wrong order", () => {
	const unknown = checkChangelog("# Changelog\n\n## [Unreleased]\n\n### Misc\n\n- x\n");
	assert.match(unknown[0], /is not one of/);

	const repeated = checkChangelog("# Changelog\n\n## [Unreleased]\n\n### Added\n\n### Added\n");
	assert.match(repeated[0], /appears twice/);

	const outOfOrder = checkChangelog("# Changelog\n\n## [Unreleased]\n\n### Fixed\n\n### Added\n");
	assert.match(outOfOrder[0], /out of order/);
});

test("does not check the categories of released sections, which are immutable", () => {
	assert.deepEqual(
		checkChangelog("# Changelog\n\n## [Unreleased]\n\n## [1.0.0] - 2026-01-01\n\n### New Features\n\n### Misc\n"),
		[],
	);
});
