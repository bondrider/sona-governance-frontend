/**
 * invokeLLM — Multi-Provider LLM Engine with Automatic Fallback
 * 
 * V0.2.22: MULTI-PROVIDER FALLBACK CHAIN
 *   Provider 1: OpenAI GPT-4o-mini (fastest, native json_object support)
 *   Provider 2: OpenRouter (Gemini 2.0 Flash via OpenRouter — avoids Forge proxy issues)
 *   Provider 3: Manus Forge (Gemini 2.5 Flash — original, last resort)
 *   Provider 4: Claude 3.5 Haiku (when key is valid — different API format)
 * 
 *   - Each provider gets 1 attempt with 60s timeout
 *   - If provider fails → automatic fallback to next provider
 *   - response_format: { type: 'json_object' } is KEPT for structured output
 *   - Detailed logging per provider attempt
 * 
 * Sprint: ST1 — AI Engine Stabilization
 */

import { ENV } from "./env";

export type Role = "system" | "user" | "assistant" | "tool" | "function";

export type TextContent = {
  type: "text";
  text: string;
};

export type ImageContent = {
  type: "image_url";
  image_url: {
    url: string;
    detail?: "auto" | "low" | "high";
  };
};

export type FileContent = {
  type: "file_url";
  file_url: {
    url: string;
    mime_type?: "audio/mpeg" | "audio/wav" | "application/pdf" | "audio/mp4" | "video/mp4" ;
  };
};

export type MessageContent = string | TextContent | ImageContent | FileContent;

export type Message = {
  role: Role;
  content: MessageContent | MessageContent[];
  name?: string;
  tool_call_id?: string;
};

export type Tool = {
  type: "function";
  function: {
    name: string;
    description?: string;
    parameters?: Record<string, unknown>;
  };
};

export type ToolChoicePrimitive = "none" | "auto" | "required";
export type ToolChoiceByName = { name: string };
export type ToolChoiceExplicit = {
  type: "function";
  function: {
    name: string;
  };
};

export type ToolChoice =
  | ToolChoicePrimitive
  | ToolChoiceByName
  | ToolChoiceExplicit;

export type InvokeParams = {
  messages: Message[];
  tools?: Tool[];
  toolChoice?: ToolChoice;
  tool_choice?: ToolChoice;
  maxTokens?: number;
  max_tokens?: number;
  outputSchema?: OutputSchema;
  output_schema?: OutputSchema;
  responseFormat?: ResponseFormat;
  response_format?: ResponseFormat;
};

export type ToolCall = {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string;
  };
};

export type InvokeResult = {
  id: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: Role;
      content: string | Array<TextContent | ImageContent | FileContent>;
      tool_calls?: ToolCall[];
    };
    finish_reason: string | null;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
};

export type JsonSchema = {
  name: string;
  schema: Record<string, unknown>;
  strict?: boolean;
};

export type OutputSchema = JsonSchema;

export type ResponseFormat =
  | { type: "text" }
  | { type: "json_object" }
  | { type: "json_schema"; json_schema: JsonSchema };

// ─── Message normalization ──────────────────────────────────────

const ensureArray = (
  value: MessageContent | MessageContent[]
): MessageContent[] => (Array.isArray(value) ? value : [value]);

const normalizeContentPart = (
  part: MessageContent
): TextContent | ImageContent | FileContent => {
  if (typeof part === "string") {
    return { type: "text", text: part };
  }
  if (part.type === "text") return part;
  if (part.type === "image_url") return part;
  if (part.type === "file_url") return part;
  throw new Error("Unsupported message content part");
};

const normalizeMessage = (message: Message) => {
  const { role, name, tool_call_id } = message;

  if (role === "tool" || role === "function") {
    const content = ensureArray(message.content)
      .map(part => (typeof part === "string" ? part : JSON.stringify(part)))
      .join("\n");
    return { role, name, tool_call_id, content };
  }

  const contentParts = ensureArray(message.content).map(normalizeContentPart);
  if (contentParts.length === 1 && contentParts[0].type === "text") {
    return { role, name, content: contentParts[0].text };
  }
  return { role, name, content: contentParts };
};

const normalizeToolChoice = (
  toolChoice: ToolChoice | undefined,
  tools: Tool[] | undefined
): "none" | "auto" | ToolChoiceExplicit | undefined => {
  if (!toolChoice) return undefined;
  if (toolChoice === "none" || toolChoice === "auto") return toolChoice;
  if (toolChoice === "required") {
    if (!tools || tools.length === 0) {
      throw new Error("tool_choice 'required' was provided but no tools were configured");
    }
    if (tools.length > 1) {
      throw new Error("tool_choice 'required' needs a single tool or specify the tool name explicitly");
    }
    return { type: "function", function: { name: tools[0].function.name } };
  }
  if ("name" in toolChoice) {
    return { type: "function", function: { name: toolChoice.name } };
  }
  return toolChoice;
};

const normalizeResponseFormat = ({
  responseFormat,
  response_format,
  outputSchema,
  output_schema,
}: {
  responseFormat?: ResponseFormat;
  response_format?: ResponseFormat;
  outputSchema?: OutputSchema;
  output_schema?: OutputSchema;
}):
  | { type: "json_schema"; json_schema: JsonSchema }
  | { type: "text" }
  | { type: "json_object" }
  | undefined => {
  const explicitFormat = responseFormat || response_format;
  if (explicitFormat) {
    if (explicitFormat.type === "json_schema" && !explicitFormat.json_schema?.schema) {
      throw new Error("responseFormat json_schema requires a defined schema object");
    }
    return explicitFormat;
  }
  const schema = outputSchema || output_schema;
  if (!schema) return undefined;
  if (!schema.name || !schema.schema) {
    throw new Error("outputSchema requires both name and schema");
  }
  return {
    type: "json_schema",
    json_schema: {
      name: schema.name,
      schema: schema.schema,
      ...(typeof schema.strict === "boolean" ? { strict: schema.strict } : {}),
    },
  };
};

// ═══════════════════════════════════════════════════════════════════
// ─── MULTI-PROVIDER ENGINE (V0.2.22) ─────────────────────────────
// ═══════════════════════════════════════════════════════════════════

interface LLMProvider {
  name: string;
  apiUrl: string;
  apiKey: string;
  model: string;
  timeout: number;
  headers: Record<string, string>;
  /** If true, uses Anthropic Messages API format instead of OpenAI-compatible */
  isAnthropic?: boolean;
  /** If true, this provider supports response_format: json_object */
  supportsJsonObject: boolean;
  /** Maximum completion tokens supported by this model */
  maxCompletionTokens: number;
}

function getAvailableProviders(): LLMProvider[] {
  const providers: LLMProvider[] = [];

  // Provider 1: OpenAI GPT-4o-mini — fastest, native json_object
  if (ENV.openaiApiKey) {
    providers.push({
      name: "OpenAI/GPT-4o-mini",
      apiUrl: "https://api.openai.com/v1/chat/completions",
      apiKey: ENV.openaiApiKey,
      model: "gpt-4o-mini",
      timeout: 60_000,
      headers: {
        "content-type": "application/json",
        "authorization": `Bearer ${ENV.openaiApiKey}`,
      },
      supportsJsonObject: true,
      maxCompletionTokens: 16_384, // GPT-4o-mini supports max 16384 completion tokens
    });
  }

  // Provider 2: OpenRouter — Gemini 2.0 Flash (avoids Forge proxy issues)
  if (ENV.openrouterApiKey) {
    providers.push({
      name: "OpenRouter/Gemini-2.0-Flash",
      apiUrl: "https://openrouter.ai/api/v1/chat/completions",
      apiKey: ENV.openrouterApiKey,
      model: "google/gemini-2.0-flash-001",
      timeout: 60_000,
      headers: {
        "content-type": "application/json",
        "authorization": `Bearer ${ENV.openrouterApiKey}`,
      },
      supportsJsonObject: true,
      maxCompletionTokens: 65_536, // Gemini 2.0 Flash supports 65536
    });
  }

  // Provider 3: Manus Forge — Gemini 2.5 Flash (original, last resort)
  if (ENV.forgeApiKey) {
    const forgeUrl = ENV.forgeApiUrl && ENV.forgeApiUrl.trim().length > 0
      ? `${ENV.forgeApiUrl.replace(/\/$/, "")}/v1/chat/completions`
      : "https://forge.manus.im/v1/chat/completions";
    providers.push({
      name: "Forge/Gemini-2.5-Flash",
      apiUrl: forgeUrl,
      apiKey: ENV.forgeApiKey,
      model: "gemini-2.5-flash",
      timeout: 90_000, // Forge is slower, give more time
      headers: {
        "content-type": "application/json",
        "authorization": `Bearer ${ENV.forgeApiKey}`,
      },
      // Forge Gemini hangs with json_object on complex prompts — DISABLE it
      supportsJsonObject: false,
      maxCompletionTokens: 65_536, // Gemini 2.5 Flash supports 65536
    });
  }

  // Provider 4: OpenRouter/Kimi — Moonshot Kimi via OpenRouter
  if (ENV.openrouterKimiKey) {
    providers.push({
      name: "OpenRouter/Kimi",
      apiUrl: "https://openrouter.ai/api/v1/chat/completions",
      apiKey: ENV.openrouterKimiKey,
      model: "moonshotai/kimi-k2",
      timeout: 60_000,
      headers: {
        "content-type": "application/json",
        "authorization": `Bearer ${ENV.openrouterKimiKey}`,
      },
      supportsJsonObject: true,
      maxCompletionTokens: 32_768, // Kimi K2 supports 32768
    });
  }

  // Provider 5: OpenRouter/Qwen — Alibaba Qwen via OpenRouter
  if (ENV.openrouterQwenKey) {
    providers.push({
      name: "OpenRouter/Qwen",
      apiUrl: "https://openrouter.ai/api/v1/chat/completions",
      apiKey: ENV.openrouterQwenKey,
      model: "qwen/qwen3-235b-a22b",
      timeout: 60_000,
      headers: {
        "content-type": "application/json",
        "authorization": `Bearer ${ENV.openrouterQwenKey}`,
      },
      supportsJsonObject: true,
      maxCompletionTokens: 32_768, // Qwen3 supports 32768
    });
  }

  return providers;
}

// ─── One-time env diagnostics ────────────────────────────────────
let _envLogged = false;
function logEnvOnce(): void {
  if (_envLogged) return;
  _envLogged = true;
  const providers = getAvailableProviders();
  console.log(`[LLM] ══ Multi-Provider Engine V0.2.22 ══`);
  console.log(`[LLM]   Available providers: ${providers.length}`);
  providers.forEach((p, i) => {
    console.log(`[LLM]   ${i + 1}. ${p.name} | model=${p.model} | timeout=${p.timeout / 1000}s | json_object=${p.supportsJsonObject}`);
  });
  console.log(`[LLM]   NODE_ENV: ${process.env.NODE_ENV || 'undefined'}`);
  console.log(`[LLM] ══════════════════════════════════════`);
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Call a single OpenAI-compatible provider
 */
async function callOpenAICompatible(
  provider: LLMProvider,
  payload: Record<string, unknown>,
): Promise<InvokeResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), provider.timeout);

  const start = Date.now();
  let response: Response;

  try {
    response = await fetch(provider.apiUrl, {
      method: "POST",
      headers: provider.headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } catch (fetchError: any) {
    clearTimeout(timeoutId);
    const elapsed = Date.now() - start;
    if (fetchError.name === 'AbortError') {
      throw new Error(`[${provider.name}] Timed out after ${elapsed}ms (limit: ${provider.timeout / 1000}s)`);
    }
    throw new Error(`[${provider.name}] Network error after ${elapsed}ms: ${fetchError.message}`);
  }

  clearTimeout(timeoutId);
  const elapsed = Date.now() - start;

  if (response.ok) {
    const result = (await response.json()) as InvokeResult;
    const tokens = result.usage
      ? `${result.usage.prompt_tokens}+${result.usage.completion_tokens}=${result.usage.total_tokens}`
      : 'unknown';
    console.log(`[LLM] ✓ ${provider.name} OK in ${elapsed}ms | tokens=${tokens} | model=${result.model}`);
    return result;
  }

  const errorText = await response.text();
  throw new Error(`[${provider.name}] HTTP ${response.status} after ${elapsed}ms: ${errorText.substring(0, 300)}`);
}

/**
 * Call Anthropic Claude API (different format) and convert to OpenAI-compatible result
 */
async function callAnthropic(
  provider: LLMProvider,
  messages: any[],
  maxTokens: number,
): Promise<InvokeResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), provider.timeout);

  // Convert OpenAI messages to Anthropic format
  let systemPrompt = "";
  const anthropicMessages: Array<{ role: string; content: string }> = [];
  for (const msg of messages) {
    if (msg.role === "system") {
      systemPrompt += (typeof msg.content === "string" ? msg.content : JSON.stringify(msg.content)) + "\n";
    } else {
      anthropicMessages.push({
        role: msg.role === "assistant" ? "assistant" : "user",
        content: typeof msg.content === "string" ? msg.content : JSON.stringify(msg.content),
      });
    }
  }

  const body: Record<string, unknown> = {
    model: provider.model,
    max_tokens: maxTokens,
    messages: anthropicMessages,
  };
  if (systemPrompt.trim()) {
    body.system = systemPrompt.trim();
  }

  const start = Date.now();
  let response: Response;

  try {
    response = await fetch(provider.apiUrl, {
      method: "POST",
      headers: provider.headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (fetchError: any) {
    clearTimeout(timeoutId);
    const elapsed = Date.now() - start;
    if (fetchError.name === 'AbortError') {
      throw new Error(`[${provider.name}] Timed out after ${elapsed}ms (limit: ${provider.timeout / 1000}s)`);
    }
    throw new Error(`[${provider.name}] Network error after ${elapsed}ms: ${fetchError.message}`);
  }

  clearTimeout(timeoutId);
  const elapsed = Date.now() - start;

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`[${provider.name}] HTTP ${response.status} after ${elapsed}ms: ${errorText.substring(0, 300)}`);
  }

  const data = await response.json();
  const content = data.content?.[0]?.text || "";
  console.log(`[LLM] ✓ ${provider.name} OK in ${elapsed}ms | tokens=${data.usage?.input_tokens}+${data.usage?.output_tokens}`);

  // Convert Anthropic response to OpenAI-compatible format
  return {
    id: data.id || `claude-${Date.now()}`,
    created: Math.floor(Date.now() / 1000),
    model: data.model || provider.model,
    choices: [{
      index: 0,
      message: {
        role: "assistant" as Role,
        content: content,
      },
      finish_reason: data.stop_reason || "stop",
    }],
    usage: data.usage ? {
      prompt_tokens: data.usage.input_tokens || 0,
      completion_tokens: data.usage.output_tokens || 0,
      total_tokens: (data.usage.input_tokens || 0) + (data.usage.output_tokens || 0),
    } : undefined,
  };
}

/**
 * llmHealthCheck — Diagnostic function to test ALL providers.
 */
export async function llmHealthCheck(): Promise<{
  status: "ok" | "error";
  providers: Array<{
    name: string;
    status: "ok" | "error" | "skipped";
    responseTimeMs: number;
    error?: string;
    model?: string;
  }>;
  activeProvider?: string;
  totalProviders: number;
}> {
  const providers = getAvailableProviders();
  const results: Array<{
    name: string;
    status: "ok" | "error" | "skipped";
    responseTimeMs: number;
    error?: string;
    model?: string;
  }> = [];

  let activeProvider: string | undefined;

  for (const provider of providers) {
    const start = Date.now();
    try {
      if (provider.isAnthropic) {
        await callAnthropic(provider, [{ role: "user", content: "Reply OK" }], 5);
      } else {
        await callOpenAICompatible(provider, {
          model: provider.model,
          messages: [{ role: "user", content: "Reply OK" }],
          max_tokens: 5,
        });
      }
      results.push({
        name: provider.name,
        status: "ok",
        responseTimeMs: Date.now() - start,
        model: provider.model,
      });
      if (!activeProvider) activeProvider = provider.name;
    } catch (err: any) {
      results.push({
        name: provider.name,
        status: "error",
        responseTimeMs: Date.now() - start,
        error: err.message,
        model: provider.model,
      });
    }
  }

  return {
    status: results.some(r => r.status === "ok") ? "ok" : "error",
    providers: results,
    activeProvider,
    totalProviders: providers.length,
  };
}

/**
 * invokeLLM — Multi-Provider LLM with Automatic Fallback Chain.
 * 
 * Tries each available provider in order. If one fails (timeout, error, etc.),
 * automatically falls back to the next provider. Keeps response_format for
 * providers that support it.
 */
export async function invokeLLM(params: InvokeParams): Promise<InvokeResult> {
  logEnvOnce();

  const {
    messages,
    tools,
    toolChoice,
    tool_choice,
    outputSchema,
    output_schema,
    responseFormat,
    response_format,
  } = params;

  const normalizedMessages = messages.map(normalizeMessage);
  const normalizedToolChoice = normalizeToolChoice(toolChoice || tool_choice, tools);
  const normalizedResponseFormat = normalizeResponseFormat({
    responseFormat, response_format, outputSchema, output_schema,
  });

  const requestedMaxTokens = params.maxTokens || params.max_tokens;

  const providers = getAvailableProviders();
  if (providers.length === 0) {
    throw new Error("No LLM providers configured — set at least one of: OPENAI_API_KEY, OPENROUTER_GLM_KEY, BUILT_IN_FORGE_API_KEY, OPENROUTER_KIMI_KEY, OPENROUTER_QWEN_KEY");
  }

  const formatType = normalizedResponseFormat?.type || 'text';
  console.log(`[LLM] ▶ Starting multi-provider request | format=${formatType} | providers=${providers.map(p => p.name).join(' → ')}`);

  const errors: string[] = [];

  for (const provider of providers) {
    // Clamp max_tokens to the provider's model limit to avoid HTTP 400 errors
    const maxTokens = requestedMaxTokens
      ? Math.min(requestedMaxTokens, provider.maxCompletionTokens)
      : provider.maxCompletionTokens;

    try {
      if (provider.isAnthropic) {
        // Claude uses different API format
        const result = await callAnthropic(provider, normalizedMessages, maxTokens);
        return result;
      }

      // Build OpenAI-compatible payload
      const payload: Record<string, unknown> = {
        model: provider.model,
        messages: normalizedMessages,
        max_tokens: maxTokens,
      };

      if (tools && tools.length > 0) {
        payload.tools = tools;
      }
      if (normalizedToolChoice) {
        payload.tool_choice = normalizedToolChoice;
      }

      // Only add response_format if the provider supports it
      if (normalizedResponseFormat && provider.supportsJsonObject) {
        payload.response_format = normalizedResponseFormat;
      }

      const result = await callOpenAICompatible(provider, payload);
      return result;

    } catch (err: any) {
      const errMsg = err.message || String(err);
      errors.push(errMsg);
      console.error(`[LLM] ✗ ${provider.name} FAILED: ${errMsg}`);
      console.log(`[LLM] ↻ Falling back to next provider...`);
      // Small delay before trying next provider
      await sleep(500);
    }
  }

  // All providers failed
  const errorSummary = errors.map((e, i) => `  ${i + 1}. ${e}`).join("\n");
  console.error(`[LLM] ✗ ALL ${providers.length} PROVIDERS FAILED:\n${errorSummary}`);
  throw new Error(
    `All ${providers.length} LLM providers failed:\n${errorSummary}`
  );
}
