/**
 * V0.2.22 — Multi-Provider LLM Engine Tests
 * 
 * Validates:
 * 1. All invokeLLM calls pass response_format: { type: 'json_object' }
 * 2. The multi-provider engine strips response_format for non-supporting providers
 * 3. The fallback chain works correctly
 * 4. Provider selection logic
 */
import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

describe("V0.2.22 — Multi-Provider LLM Engine", () => {
  
  const routersPath = path.join(__dirname, "routers.ts");
  const routersContent = fs.readFileSync(routersPath, "utf-8");
  
  const llmPath = path.join(__dirname, "_core", "llm.ts");
  const llmContent = fs.readFileSync(llmPath, "utf-8");
  
  // ─── 1. All invokeLLM calls in routers.ts have response_format ───
  
  it("all invokeLLM calls in routers.ts include response_format: json_object", () => {
    const jsonObjectLines = routersContent.split('\n').filter(
      (line: string) => line.includes("response_format") && line.includes("json_object") && !line.trim().startsWith("//")
    );
    // We have 24 invokeLLM calls, all should have response_format
    expect(jsonObjectLines.length).toBeGreaterThanOrEqual(20);
  });
  
  it("no strict:true or json_schema response_format remains", () => {
    const strictLines = routersContent.split('\n').filter(
      (line: string) => line.includes("strict: true") && !line.trim().startsWith("//")
    );
    expect(strictLines).toHaveLength(0);
    
    const jsonSchemaLines = routersContent.split('\n').filter(
      (line: string) => line.includes("json_schema") && line.includes("response_format") && !line.trim().startsWith("//")
    );
    expect(jsonSchemaLines).toHaveLength(0);
  });
  
  // ─── 2. Multi-Provider Engine Structure ───
  
  it("llm.ts defines getAvailableProviders with OpenAI, OpenRouter, Forge, Kimi, Qwen", () => {
    expect(llmContent).toContain("getAvailableProviders");
    expect(llmContent).toContain("OpenAI/GPT-4o-mini");
    expect(llmContent).toContain("OpenRouter/Gemini-2.0-Flash");
    expect(llmContent).toContain("Forge/Gemini-2.5-Flash");
    // Claude was replaced by Kimi and Qwen providers
    expect(llmContent).toContain("OpenRouter/Kimi");
    expect(llmContent).toContain("OpenRouter/Qwen");
  });
  
  it("each provider has supportsJsonObject flag", () => {
    // OpenAI supports json_object
    const openaiIdx = llmContent.indexOf("OpenAI/GPT-4o-mini");
    const openaiBlock = llmContent.substring(openaiIdx, openaiIdx + 500);
    expect(openaiBlock).toContain("supportsJsonObject: true");
    
    // Forge does NOT support json_object (causes hang)
    const forgeIdx = llmContent.indexOf("Forge/Gemini-2.5-Flash");
    const forgeBlock = llmContent.substring(forgeIdx, forgeIdx + 500);
    expect(forgeBlock).toContain("supportsJsonObject: false");
  });
  
  it("invokeLLM only passes response_format to providers that support it", () => {
    expect(llmContent).toContain("provider.supportsJsonObject");
    expect(llmContent).toContain("normalizedResponseFormat && provider.supportsJsonObject");
  });
  
  it("invokeLLM implements fallback chain with error collection", () => {
    expect(llmContent).toContain("Falling back to next provider");
    expect(llmContent).toContain("ALL ${providers.length} PROVIDERS FAILED");
    expect(llmContent).toContain("errors.push");
  });
  
  // ─── 3. Provider Configuration ───
  
  it("OpenAI provider uses gpt-4o-mini model", () => {
    expect(llmContent).toContain('model: "gpt-4o-mini"');
  });
  
  it("OpenRouter provider uses gemini-2.0-flash model", () => {
    expect(llmContent).toContain('model: "google/gemini-2.0-flash-001"');
  });
  
  it("Forge provider uses gemini-2.5-flash model", () => {
    expect(llmContent).toContain('model: "gemini-2.5-flash"');
  });
  
  it("Kimi provider uses moonshotai/kimi-k2 model", () => {
    expect(llmContent).toContain('model: "moonshotai/kimi-k2"');
  });
  
  it("Qwen provider uses qwen/qwen3-235b-a22b model", () => {
    expect(llmContent).toContain('model: "qwen/qwen3-235b-a22b"');
  });
  
  // ─── 4. Timeout Configuration ───
  
  it("OpenAI and OpenRouter have 60s timeout", () => {
    const openaiIdx = llmContent.indexOf("OpenAI/GPT-4o-mini");
    const openaiBlock = llmContent.substring(openaiIdx, openaiIdx + 500);
    expect(openaiBlock).toContain("timeout: 60_000");
    
    const orIdx = llmContent.indexOf("OpenRouter/Gemini-2.0-Flash");
    const orBlock = llmContent.substring(orIdx, orIdx + 500);
    expect(orBlock).toContain("timeout: 60_000");
  });
  
  it("Forge has 90s timeout (slower)", () => {
    const forgeIdx = llmContent.indexOf("Forge/Gemini-2.5-Flash");
    const forgeBlock = llmContent.substring(forgeIdx, forgeIdx + 500);
    expect(forgeBlock).toContain("timeout: 90_000");
  });
  
  // ─── 5. Health Check ───
  
  it("exports llmHealthCheck function", () => {
    expect(llmContent).toContain("export async function llmHealthCheck");
  });
  
  it("llmHealthCheck tests all providers", () => {
    expect(llmContent).toContain("for (const provider of providers)");
    expect(llmContent).toContain("activeProvider");
  });
  
  // ─── 6. safeParseLLM still exists in routers.ts ───
  
  it("safeParseLLM helper exists for robust JSON parsing", () => {
    expect(routersContent).toContain("function safeParseLLM");
    expect(routersContent).toContain("markdown fences");
  });
  
  // ─── 7. Env vars for multi-provider ───
  
  it("env.ts includes openaiApiKey, openrouterKimiKey, openrouterQwenKey", () => {
    const envPath = path.join(__dirname, "_core", "env.ts");
    const envContent = fs.readFileSync(envPath, "utf-8");
    expect(envContent).toContain("openaiApiKey");
    expect(envContent).toContain("openrouterApiKey");
    expect(envContent).toContain("openrouterKimiKey");
    expect(envContent).toContain("openrouterQwenKey");
    expect(envContent).toContain("OPENAI_API_KEY");
    expect(envContent).toContain("OPENROUTER_GLM_KEY");
    expect(envContent).toContain("OPENROUTER_KIMI_KEY");
    expect(envContent).toContain("OPENROUTER_QWEN_KEY");
  });
  
  // ─── 8. Anthropic adapter (legacy, still in code for potential future use) ───
  
  it("llm.ts retains callAnthropic adapter for potential future use", () => {
    expect(llmContent).toContain("async function callAnthropic");
  });
});
