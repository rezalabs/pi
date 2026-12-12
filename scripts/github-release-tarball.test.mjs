import assert from "node:assert/strict";
import test from "node:test";
import { mergeBundledManifest } from "./github-release-tarball.mjs";

const root = {
	name: "@rezalabs/pi",
	version: "1.0.0",
	dependencies: { "@rezalabs/pi-ai": "1.0.0", "@rezalabs/pi-tui": "1.0.0", chalk: "6.0.0" },
};
const ai = { name: "@rezalabs/pi-ai", dependencies: { "@rezalabs/pi-schema": "1.0.0", openai: "7.0.0", chalk: "6.0.0" } };
const tui = { name: "@rezalabs/pi-tui", dependencies: { "get-east-asian-width": "1.4.0" } };
const schema = { name: "@rezalabs/pi-schema" };

test("bundles the workspace dependencies and installs their third-party dependencies", () => {
	const merged = mergeBundledManifest(root, [ai, tui, schema]);

	assert.deepEqual(merged.bundleDependencies, ["@rezalabs/pi-ai", "@rezalabs/pi-tui"]);
	assert.deepEqual(merged.dependencies, {
		"@rezalabs/pi-ai": "1.0.0",
		"@rezalabs/pi-tui": "1.0.0",
		chalk: "6.0.0",
		"get-east-asian-width": "1.4.0",
		openai: "7.0.0",
	});
	assert.equal(merged.version, "1.0.0");
});

test("rejects two bundled packages that need different versions of one dependency", () => {
	const conflicting = { name: "@rezalabs/pi-tui", dependencies: { chalk: "5.0.0" } };

	assert.throws(() => mergeBundledManifest(root, [ai, conflicting, schema]), /needs chalk@5\.0\.0.*chalk@6\.0\.0/);
});
