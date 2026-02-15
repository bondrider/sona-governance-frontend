/**
 * invokeLLM — Forge LLM API Client
 * 
 * V0.2.21: PRODUCTION FIX — Enhanced for deployed sites:
 *   - Detailed logging of every LLM call (URL, status, timing, error body)
 *   - Exported llmHealthCheck() for diagnostic endpoint
 *   - Increased fetch timeout to 120s (production proxies add latency)
 *   - Better error messages with full context for debugging
 *   - Retry count increased to 2 (3 total attempts) for production resilience
 *   - Logs env var status at first call for debugging missing credentials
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

const ensureArray = (
  value: MessageContent | MessageContent[]
): MessageContent[] => (Array.isArray(value) ? value : [value]);

const normalizeContentPart = (
  part: MessageContent
): TextContent | ImageContent | FileContent => {
  if (typeof part === "string") {
    return { type: "text", text: part };
  }

  if (part.type === "text") {
    return part;
  }

  if (part.type === "image_url") {
    return part;
  }

  if (part.type === "file_url") {
    return part;
  }

  throw new Error("Unsupported message content part");
};

const normalizeMessage = (message: Message) => {
  const { role, name, tool_call_id } = message;

  if (role === "tool" || role === "function") {
    const content = ensureArray(message.content)
      .map(part => (typeof part === "string" ? part : JSON.stringify(part)))
      .join("\n");

    return {
      role,
      name,
      tool_call_id,
      content,
    };
  }

  const contentParts = ensureArray(message.content).map(normalizeContentPart);

  // If there's only text content, collapse to a single string for compatibility
  if (contentParts.length === 1 && contentParts[0].type === "text") {
    return {
      role,
      name,
      content: contentParts[0].text,
    };
  }

  return {
    role,
    name,
    content: contentParts,
  };
};

const normalizeToolChoice = (
  toolChoice: ToolChoice | undefined,
  tools: Tool[] | undefined
): "none" | "auto" | ToolChoiceExplicit | undefined => {
  if (!toolChoice) return undefined;

  if (toolChoice === "none" || toolChoice === "auto") {
    return toolChoice;
  }

  if (toolChoice === "required") {
    if (!tools || tools.length === 0) {
      throw new Error(
        "tool_choice 'required' was provided but no tools were configured"
      );
    }

    if (tools.length > 1) {
      throw new Error(
        "tool_choice 'required' needs a single tool or specify the tool name explicitly"
      );
    }

    return {
      type: "function",
      function: { name: tools[0].function.name },
    };
  }

  if ("name" in toolChoice) {
    return {
      type: "function",
      function: { name: toolChoice.name },
    };
  }

  return toolChoice;
};

const resolveApiUrl = () =>
  ENV.forgeApiUrl && ENV.forgeApiUrl.trim().length > 0
    ? `${ENV.forgeApiUrl.replace(/\/$/, "")}/v1/chat/completions`
    : "https://forge.manus.im/v1/chat/completions";

const assertApiKey = () => {
  if (!ENV.forgeApiKey) {
    throw new Error("BUILT_IN_FORGE_API_KEY is not configured — LLM calls require a valid API key");
  }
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
    if (
      explicitFormat.type === "json_schema" &&
      !explicitFormat.json_schema?.schema
    ) {
      throw new Error(
        "responseFormat json_schema requires a defined schema object"
      );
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

// ─── Configuration ───────────────────────────────────────────────
const MODEL = "gemini-2.5-flash";
const RETRYABLE_STATUS_CODES = new Set([429, 500, 502, 503, 504]);
const MAX_RETRIES = 2; // V0.2.21: Increased to 2 (3 total attempts) for production resilience
const BASE_DELAY_MS = 3000;
const MAX_DELAY_MS = 10000;
const FETCH_TIMEOUT_MS = 120_000; // V0.2.21: 120s — production proxies add latency

// ─── One-time env diagnostics ────────────────────────────────────
let _envLogged = false;
function logEnvOnce(): void {
  if (_envLogged) return;
  _envLogged = true;
  const url = resolveApiUrl();
  console.log(`[LLM] ── Environment Diagnostics ──`);
  console.log(`[LLM]   FORGE_URL: ${ENV.forgeApiUrl ? ENV.forgeApiUrl.substring(0, 50) : 'EMPTY (using fallback)'}`);
  console.log(`[LLM]   FORGE_KEY: ${ENV.forgeApiKey ? ENV.forgeApiKey.substring(0, 8) + '...' + ENV.forgeApiKey.substring(ENV.forgeApiKey.length - 4) : 'EMPTY'}`);
  console.log(`[LLM]   API URL:   ${url}`);
  console.log(`[LLM]   Model:     ${MODEL}`);
  console.log(`[LLM]   Timeout:   ${FETCH_TIMEOUT_MS / 1000}s | Retries: ${MAX_RETRIES}`);
  console.log(`[LLM]   NODE_ENV:  ${process.env.NODE_ENV || 'undefined'}`);
  console.log(`[LLM] ────────────────────────────────`);
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function getBackoffDelay(attempt: number): number {
  const exponentialDelay = BASE_DELAY_MS * Math.pow(2, attempt);
  const jitter = Math.random() * 1000;
  return Math.min(MAX_DELAY_MS, exponentialDelay + jitter);
}

/**
 * llmHealthCheck — Diagnostic function to test LLM connectivity.
 * Returns a structured result for the /api/trpc/system.llmHealth endpoint.
 * Tests: env vars present, API reachable, model responds.
 */
export async function llmHealthCheck(): Promise<{
  status: "ok" | "error";
  envConfigured: boolean;
  apiUrl: string;
  model: string;
  responseTimeMs: number;
  error?: string;
  responseStatus?: number;
  responseBody?: string;
}> {
  const apiUrl = resolveApiUrl();
  const envConfigured = !!(ENV.forgeApiUrl && ENV.forgeApiKey);
  const start = Date.now();

  if (!ENV.forgeApiKey) {
    return {
      status: "error",
      envConfigured: false,
      apiUrl,
      model: MODEL,
      responseTimeMs: 0,
      error: "BUILT_IN_FORGE_API_KEY is not configured",
    };
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30_000); // 30s for health check

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${ENV.forgeApiKey}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: "user", content: "Reply with exactly: OK" }],
        max_tokens: 10,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    const elapsed = Date.now() - start;
    const body = await response.text();

    if (response.ok) {
      return {
        status: "ok",
        envConfigured,
        apiUrl,
        model: MODEL,
        responseTimeMs: elapsed,
        responseStatus: response.status,
        responseBody: body.substring(0, 200),
      };
    }

    return {
      status: "error",
      envConfigured,
      apiUrl,
      model: MODEL,
      responseTimeMs: elapsed,
      error: `HTTP ${response.status} ${response.statusText}`,
      responseStatus: response.status,
      responseBody: body.substring(0, 500),
    };
  } catch (err: any) {
    return {
      status: "error",
      envConfigured,
      apiUrl,
      model: MODEL,
      responseTimeMs: Date.now() - start,
      error: err.name === "AbortError" ? "Health check timed out after 30s" : err.message,
    };
  }
}

/**
 * invokeLLM — Calls the Forge LLM API with automatic retry on transient errors.
 * 
 * V0.2.21: Enhanced production logging:
 * - Logs env diagnostics on first call
 * - Logs every attempt with URL, status, timing
 * - Logs full error body for non-retryable errors
 * - 120s timeout for production proxy latency
 * - 2 retries (3 total attempts) for resilience
 */
export async function invokeLLM(params: InvokeParams): Promise<InvokeResult> {
  // Log env diagnostics on first call (helps debug production issues)
  logEnvOnce();
  assertApiKey();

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

  const payload: Record<string, unknown> = {
    model: MODEL,
    messages: messages.map(normalizeMessage),
  };

  if (tools && tools.length > 0) {
    payload.tools = tools;
  }

  const normalizedToolChoice = normalizeToolChoice(
    toolChoice || tool_choice,
    tools
  );
  if (normalizedToolChoice) {
    payload.tool_choice = normalizedToolChoice;
  }

  payload.max_tokens = 32768;

  const normalizedResponseFormat = normalizeResponseFormat({
    responseFormat,
    response_format,
    outputSchema,
    output_schema,
  });

  if (normalizedResponseFormat) {
    payload.response_format = normalizedResponseFormat;
  }

  const apiUrl = resolveApiUrl();
  const requestBody = JSON.stringify(payload);
  const promptTokenEstimate = Math.round(requestBody.length / 4); // rough estimate
  let lastError: Error | null = null;

  console.log(`[LLM] ▶ Starting request | model=${MODEL} | ~${promptTokenEstimate} tokens | format=${normalizedResponseFormat?.type || 'text'}`);

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const attemptStart = Date.now();
    try {
      if (attempt > 0) {
        const delay = getBackoffDelay(attempt - 1);
        console.log(`[LLM] ↻ Retry ${attempt}/${MAX_RETRIES} after ${Math.round(delay)}ms delay...`);
        await sleep(delay);
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

      let response: Response;
      try {
        response = await fetch(apiUrl, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${ENV.forgeApiKey}`,
          },
          body: requestBody,
          signal: controller.signal,
        });
      } catch (fetchError: any) {
        clearTimeout(timeoutId);
        const elapsed = Date.now() - attemptStart;
        if (fetchError.name === 'AbortError') {
          lastError = new Error(`LLM request timed out after ${FETCH_TIMEOUT_MS / 1000}s (attempt ${attempt + 1}/${MAX_RETRIES + 1})`);
          console.error(`[LLM] ✗ TIMEOUT after ${elapsed}ms (attempt ${attempt + 1}/${MAX_RETRIES + 1}) | url=${apiUrl}`);
          continue;
        }
        lastError = new Error(`LLM network error: ${fetchError.message} (attempt ${attempt + 1}/${MAX_RETRIES + 1})`);
        console.error(`[LLM] ✗ NETWORK ERROR after ${elapsed}ms (attempt ${attempt + 1}/${MAX_RETRIES + 1}):`, fetchError.message, `| url=${apiUrl}`);
        continue;
      }

      clearTimeout(timeoutId);
      const elapsed = Date.now() - attemptStart;

      if (response.ok) {
        const result = (await response.json()) as InvokeResult;
        const tokens = result.usage ? `${result.usage.prompt_tokens}+${result.usage.completion_tokens}=${result.usage.total_tokens}` : 'unknown';
        console.log(`[LLM] ✓ OK in ${elapsed}ms | tokens=${tokens} | model=${result.model} | attempt=${attempt + 1}`);
        return result;
      }

      // Error handling with full body logging
      const errorText = await response.text();

      if (RETRYABLE_STATUS_CODES.has(response.status)) {
        lastError = new Error(
          `LLM ${response.status} ${response.statusText}: ${errorText.substring(0, 300)}`
        );
        console.error(
          `[LLM] ✗ RETRYABLE ${response.status} after ${elapsed}ms (attempt ${attempt + 1}/${MAX_RETRIES + 1}):`,
          errorText.substring(0, 300)
        );
        continue;
      }

      // Non-retryable error — log everything and fail immediately
      console.error(`[LLM] ✗ FATAL ${response.status} after ${elapsed}ms:`, {
        url: apiUrl,
        status: response.status,
        statusText: response.statusText,
        hasApiKey: !!ENV.forgeApiKey,
        apiKeyPrefix: ENV.forgeApiKey?.substring(0, 8) + '...',
        apiKeySuffix: '...' + ENV.forgeApiKey?.substring(ENV.forgeApiKey.length - 4),
        forgeUrlConfigured: !!ENV.forgeApiUrl,
        errorBody: errorText.substring(0, 1000),
      });
      throw new Error(
        `LLM invoke failed: ${response.status} ${response.statusText} – ${errorText.substring(0, 500)}`
      );

    } catch (error: any) {
      // If it's already a non-retryable error thrown above, re-throw
      if (error.message?.startsWith('LLM invoke failed:')) {
        throw error;
      }
      lastError = error;
    }
  }

  // All retries exhausted
  const totalTime = `${MAX_RETRIES + 1} attempts`;
  console.error(`[LLM] ✗ ALL ATTEMPTS FAILED (${totalTime}). Last error:`, lastError?.message);
  console.error(`[LLM]   URL: ${apiUrl}`);
  console.error(`[LLM]   Key: ${ENV.forgeApiKey ? 'configured' : 'MISSING'}`);
  console.error(`[LLM]   Model: ${MODEL}`);
  throw lastError || new Error(`LLM invoke failed after ${MAX_RETRIES + 1} attempts`);
}
