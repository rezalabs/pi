// The host packages of p2's facets: the modules a facet shares with its host as instances, by specifier. Apart from
// plugins.ts (the server's plugin component, which builds with esbuild) so the worker entry imports only these: a
// worker loads neither esbuild nor the server's API.
import * as piAi from "@rezalabs/pi-ai";
import * as anthropicMessages from "@rezalabs/pi-ai/api/anthropic-messages.lazy";
import * as googleGenerativeAi from "@rezalabs/pi-ai/api/google-generative-ai.lazy";
import * as openaiCompletions from "@rezalabs/pi-ai/api/openai-completions.lazy";
import * as openaiResponses from "@rezalabs/pi-ai/api/openai-responses.lazy";
import * as piAiModels from "@rezalabs/pi-ai/models";
import * as allProviders from "@rezalabs/pi-ai/providers/all";
import * as fauxProvider from "@rezalabs/pi-ai/providers/faux";
import * as radiusProvider from "@rezalabs/pi-ai/providers/radius";
import * as radiusConfig from "@rezalabs/pi-ai/providers/radius-config";
import * as piCodemode from "@rezalabs/pi-codemode";
import * as piDurable from "@rezalabs/pi-durable";
import * as durableCodemode from "@rezalabs/pi-durable/codemode";
import * as durableEnv from "@rezalabs/pi-durable/env";
import * as durableEnvNode from "@rezalabs/pi-durable/env/node";
import * as durableImagesFit from "@rezalabs/pi-durable/images/fit";
import * as durableToolSearch from "@rezalabs/pi-durable/tool-search";
import * as durableTools from "@rezalabs/pi-durable/tools";
import * as piEnv from "@rezalabs/pi-env";
import * as piMcp from "@rezalabs/pi-mcp";
import * as piMcpOauth from "@rezalabs/pi-mcp/oauth";
import * as piSchema from "@rezalabs/pi-schema";
import * as schemaFormats from "@rezalabs/pi-schema/formats";
import * as piTui from "@rezalabs/pi-tui";
import * as ws from "ws";
import * as yaml from "yaml";
import * as api from "../api/v1/index.ts";
import * as apiNode from "../api/v1/node.ts";
import * as apiWorker from "../api/v1/worker.ts";

/** The packages a facet shares with its host as instances (never bundled into a plugin's script), by specifier. */
export const SHARED_PACKAGES = {
	"@rezalabs/pi-ai": piAi,
	"@rezalabs/pi-ai/api/anthropic-messages.lazy": anthropicMessages,
	"@rezalabs/pi-ai/api/google-generative-ai.lazy": googleGenerativeAi,
	"@rezalabs/pi-ai/api/openai-completions.lazy": openaiCompletions,
	"@rezalabs/pi-ai/api/openai-responses.lazy": openaiResponses,
	"@rezalabs/pi-ai/models": piAiModels,
	"@rezalabs/pi-ai/providers/all": allProviders,
	"@rezalabs/pi-ai/providers/faux": fauxProvider,
	"@rezalabs/pi-ai/providers/radius": radiusProvider,
	"@rezalabs/pi-ai/providers/radius-config": radiusConfig,
	"@rezalabs/pi-codemode": piCodemode,
	"@rezalabs/pi-durable": piDurable,
	"@rezalabs/pi-durable/codemode": durableCodemode,
	"@rezalabs/pi-durable/env": durableEnv,
	"@rezalabs/pi-durable/env/node": durableEnvNode,
	"@rezalabs/pi-durable/tool-search": durableToolSearch,
	"@rezalabs/pi-durable/tools": durableTools,
	"@rezalabs/pi-env": piEnv,
	"@rezalabs/pi-mcp": piMcp,
	"@rezalabs/pi-mcp/oauth": piMcpOauth,
	"@rezalabs/pi-schema": piSchema,
	"@rezalabs/pi-schema/formats": schemaFormats,
	ws,
	yaml,
};

/**
 * The host packages of worker facets (pi-tui too: file completion ranks as pi-tui's autocomplete does; Durable's image
 * fitting, with the worker's processor `WorkerParts.images`).
 */
export const WORKER_PACKAGES = {
	"@p2/app/v1": api,
	"@p2/app/v1/node": apiNode,
	"@p2/app/v1/worker": apiWorker,
	"@rezalabs/pi-durable/images/fit": durableImagesFit,
	"@rezalabs/pi-tui": piTui,
	...SHARED_PACKAGES,
};
