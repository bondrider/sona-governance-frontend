import { describe, expect, it } from "vitest";

describe("Claude API Key Validation", () => {
  it("should have CLAUDE_API_KEY environment variable set", () => {
    const key = process.env.CLAUDE_API_KEY;
    expect(key).toBeDefined();
    expect(key!.length).toBeGreaterThan(10);
    expect(key!.startsWith("sk-ant-")).toBe(true);
  });

  it("should be able to call Claude API with a simple prompt", async () => {
    const key = process.env.CLAUDE_API_KEY;
    if (!key) throw new Error("CLAUDE_API_KEY not set");

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-3-5-haiku-20241022",
        max_tokens: 10,
        messages: [{ role: "user", content: "Reply with just the word OK" }],
      }),
    });

    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data.content).toBeDefined();
    expect(data.content[0].text).toBeDefined();
    console.log(`Claude API response: ${data.content[0].text} (${response.status})`);
  }, 30000);
});
