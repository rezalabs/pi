#!/usr/bin/env node
/**
 * Checks commit messages against the Conventional Commits form this repository uses:
 * `<type>(<scope>)!: <description>`, a header of at most 72 characters, a blank line before the body, body
 * lines of at most 72 characters, and no `Co-authored-by` trailer.
 *
 * Usage:
 *   node scripts/check-commit-messages.mjs                       unpushed commits (not on any remote)
 *   node scripts/check-commit-messages.mjs --range <git range>   the commits of a range, e.g. origin/main..HEAD
 *   node scripts/check-commit-messages.mjs --base <sha> --head <sha>   CI: the commits a push or PR adds
 *   node scripts/check-commit-messages.mjs --message-file <file> the commit-msg hook
 *   node scripts/check-commit-messages.mjs --pre-push            the pre-push hook (reads refs from stdin)
 */

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const TYPES = ["build", "chore", "ci", "docs", "feat", "fix", "perf", "refactor", "revert", "style", "test"];
const HEADER_RE = new RegExp(`^(${TYPES.join("|")})(\\([a-z0-9]+(-[a-z0-9]+)*\\))?!?: [a-z].*[^.]$`);
const AUTOSQUASH_RE = /^(fixup|squash|amend)! /;
const CO_AUTHOR_RE = /^co-authored-by:/im;
const MAX_LINE_LENGTH = 72;
const ZERO_SHA = /^0+$/;

/**
 * Returns the problems of one commit message, empty when it conforms.
 *
 * `allowAutosquash` lets the `fixup!`, `squash!` and `amend!` markers through: a developer creates them while
 * rewording, and `git rebase --autosquash` folds them away before anything is pushed. Pushed history never
 * holds one, so the range checks leave it off.
 */
export function checkCommitMessage(message, { allowAutosquash = false } = {}) {
	const lines = message.replaceAll("\r\n", "\n").replace(/\n+$/, "").split("\n");
	const header = lines[0] ?? "";
	const problems = [];

	if (AUTOSQUASH_RE.test(header)) {
		if (!allowAutosquash) {
			problems.push(`"${header.split(" ")[0]}" commits must be folded into their target before they are pushed`);
		}
		return problems;
	}

	if (!HEADER_RE.test(header)) {
		problems.push(
			`the header "${header}" must read "<type>(<scope>)!: <description>" with a type of ${TYPES.join(", ")}, ` +
				"a lowercase description, and no period at the end",
		);
	}
	if (header.length > MAX_LINE_LENGTH) {
		problems.push(`the header is ${header.length} characters; the limit is ${MAX_LINE_LENGTH}`);
	}
	if (lines.length > 1 && lines[1] !== "") {
		problems.push("the line after the header must be blank");
	}
	for (const line of lines.slice(2)) {
		// A line without whitespace is a URL or a path, which cannot be broken.
		if (line.length > MAX_LINE_LENGTH && /\s/.test(line.trim())) {
			problems.push(`a body line is ${line.length} characters; the limit is ${MAX_LINE_LENGTH}: "${line.slice(0, 40)}..."`);
		}
	}
	if (CO_AUTHOR_RE.test(message)) {
		problems.push("a Co-authored-by trailer is not allowed: every commit has one author");
	}
	return problems;
}

function git(args) {
	return execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
}

function objectExists(sha) {
	try {
		execFileSync("git", ["cat-file", "-e", `${sha}^{commit}`], { stdio: "ignore" });
		return true;
	} catch {
		return false;
	}
}

/** The commits of `git log <args>` with their full message, merge commits left out. */
function readCommits(args) {
	const output = git(["log", "--no-merges", "--format=%H%x1f%B%x1e", ...args]);
	return output
		.split("\x1e")
		.map((entry) => entry.replace(/^\n/, ""))
		.filter((entry) => entry.length > 0)
		.map((entry) => {
			const [sha, message] = entry.split("\x1f");
			return { sha, message };
		});
}

function checkCommits(commits) {
	let failed = 0;
	for (const { sha, message } of commits) {
		const problems = checkCommitMessage(message);
		if (problems.length === 0) continue;
		failed++;
		console.error(`${sha.slice(0, 9)} ${message.split("\n")[0]}`);
		for (const problem of problems) console.error(`  - ${problem}`);
	}
	if (failed > 0) {
		console.error(`\n${failed} commit message${failed === 1 ? "" : "s"} break the commit convention.`);
		process.exit(1);
	}
	console.log(`Checked ${commits.length} commit message${commits.length === 1 ? "" : "s"}: all conform.`);
}

/** The commits a push or pull request adds. An unknown base, such as after a force push, checks the head alone. */
function commitsBetween(base, head) {
	if (!base || ZERO_SHA.test(base) || !objectExists(base)) {
		return readCommits(["-1", head]);
	}
	return readCommits([`${base}..${head}`]);
}

function runPrePush() {
	const commits = new Map();
	for (const line of readFileSync(0, "utf8").split("\n").filter(Boolean)) {
		const [localRef, localSha, , remoteSha] = line.split(" ");
		// Deleting a ref or pushing a tag adds no commit messages to review.
		if (ZERO_SHA.test(localSha) || localRef.startsWith("refs/tags/")) continue;
		const pushed =
			ZERO_SHA.test(remoteSha) || !objectExists(remoteSha)
				? readCommits([localSha, "--not", "--remotes"])
				: readCommits([`${remoteSha}..${localSha}`]);
		for (const commit of pushed) commits.set(commit.sha, commit);
	}
	checkCommits([...commits.values()]);
}

function runMessageFile(path) {
	// Git strips comment lines from the message it records, so they are not part of what is checked.
	const message = readFileSync(path, "utf8")
		.split("\n")
		.filter((line) => !line.startsWith("#"))
		.join("\n");
	// A merge message is written by git, not by the committer.
	if (/^Merge /.test(message)) return;
	const problems = checkCommitMessage(message, { allowAutosquash: true });
	if (problems.length === 0) return;
	console.error("The commit message breaks the commit convention:");
	for (const problem of problems) console.error(`  - ${problem}`);
	console.error('\nExample: "fix(cli): reject expired refresh tokens". See the commit-and-changelog standard.');
	process.exit(1);
}

function option(args, name) {
	const index = args.indexOf(name);
	return index === -1 ? undefined : args[index + 1];
}

function main(args) {
	const messageFile = option(args, "--message-file");
	if (messageFile) return runMessageFile(messageFile);
	if (args.includes("--pre-push")) return runPrePush();
	const range = option(args, "--range");
	if (range) return checkCommits(readCommits([range]));
	if (args.includes("--head")) return checkCommits(commitsBetween(option(args, "--base"), option(args, "--head")));
	return checkCommits(readCommits(["HEAD", "--not", "--remotes"]));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	main(process.argv.slice(2));
}
