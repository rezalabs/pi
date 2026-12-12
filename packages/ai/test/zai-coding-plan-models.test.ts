import { describe, expect, it } from "vitest";
import { getBuiltinModels } from "../src/providers/all.ts";

const CODING_PLAN_PROVIDERS = ["zai", "zai-coding-cn"] as const;

describe("Z.ai Coding Plan catalogs", () => {
	it("send every model through the Z.ai request format", () => {
		for (const provider of CODING_PLAN_PROVIDERS) {
			const models = getBuiltinModels(provider);
			expect(models.length, provider).toBeGreaterThan(0);
			for (const model of models) {
				expect(model, `${provider}/${model.id}`).toMatchObject({
					provider,
					api: "openai-completions",
					compat: { maxTokensField: "max_tokens", thinkingFormat: "zai" },
				});
			}
		}
	});

	it("serves the China catalog from the China Coding Plan endpoint", () => {
		const models = getBuiltinModels("zai-coding-cn");

		expect(models.length).toBeGreaterThan(0);
		for (const model of models) {
			expect(model.baseUrl, model.id).toBe("https://open.bigmodel.cn/api/coding/paas/v4");
		}
	});

	it("uses the same API-equivalent reference cost for a model on both Coding Plan catalogs", () => {
		const global = new Map(getBuiltinModels("zai").map((model) => [model.id, model]));
		const shared = getBuiltinModels("zai-coding-cn").filter((model) => global.has(model.id));

		expect(shared.length).toBeGreaterThan(0);
		for (const model of shared) expect(model.cost, model.id).toEqual(global.get(model.id)?.cost);
	});

	it("keeps zero costs for highspeed models, which have no matching API price", () => {
		const zeroCost = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
		const highspeed = CODING_PLAN_PROVIDERS.flatMap((provider) =>
			getBuiltinModels(provider).filter((model) => model.id.endsWith("-highspeed")),
		);

		expect(highspeed.length).toBeGreaterThan(0);
		for (const model of highspeed) expect(model.cost, `${model.provider}/${model.id}`).toEqual(zeroCost);
	});
});
