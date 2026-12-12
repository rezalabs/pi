import assert from "node:assert/strict";
import test from "node:test";
import { shellScriptsFrom } from "./check-linters.mjs";

test("selects the .sh files and the husky hooks", () => {
	const paths = [
		"README.md",
		"test.sh",
		"scripts/build-binaries.sh",
		"packages/tui/native/linux/build.sh",
		".husky/pre-commit",
		".husky/commit-msg",
		".husky/_/husky.sh",
		"scripts/release.mjs",
		"package.json",
	];

	assert.deepEqual(shellScriptsFrom(paths), [
		"test.sh",
		"scripts/build-binaries.sh",
		"packages/tui/native/linux/build.sh",
		".husky/pre-commit",
		".husky/commit-msg",
	]);
});
