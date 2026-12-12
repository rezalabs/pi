import assert from "node:assert/strict";
import test from "node:test";
import { stampChangelogForRelease } from "./release-changelog.mjs";

test("dates the unreleased entries and keeps an empty [Unreleased] heading above them", () => {
	const changelog = "# Changelog\n\n## [Unreleased]\n\n### Fixed\n\n- Fixed a bug\n\n## [1.0.0] - 2026-01-01\n";

	assert.equal(
		stampChangelogForRelease(changelog, "1.0.1", "2026-02-02"),
		"# Changelog\n\n## [Unreleased]\n\n## [1.0.1] - 2026-02-02\n\n### Fixed\n\n- Fixed a bug\n\n## [1.0.0] - 2026-01-01\n",
	);
});

// A Windows checkout with core.autocrlf has CRLF in the working tree; the release must not mix line endings.
test("writes the new heading with the CRLF line endings of the file", () => {
	const changelog = "# Changelog\r\n\r\n## [Unreleased]\r\n\r\n### Fixed\r\n\r\n- Fixed a bug\r\n";

	const stamped = stampChangelogForRelease(changelog, "1.0.1", "2026-02-02");

	assert.equal(
		stamped,
		"# Changelog\r\n\r\n## [Unreleased]\r\n\r\n## [1.0.1] - 2026-02-02\r\n\r\n### Fixed\r\n\r\n- Fixed a bug\r\n",
	);
	assert.equal(stamped.replaceAll("\r\n", "").includes("\n"), false);
});

test("stamps an empty [Unreleased] section too", () => {
	assert.equal(
		stampChangelogForRelease("# Changelog\n\n## [Unreleased]\n\n## [1.0.0] - 2026-01-01\n", "1.0.1", "2026-02-02"),
		"# Changelog\n\n## [Unreleased]\n\n## [1.0.1] - 2026-02-02\n\n## [1.0.0] - 2026-01-01\n",
	);
});

test("returns undefined when the changelog has no [Unreleased] heading", () => {
	assert.equal(stampChangelogForRelease("# Changelog\n\n## [1.0.0] - 2026-01-01\n", "1.0.1", "2026-02-02"), undefined);
});
