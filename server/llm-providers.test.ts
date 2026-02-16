import { describe, expect, it } from "vitest";

describe("LLM Provider API Key Validation", () => {
  it("should have OPENAI_API_KEY environment variable set", () => {
    const key = process.env.OPENAI_API_KEY;
    expect(key).toBeDefined();
    expect(key!.length).toBeGreaterThan(10);
    expect(key!.startsWith("sk-")).toBe(true);
  });

  it("should have OPENROUTER_KIMI_KEY environment variable set", () => {
    const key = process.env.OPENROUTER_KIMI_KEY;
    expect(key).toBeDefined();
    expect(key!.length).toBeGreaterThan(10);
    expect(key!.startsWith("sk-or-")).toBe(true);
  });

  it("should have OPENROUTER_QWEN_KEY environment variable set", () => {
    const key = process.env.OPENROUTER_QWEN_KEY;
    expect(key).toBeDefined();
    expect(key!.length).toBeGreaterThan(10);
    expect(key!.startsWith("sk-or-")).toBe(true);
  });

  it("should be able to call OpenAI API with a simple prompt", async () => {
    const key = process.env.OPENAI_API_KEY;
    if (!key) throw new Error("OPENAI_API_KEY not set");

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        max_tokens: 10,
        messages: [{ role: "user", content: "Reply with just the word OK" }],
      }),
    });

    console.log(`OpenAI API status: ${response.status}`);
    const data = await response.json();
    if (response.status !== 200) {
      console.log(`OpenAI error: ${JSON.stringify(data)}`);
    }
    expect(response.status).toBe(200);
    expect(data.choices).toBeDefined();
    expect(data.choices[0].message.content).toBeDefined();
    console.log(`OpenAI response: ${data.choices[0].message.content}`);
  }, 30000);

  it("should be able to call OpenRouter/Kimi API with a simple prompt", async () => {
    const key = process.env.OPENROUTER_KIMI_KEY;
    if (!key) throw new Error("OPENROUTER_KIMI_KEY not set");

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: "moonshotai/kimi-k2",
        max_tokens: 10,
        messages: [{ role: "user", content: "Reply with just the word OK" }],
      }),
    });

    console.log(`OpenRouter/Kimi API status: ${response.status}`);
    const data = await response.json();
    if (response.status !== 200) {
      console.log(`OpenRouter/Kimi error: ${JSON.stringify(data)}`);
    }
    expect(response.status).toBe(200);
    expect(data.choices).toBeDefined();
    expect(data.choices[0].message.content).toBeDefined();
    console.log(`OpenRouter/Kimi response: ${data.choices[0].message.content}`);
  }, 30000);

  it("should be able to call OpenRouter/Qwen API with a simple prompt", async () => {
    const key = process.env.OPENROUTER_QWEN_KEY;
    if (!key) throw new Error("OPENROUTER_QWEN_KEY not set");

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: "qwen/qwen3-235b-a22b",
        max_tokens: 10,
        messages: [{ role: "user", content: "Reply with just the word OK" }],
      }),
    });

    console.log(`OpenRouter/Qwen API status: ${response.status}`);
    const data = await response.json();
    if (response.status !== 200) {
      console.log(`OpenRouter/Qwen error: ${JSON.stringify(data)}`);
    }
    expect(response.status).toBe(200);
    expect(data.choices).toBeDefined();
    expect(data.choices[0].message.content).toBeDefined();
    console.log(`OpenRouter/Qwen response: ${data.choices[0].message.content}`);
  }, 30000);

  it("should have OPENROUTER_GLM_KEY environment variable set", () => {
    const key = process.env.OPENROUTER_GLM_KEY;
    expect(key).toBeDefined();
    expect(key!.length).toBeGreaterThan(10);
    expect(key!.startsWith("sk-or-")).toBe(true);
  });

  it("should be able to call OpenRouter/Gemini API with a simple prompt", async () => {
    const key = process.env.OPENROUTER_GLM_KEY;
    if (!key) throw new Error("OPENROUTER_GLM_KEY not set");

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: "google/gemini-2.0-flash-001",
        max_tokens: 10,
        messages: [{ role: "user", content: "Reply with just the word OK" }],
      }),
    });

    console.log(`OpenRouter/Gemini API status: ${response.status}`);
    const data = await response.json();
    if (response.status !== 200) {
      console.log(`OpenRouter/Gemini error: ${JSON.stringify(data)}`);
    }
    expect(response.status).toBe(200);
    expect(data.choices).toBeDefined();
    expect(data.choices[0].message.content).toBeDefined();
    console.log(`OpenRouter/Gemini response: ${data.choices[0].message.content}`);
  }, 30000);

  it("OpenAI should support json_object response_format without hanging", async () => {
    const key = process.env.OPENAI_API_KEY;
    if (!key) throw new Error("OPENAI_API_KEY not set");

    const start = Date.now();
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        max_tokens: 200,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "You are a JSON API. Respond with valid JSON only." },
          { role: "user", content: "Return a JSON object with fields: status (string), score (number 0-100), items (array of 3 strings)" },
        ],
      }),
    });

    const elapsed = Date.now() - start;
    console.log(`OpenAI json_object response in ${elapsed}ms`);
    
    expect(response.status).toBe(200);
    const data = await response.json();
    const content = data.choices[0].message.content;
    const parsed = JSON.parse(content);
    expect(parsed.status).toBeDefined();
    expect(parsed.score).toBeDefined();
    expect(parsed.items).toBeDefined();
    // Should respond in under 15 seconds (not hang like Gemini)
    expect(elapsed).toBeLessThan(15000);
    console.log(`OpenAI json_object parsed successfully in ${elapsed}ms:`, parsed);
  }, 30000);
});
