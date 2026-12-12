// A frozen copy of the built-in model catalog for tests. Tests that need "a model of this provider" read it here so a
// catalog refresh (which adds, removes and reprices models) cannot break them. Tests that verify what the live catalog
// contains read the live catalog instead (`../src/providers/all.ts`) and check rules, not model IDs. A test that needs
// a model the snapshot lacks gets it by copying that provider's file from `../src/providers/data/` over its file in
// `./fixtures/catalog/`.
import {
	type ChatModelCatalog,
	type ClassifierModelCatalog,
	flattenChatModelCatalog,
	flattenClassifierModelCatalog,
	flattenImageModelCatalog,
	type ImageModelCatalog,
	type ModelGroups,
} from "../src/model-catalog.ts";
import type { Api, ClassifierApi, ClassifierModel, ImageApi, ImageModel, Model, ProviderId } from "../src/types.ts";
import amazonBedrock from "./fixtures/catalog/amazon-bedrock.json" with { type: "json" };
import antLing from "./fixtures/catalog/ant-ling.json" with { type: "json" };
import anthropic from "./fixtures/catalog/anthropic.json" with { type: "json" };
import azure from "./fixtures/catalog/azure.json" with { type: "json" };
import baseten from "./fixtures/catalog/baseten.json" with { type: "json" };
import cerebras from "./fixtures/catalog/cerebras.json" with { type: "json" };
import cloudflareAiGateway from "./fixtures/catalog/cloudflare-ai-gateway.json" with { type: "json" };
import cloudflareWorkersAi from "./fixtures/catalog/cloudflare-workers-ai.json" with { type: "json" };
import deepseek from "./fixtures/catalog/deepseek.json" with { type: "json" };
import fireworks from "./fixtures/catalog/fireworks.json" with { type: "json" };
import githubCopilot from "./fixtures/catalog/github-copilot.json" with { type: "json" };
import google from "./fixtures/catalog/google.json" with { type: "json" };
import googleVertex from "./fixtures/catalog/google-vertex.json" with { type: "json" };
import groq from "./fixtures/catalog/groq.json" with { type: "json" };
import huggingface from "./fixtures/catalog/huggingface.json" with { type: "json" };
import kimiCoding from "./fixtures/catalog/kimi-coding.json" with { type: "json" };
import meta from "./fixtures/catalog/meta.json" with { type: "json" };
import minimax from "./fixtures/catalog/minimax.json" with { type: "json" };
import minimaxCn from "./fixtures/catalog/minimax-cn.json" with { type: "json" };
import mistral from "./fixtures/catalog/mistral.json" with { type: "json" };
import moonshotai from "./fixtures/catalog/moonshotai.json" with { type: "json" };
import moonshotaiCn from "./fixtures/catalog/moonshotai-cn.json" with { type: "json" };
import nvidia from "./fixtures/catalog/nvidia.json" with { type: "json" };
import openai from "./fixtures/catalog/openai.json" with { type: "json" };
import openaiCodex from "./fixtures/catalog/openai-codex.json" with { type: "json" };
import opencode from "./fixtures/catalog/opencode.json" with { type: "json" };
import opencodeGo from "./fixtures/catalog/opencode-go.json" with { type: "json" };
import openrouter from "./fixtures/catalog/openrouter.json" with { type: "json" };
import qwenTokenPlan from "./fixtures/catalog/qwen-token-plan.json" with { type: "json" };
import qwenTokenPlanCn from "./fixtures/catalog/qwen-token-plan-cn.json" with { type: "json" };
import qwenTokenPlanIndividual from "./fixtures/catalog/qwen-token-plan-individual.json" with { type: "json" };
import qwenTokenPlanIndividualCn from "./fixtures/catalog/qwen-token-plan-individual-cn.json" with { type: "json" };
import radius from "./fixtures/catalog/radius.json" with { type: "json" };
import together from "./fixtures/catalog/together.json" with { type: "json" };
import typesafe from "./fixtures/catalog/typesafe.json" with { type: "json" };
import vercelAiGateway from "./fixtures/catalog/vercel-ai-gateway.json" with { type: "json" };
import xai from "./fixtures/catalog/xai.json" with { type: "json" };
import xiaomi from "./fixtures/catalog/xiaomi.json" with { type: "json" };
import xiaomiTokenPlanAms from "./fixtures/catalog/xiaomi-token-plan-ams.json" with { type: "json" };
import xiaomiTokenPlanCn from "./fixtures/catalog/xiaomi-token-plan-cn.json" with { type: "json" };
import xiaomiTokenPlanSgp from "./fixtures/catalog/xiaomi-token-plan-sgp.json" with { type: "json" };
import zai from "./fixtures/catalog/zai.json" with { type: "json" };
import zaiCodingCn from "./fixtures/catalog/zai-coding-cn.json" with { type: "json" };

function snapshotProvider<const TProvider extends ProviderId, const TGroups extends ModelGroups>(
	provider: TProvider,
	groups: TGroups,
) {
	return {
		chat: flattenChatModelCatalog(provider, groups),
		image: flattenImageModelCatalog(provider, groups),
		classifier: flattenClassifierModelCatalog(provider, groups),
	};
}

// The catalog data types by provider. Naming them keeps the type of `SNAPSHOT` short enough for the compiler to print.
type SnapshotData = {
	"amazon-bedrock": typeof amazonBedrock;
	"ant-ling": typeof antLing;
	anthropic: typeof anthropic;
	azure: typeof azure;
	baseten: typeof baseten;
	cerebras: typeof cerebras;
	"cloudflare-ai-gateway": typeof cloudflareAiGateway;
	"cloudflare-workers-ai": typeof cloudflareWorkersAi;
	deepseek: typeof deepseek;
	fireworks: typeof fireworks;
	"github-copilot": typeof githubCopilot;
	google: typeof google;
	"google-vertex": typeof googleVertex;
	groq: typeof groq;
	huggingface: typeof huggingface;
	"kimi-coding": typeof kimiCoding;
	meta: typeof meta;
	minimax: typeof minimax;
	"minimax-cn": typeof minimaxCn;
	mistral: typeof mistral;
	moonshotai: typeof moonshotai;
	"moonshotai-cn": typeof moonshotaiCn;
	nvidia: typeof nvidia;
	openai: typeof openai;
	"openai-codex": typeof openaiCodex;
	opencode: typeof opencode;
	"opencode-go": typeof opencodeGo;
	openrouter: typeof openrouter;
	"qwen-token-plan": typeof qwenTokenPlan;
	"qwen-token-plan-cn": typeof qwenTokenPlanCn;
	"qwen-token-plan-individual": typeof qwenTokenPlanIndividual;
	"qwen-token-plan-individual-cn": typeof qwenTokenPlanIndividualCn;
	radius: typeof radius;
	together: typeof together;
	typesafe: typeof typesafe;
	"vercel-ai-gateway": typeof vercelAiGateway;
	xai: typeof xai;
	xiaomi: typeof xiaomi;
	"xiaomi-token-plan-ams": typeof xiaomiTokenPlanAms;
	"xiaomi-token-plan-cn": typeof xiaomiTokenPlanCn;
	"xiaomi-token-plan-sgp": typeof xiaomiTokenPlanSgp;
	zai: typeof zai;
	"zai-coding-cn": typeof zaiCodingCn;
};

const SNAPSHOT: {
	readonly [TProvider in keyof SnapshotData]: {
		chat: ChatModelCatalog<SnapshotData[TProvider], TProvider>;
		image: ImageModelCatalog<SnapshotData[TProvider], TProvider>;
		classifier: ClassifierModelCatalog<SnapshotData[TProvider], TProvider>;
	};
} = {
	"amazon-bedrock": snapshotProvider("amazon-bedrock", amazonBedrock),
	"ant-ling": snapshotProvider("ant-ling", antLing),
	anthropic: snapshotProvider("anthropic", anthropic),
	azure: snapshotProvider("azure", azure),
	baseten: snapshotProvider("baseten", baseten),
	cerebras: snapshotProvider("cerebras", cerebras),
	"cloudflare-ai-gateway": snapshotProvider("cloudflare-ai-gateway", cloudflareAiGateway),
	"cloudflare-workers-ai": snapshotProvider("cloudflare-workers-ai", cloudflareWorkersAi),
	deepseek: snapshotProvider("deepseek", deepseek),
	fireworks: snapshotProvider("fireworks", fireworks),
	"github-copilot": snapshotProvider("github-copilot", githubCopilot),
	google: snapshotProvider("google", google),
	"google-vertex": snapshotProvider("google-vertex", googleVertex),
	groq: snapshotProvider("groq", groq),
	huggingface: snapshotProvider("huggingface", huggingface),
	"kimi-coding": snapshotProvider("kimi-coding", kimiCoding),
	meta: snapshotProvider("meta", meta),
	minimax: snapshotProvider("minimax", minimax),
	"minimax-cn": snapshotProvider("minimax-cn", minimaxCn),
	mistral: snapshotProvider("mistral", mistral),
	moonshotai: snapshotProvider("moonshotai", moonshotai),
	"moonshotai-cn": snapshotProvider("moonshotai-cn", moonshotaiCn),
	nvidia: snapshotProvider("nvidia", nvidia),
	openai: snapshotProvider("openai", openai),
	"openai-codex": snapshotProvider("openai-codex", openaiCodex),
	opencode: snapshotProvider("opencode", opencode),
	"opencode-go": snapshotProvider("opencode-go", opencodeGo),
	openrouter: snapshotProvider("openrouter", openrouter),
	"qwen-token-plan": snapshotProvider("qwen-token-plan", qwenTokenPlan),
	"qwen-token-plan-cn": snapshotProvider("qwen-token-plan-cn", qwenTokenPlanCn),
	"qwen-token-plan-individual": snapshotProvider("qwen-token-plan-individual", qwenTokenPlanIndividual),
	"qwen-token-plan-individual-cn": snapshotProvider("qwen-token-plan-individual-cn", qwenTokenPlanIndividualCn),
	radius: snapshotProvider("radius", radius),
	together: snapshotProvider("together", together),
	typesafe: snapshotProvider("typesafe", typesafe),
	"vercel-ai-gateway": snapshotProvider("vercel-ai-gateway", vercelAiGateway),
	xai: snapshotProvider("xai", xai),
	xiaomi: snapshotProvider("xiaomi", xiaomi),
	"xiaomi-token-plan-ams": snapshotProvider("xiaomi-token-plan-ams", xiaomiTokenPlanAms),
	"xiaomi-token-plan-cn": snapshotProvider("xiaomi-token-plan-cn", xiaomiTokenPlanCn),
	"xiaomi-token-plan-sgp": snapshotProvider("xiaomi-token-plan-sgp", xiaomiTokenPlanSgp),
	zai: snapshotProvider("zai", zai),
	"zai-coding-cn": snapshotProvider("zai-coding-cn", zaiCodingCn),
};

type SnapshotProvider = keyof typeof SNAPSHOT;
/** API id of a catalog entry; the getters return `Model<Api>` shapes, not literal entry types. */
type CatalogApi<TEntry> = TEntry extends { api: infer TApi extends string } ? TApi : never;

type ChatCatalog<TProvider extends SnapshotProvider> = (typeof SNAPSHOT)[TProvider]["chat"];
type ImageCatalog<TProvider extends SnapshotProvider> = (typeof SNAPSHOT)[TProvider]["image"];
type ClassifierCatalog<TProvider extends SnapshotProvider> = (typeof SNAPSHOT)[TProvider]["classifier"];

/** Typed read of one chat model of the frozen catalog. */
export function getBuiltinModel<TProvider extends SnapshotProvider, TModelId extends keyof ChatCatalog<TProvider>>(
	provider: TProvider,
	modelId: TModelId,
): Model<CatalogApi<ChatCatalog<TProvider>[TModelId]>> {
	return (SNAPSHOT[provider].chat as Record<string, Model<Api>>)[modelId as string] as Model<
		CatalogApi<ChatCatalog<TProvider>[TModelId]>
	>;
}

/** Typed read of one image model of the frozen catalog. */
export function getBuiltinImageModel<
	TProvider extends SnapshotProvider,
	TModelId extends keyof ImageCatalog<TProvider>,
>(provider: TProvider, modelId: TModelId): ImageModel<CatalogApi<ImageCatalog<TProvider>[TModelId]>> {
	return (SNAPSHOT[provider].image as Record<string, ImageModel<ImageApi>>)[modelId as string] as ImageModel<
		CatalogApi<ImageCatalog<TProvider>[TModelId]>
	>;
}

/** Typed read of one classifier model of the frozen catalog. */
export function getBuiltinClassifierModel<
	TProvider extends SnapshotProvider,
	TModelId extends keyof ClassifierCatalog<TProvider>,
>(provider: TProvider, modelId: TModelId): ClassifierModel<CatalogApi<ClassifierCatalog<TProvider>[TModelId]>> {
	return (SNAPSHOT[provider].classifier as Record<string, ClassifierModel<ClassifierApi>>)[
		modelId as string
	] as ClassifierModel<CatalogApi<ClassifierCatalog<TProvider>[TModelId]>>;
}

/** Same read under the name `compat.ts` exports. */
export const getModel = getBuiltinModel;

/** All chat models of one provider in the frozen catalog. */
export function getBuiltinModels<TProvider extends SnapshotProvider>(
	provider: TProvider,
): Model<CatalogApi<ChatCatalog<TProvider>[keyof ChatCatalog<TProvider>]>>[] {
	return Object.values(SNAPSHOT[provider].chat) as Model<
		CatalogApi<ChatCatalog<TProvider>[keyof ChatCatalog<TProvider>]>
	>[];
}

/** Same read under the name `compat.ts` exports. */
export const getModels = getBuiltinModels;
