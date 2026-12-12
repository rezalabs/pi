import assert from "node:assert/strict";
import test from "node:test";
import { findNonLfFiles } from "./check-line-endings.mjs";

test("accepts files stored with LF, binary files, and empty files", () => {
	const output = [
		"i/lf    w/lf    attr/text=auto eol=lf   \tsrc/a.ts",
		"i/lf    w/crlf  attr/text=auto eol=lf   \tsrc/checked-out-with-crlf-on-windows.ts",
		"i/-text w/-text attr/-text              \tlogo.png",
		"i/none  w/none  attr/text=auto eol=lf   \tempty.txt",
	].join("\n");

	assert.deepEqual(findNonLfFiles(output), []);
});

test("reports files stored with CRLF or mixed endings, naming the path", () => {
	const output = [
		"i/lf    w/lf    attr/text=auto eol=lf   \tok.ts",
		"i/crlf  w/crlf  attr/text=auto eol=lf   \tscripts/windows.ts",
		"i/mixed w/mixed attr/text=auto eol=lf   \tnotes.md",
	].join("\n");

	assert.deepEqual(findNonLfFiles(output), [
		{ indexEol: "i/crlf", path: "scripts/windows.ts" },
		{ indexEol: "i/mixed", path: "notes.md" },
	]);
});

test("keeps a path that contains spaces whole", () => {
	assert.deepEqual(findNonLfFiles("i/crlf  w/crlf  attr/text=auto eol=lf   \tdocs/my file.md"), [
		{ indexEol: "i/crlf", path: "docs/my file.md" },
	]);
});
