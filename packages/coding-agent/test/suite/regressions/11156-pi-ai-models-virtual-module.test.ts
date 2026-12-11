import { describe, expect, it } from "vitest";
import { VIRTUAL_MODULES } from "../../../src/core/extensions/virtual-modules.ts";

// Regression test for #11156: extensions importing @rezalabs/pi-ai/models
// (e.g. for clampThinkingLevel) failed with "Cannot find module" in embedded
// runtimes because the subpath was missing from the virtual module map.
describe("pi-ai/models virtual module", () => {
	it("exposes the pi-ai /models entrypoint to extensions", () => {
		const models = VIRTUAL_MODULES["@rezalabs/pi-ai/models"] as { clampThinkingLevel?: unknown } | undefined;
		expect(models).toBeDefined();
		expect(typeof models?.clampThinkingLevel).toBe("function");
	});

	it.each(["@earendil-works", "@mariozechner"])("exposes the same module under the %s scope", (scope) => {
		expect(VIRTUAL_MODULES[`${scope}/pi-ai/models`]).toBe(VIRTUAL_MODULES["@rezalabs/pi-ai/models"]);
	});
});
