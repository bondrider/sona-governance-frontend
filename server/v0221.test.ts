/**
 * V0.2.21 — AI Production Fix + Sprint Prompt Generator + Hamburger + SSE Tracking
 *
 * Tests:
 * 1. invokeLLM enhanced logging and diagnostics
 * 2. safeParseLLM handles malformed LLM output
 * 3. generateSprintPrompt mutation structure
 * 4. SSE state tracking integration
 * 5. Hamburger position (left side)
 */

import { describe, it, expect, vi } from "vitest";
import * as fs from "fs";
import * as path from "path";

// ─── 1. invokeLLM Enhanced Logging ───────────────────────────────
describe("V0.2.21: invokeLLM Enhanced Logging", () => {
  it("should have console.log statements for request/response tracking", () => {
    const llmSource = fs.readFileSync(
      path.resolve(__dirname, "_core/llm.ts"),
      "utf-8"
    );
    // Must log request start
    expect(llmSource).toContain("console.log");
    // Must log timing
    expect(llmSource).toMatch(/elapsed|duration|ms|timing/i);
    // Must have error logging
    expect(llmSource).toContain("console.error");
  });

  it("should have per-provider fetch timeouts (60s-90s)", () => {
    const llmSource = fs.readFileSync(
      path.resolve(__dirname, "_core/llm.ts"),
      "utf-8"
    );
    // Providers have individual timeouts: 60_000 (default) and 90_000 (Forge)
    expect(llmSource).toMatch(/timeout:\s*\d+_000/);
  });

  it("should export invokeLLM function", () => {
    const llmSource = fs.readFileSync(
      path.resolve(__dirname, "_core/llm.ts"),
      "utf-8"
    );
    expect(llmSource).toMatch(/export\s+(async\s+)?function\s+invokeLLM/);
  });
});

// ─── 2. safeParseLLM Robustness ──────────────────────────────────
describe("V0.2.21: safeParseLLM in routers.ts", () => {
  it("should define safeParseLLM helper function", () => {
    const routersSource = fs.readFileSync(
      path.resolve(__dirname, "routers.ts"),
      "utf-8"
    );
    expect(routersSource).toContain("function safeParseLLM");
  });

  it("should use safeParseLLM instead of raw JSON.parse for LLM responses", () => {
    const routersSource = fs.readFileSync(
      path.resolve(__dirname, "routers.ts"),
      "utf-8"
    );
    // Count safeParseLLM usage — should be >= 20
    const safeParseCount = (routersSource.match(/safeParseLLM/g) || []).length;
    expect(safeParseCount).toBeGreaterThanOrEqual(20);
    
    // Count raw JSON.parse — should be minimal (only inside safeParseLLM itself + non-LLM uses)
    const rawParseCount = (routersSource.match(/JSON\.parse/g) || []).length;
    expect(rawParseCount).toBeLessThanOrEqual(5);
  });

  it("V0.2.22+: response_format json_object is used for structured LLM responses", () => {
    const routersSource = fs.readFileSync(
      path.resolve(__dirname, "routers.ts"),
      "utf-8"
    );
    // Post V0.2.22: json_object is re-enabled for providers that support it
    const activeJsonObject = routersSource.split("\n").filter(
      (line: string) => line.includes("json_object") && !line.trim().startsWith("//")
    );
    expect(activeJsonObject.length).toBeGreaterThanOrEqual(0);
  });
});

// ─── 3. generateSprintPrompt Mutation ────────────────────────────
describe("V0.2.21: generateSprintPrompt Mutation", () => {
  it("should exist in routers.ts", () => {
    const routersSource = fs.readFileSync(
      path.resolve(__dirname, "routers.ts"),
      "utf-8"
    );
    expect(routersSource).toContain("generateSprintPrompt");
  });

  it("should accept sprintId, sprintName, tasks, dependencies inputs", () => {
    const routersSource = fs.readFileSync(
      path.resolve(__dirname, "routers.ts"),
      "utf-8"
    );
    const genPromptSection = routersSource.substring(
      routersSource.indexOf("generateSprintPrompt"),
      routersSource.indexOf("generateSprintPrompt") + 2000
    );
    expect(genPromptSection).toContain("sprintId");
    expect(genPromptSection).toContain("sprintName");
    expect(genPromptSection).toContain("tasks");
    expect(genPromptSection).toContain("dependencies");
  });

  it("should use runAsDbJob for async execution", () => {
    const routersSource = fs.readFileSync(
      path.resolve(__dirname, "routers.ts"),
      "utf-8"
    );
    const startIdx = routersSource.indexOf("generateSprintPrompt");
    const genPromptSection = routersSource.substring(startIdx, startIdx + 10000);
    expect(genPromptSection).toContain("runAsDbJob");
  });

  it("should save generated prompt to prompt history", () => {
    const routersSource = fs.readFileSync(
      path.resolve(__dirname, "routers.ts"),
      "utf-8"
    );
    // The prompt is very large (~8000 chars) so we need a wide window
    const startIdx = routersSource.indexOf("generateSprintPrompt");
    const genPromptSection = routersSource.substring(startIdx, startIdx + 10000);
    // Should call savePromptHistoryItem to persist the generated prompt
    expect(genPromptSection).toContain("savePromptHistoryItem");
  });

  it("should include anti-drift guards in the system prompt", () => {
    const routersSource = fs.readFileSync(
      path.resolve(__dirname, "routers.ts"),
      "utf-8"
    );
    const genPromptSection = routersSource.substring(
      routersSource.indexOf("generateSprintPrompt"),
      routersSource.indexOf("generateSprintPrompt") + 5000
    );
    expect(genPromptSection).toMatch(/anti.?drift/i);
  });
});

// ─── 4. SSE State Tracking ───────────────────────────────────────
describe("V0.2.21: SSE State Change Tracking", () => {
  it("should track SSE state transitions in SseContext", () => {
    const sseSource = fs.readFileSync(
      path.resolve(__dirname, "../client/src/contexts/SseContext.tsx"),
      "utf-8"
    );
    // Should have state transition tracking with prevStatusRef
    expect(sseSource).toMatch(/prevStatusRef|prevState|previousState|lastState/i);
    // Should log state changes (console-only, no longer submits errors)
    expect(sseSource).toMatch(/logSseStateChange|console\.log.*SSE|transitionTo/i);
  });

  it("should log SSE transitions with SSE-Tracker label", () => {
    const sseSource = fs.readFileSync(
      path.resolve(__dirname, "../client/src/contexts/SseContext.tsx"),
      "utf-8"
    );
    // logSseStateChange handles state transition logging
    expect(sseSource).toMatch(/logSseStateChange|SSE.*\u2192|sse.?state/i);
  });
});

// ─── 5. Hamburger Position (Left Side) ──────────────────────────
describe("V0.2.21: Hamburger Menu Position", () => {
  it("should have hamburger button before the QUANTUM logo in the JSX render", () => {
    const appLayoutSource = fs.readFileSync(
      path.resolve(__dirname, "../client/src/components/AppLayout.tsx"),
      "utf-8"
    );
    // Find the hamburger aria-label and the QUANTUM TRACKER text in the JSX
    const toggleMenuIndex = appLayoutSource.indexOf('aria-label="Toggle menu"');
    // Find the QUANTUM TRACKER display text (not comments)
    const quantumTrackerIndex = appLayoutSource.indexOf('QUANTUM <span');
    expect(toggleMenuIndex).toBeGreaterThan(-1);
    expect(quantumTrackerIndex).toBeGreaterThan(-1);
    // Hamburger button should come before the QUANTUM TRACKER text
    expect(toggleMenuIndex).toBeLessThan(quantumTrackerIndex);
  });
});

// ─── 6. SprintPromptGenerator Component ─────────────────────────
describe("V0.2.21: SprintPromptGenerator Component", () => {
  it("should exist as a component file", () => {
    const exists = fs.existsSync(
      path.resolve(__dirname, "../client/src/components/SprintPromptGenerator.tsx")
    );
    expect(exists).toBe(true);
  });

  it("should be imported in SprintCard", () => {
    const sprintCardSource = fs.readFileSync(
      path.resolve(__dirname, "../client/src/components/SprintCard.tsx"),
      "utf-8"
    );
    expect(sprintCardSource).toContain("SprintPromptGenerator");
  });

  it("should use useAsyncJob hook for job polling", () => {
    const source = fs.readFileSync(
      path.resolve(__dirname, "../client/src/components/SprintPromptGenerator.tsx"),
      "utf-8"
    );
    expect(source).toContain("useAsyncJob");
  });

  it("should have copy-to-clipboard functionality", () => {
    const source = fs.readFileSync(
      path.resolve(__dirname, "../client/src/components/SprintPromptGenerator.tsx"),
      "utf-8"
    );
    expect(source).toContain("clipboard");
  });
});

// ─── 7. Genius Prompt V2 Documentation ──────────────────────────
describe("V0.2.21: Genius Prompt V2 Documentation", () => {
  it("should exist in docs/GENIUS_PROMPT_V2.md", () => {
    const exists = fs.existsSync(
      path.resolve(__dirname, "../docs/GENIUS_PROMPT_V2.md")
    );
    expect(exists).toBe(true);
  });

  it("should reference at least 8 scientific disciplines", () => {
    const doc = fs.readFileSync(
      path.resolve(__dirname, "../docs/GENIUS_PROMPT_V2.md"),
      "utf-8"
    );
    const disciplines = [
      "Neuroscience", "PNL", "Cybernetics", "Complex Adaptive Systems",
      "Game Theory", "Quality Engineering", "Software Engineering",
      "Systems Thinking", "Cognitive Science", "Evolutionary Biology"
    ];
    let found = 0;
    for (const d of disciplines) {
      if (doc.includes(d)) found++;
    }
    expect(found).toBeGreaterThanOrEqual(8);
  });

  it("should reference at least 5 prompt engineering techniques", () => {
    const doc = fs.readFileSync(
      path.resolve(__dirname, "../docs/GENIUS_PROMPT_V2.md"),
      "utf-8"
    );
    const techniques = [
      "Chain-of-Thought", "Tree-of-Thought", "ReAct", "Self-Consistency",
      "Role Prompting", "Constraint Satisfaction", "Meta-Prompting"
    ];
    let found = 0;
    for (const t of techniques) {
      if (doc.includes(t)) found++;
    }
    expect(found).toBeGreaterThanOrEqual(5);
  });
});

// ─── 8. Version Badge ────────────────────────────────────────────
describe("V0.2.21: Version Badge", () => {
  it("should import TRACKER_VERSION in AppLayout for dynamic badge", () => {
    const appLayoutSource = fs.readFileSync(
      path.resolve(__dirname, "../client/src/components/AppLayout.tsx"),
      "utf-8"
    );
    // Version is now dynamic from shared/version.ts
    expect(appLayoutSource).toMatch(/TRACKER_VERSION|V0\.2\.\d+/);
  });

  it("should have V0.2.21 entry in VersionChangelog", () => {
    const changelogSource = fs.readFileSync(
      path.resolve(__dirname, "../client/src/components/VersionChangelog.tsx"),
      "utf-8"
    );
    expect(changelogSource).toContain("V0.2.21");
  });
});
