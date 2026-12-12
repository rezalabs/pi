#!/usr/bin/env node
/**
 * Fails when a tracked text file is stored with CRLF or mixed line endings. `.gitattributes` normalizes text to
 * LF, so a file that is not LF in the index slipped in without the rule, and every line of it would show as
 * changed on the next machine. The working tree is not checked: a Windows checkout with core.autocrlf has CRLF
 * there by design.
 */

import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

/**
 * Parses `git ls-files --eol` and returns the files whose indexed content is not LF.
 * Each line reads `i/<eol> w/<eol> attr/<attributes>\t<path>`; binary files report `i/-text` and empty ones
 * `i/none`, neither of which has line endings to check.
 */
export function findNonLfFiles(output) {
	return output
		.split("\n")
		.filter(Boolean)
		.map((line) => {
			const [info, path] = line.split("\t");
			return { indexEol: info.trim().split(/\s+/)[0], path };
		})
		.filter(({ indexEol }) => indexEol !== "i/lf" && indexEol !== "i/-text" && indexEol !== "i/none");
}

function main() {
	const output = execFileSync("git", ["ls-files", "--eol"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
	const offenders = findNonLfFiles(output);
	if (offenders.length > 0) {
		for (const { indexEol, path } of offenders) console.error(`${path}: stored with ${indexEol.slice(2)}`);
		console.error(`\n${offenders.length} tracked file${offenders.length === 1 ? "" : "s"} not stored with LF. Run "git add --renormalize <path>".`);
		process.exit(1);
	}
	console.log("All tracked text files are stored with LF.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	main();
}
