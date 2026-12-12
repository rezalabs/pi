import assert from "node:assert/strict";
import test from "node:test";
import { checkCommitMessage } from "./check-commit-messages.mjs";

const conforming = [
	"fix(cli): reject expired refresh tokens",
	"feat: add a status line",
	"chore(release): bump version to 1.7.3",
	"feat(config)!: read settings from rezalabs.toml",
	"ci: quote the fdfind path in the system dependencies step",
	"fix(release): make the release commit follow the commit convention\n\nThe script wrote the wrong header.\n\n- Make one release commit.\n- Tag it without a message.",
	"fix(parser): handle empty input\n\nThe report is at\nhttps://example.com/a/very/long/path/that/cannot/be/wrapped/because/it/is/one/single/token/ok",
];

for (const message of conforming) {
	test(`accepts "${message.split("\n")[0]}"`, () => {
		assert.deepEqual(checkCommitMessage(message), []);
	});
}

// The two messages the upstream release script wrote, which broke the convention.
test('rejects "Release v1.7.2"', () => {
	assert.equal(checkCommitMessage("Release v1.7.2").length, 1);
});

test('rejects "Add [Unreleased] section for next cycle"', () => {
	assert.equal(checkCommitMessage("Add [Unreleased] section for next cycle").length, 1);
});

const nonconforming = [
	["an unknown type", "update: change the thing"],
	["a capitalized description", "fix: Handle empty input"],
	["a period at the end", "fix: handle empty input."],
	["a missing space after the colon", "fix:handle empty input"],
	["an uppercase scope", "fix(CLI): handle empty input"],
	["a type in capitals", "Fix: handle empty input"],
	["git's generated revert header", 'Revert "fix: handle empty input"'],
	["an empty message", ""],
];

for (const [name, message] of nonconforming) {
	test(`rejects ${name}`, () => {
		assert.ok(checkCommitMessage(message).length > 0);
	});
}

test("rejects a header longer than 72 characters", () => {
	const header = `fix(cli): ${"a".repeat(70)}`;
	assert.ok(checkCommitMessage(header).some((problem) => problem.includes("characters; the limit is 72")));
});

test("rejects a body that follows the header without a blank line", () => {
	assert.ok(checkCommitMessage("fix: handle empty input\nbody starts too early").some((p) => p.includes("blank")));
});

test("rejects a body line longer than 72 characters unless it is a single token", () => {
	const long = `${"word ".repeat(20)}end`;
	assert.equal(checkCommitMessage(`fix: handle empty input\n\n${long}`).length, 1);
});

test("rejects a Co-authored-by trailer", () => {
	const message = "fix: handle empty input\n\nCo-authored-by: Someone <someone@example.com>";
	assert.ok(checkCommitMessage(message).some((problem) => problem.includes("Co-authored-by")));
});

test("rejects autosquash markers in pushed history but allows them while rewording", () => {
	for (const marker of ["fixup! fix: handle empty input", "squash! abc123", "amend! 0123456789abcdef"]) {
		assert.equal(checkCommitMessage(marker).length, 1, marker);
		assert.deepEqual(checkCommitMessage(marker, { allowAutosquash: true }), [], marker);
	}
});

test("reads a CRLF message and ignores trailing blank lines", () => {
	assert.deepEqual(checkCommitMessage("fix: handle empty input\r\n\r\nbody text\r\n\r\n"), []);
});
