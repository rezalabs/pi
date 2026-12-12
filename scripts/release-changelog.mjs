/**
 * Dates a changelog's `## [Unreleased]` entries as `## [version] - date` and keeps an empty `## [Unreleased]`
 * heading above them, so the release commit also opens the next cycle. A Windows checkout with core.autocrlf
 * has CRLF in the working tree, so the blank line is written with the file's own line ending.
 *
 * Returns undefined when the changelog has no `## [Unreleased]` heading.
 */
export function stampChangelogForRelease(content, version, date) {
	if (!content.includes("## [Unreleased]")) {
		return undefined;
	}
	const eol = content.includes("\r\n") ? "\r\n" : "\n";
	return content.replace("## [Unreleased]", `## [Unreleased]${eol}${eol}## [${version}] - ${date}`);
}
