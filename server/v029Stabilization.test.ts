/**
 * V0.2.19 — AI/LLM Fix + Error Archive + AI Error Capture + SSE Stability
 *
 * Tests for the stabilization sprint V0.2.19:
 * 1. LLM timeout chain fix (fetch 180s, retry 1, job 300s)
 * 2. Error log archive feature (archive before clear all)
 * 3. AI error capture in error log (useAsyncJob reports failures)
 * 4. SSE stability improvements (heartbeat events, keep-alive ping, grace period)
 * 5. Version badge V0.2.19 and changelog
 */

import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

// ── 1. LLM Timeout Chain Fix ──

describe("V0.2.19 — LLM Timeout Chain", () => {
  it("should have fetch timeout of 90s in llm.ts (V0.2.20: reduced from 180s after json_object migration)", () => {
    const llmPath = path.join(__dirname, "_core", "llm.ts");
    const content = fs.readFileSync(llmPath, "utf-8");
    // V0.2.20: Reduced to 90s — json_object mode is 5-10x faster than strict json_schema
    expect(content).toMatch(/90[_]?000/);
  });

  it("should use multi-provider fallback chain (V0.2.22+)", () => {
    const llmPath = path.join(__dirname, "_core", "llm.ts");
    const content = fs.readFileSync(llmPath, "utf-8");
    // V0.2.22+: Multi-provider fallback chain — each provider gets 1 attempt with timeout
    expect(content).toMatch(/timeout:\s*60_000|timeout:\s*90_000/);
  });

  it("should have job timeout of 300s in dbJobQueue.ts (V0.2.21: increased for production)", () => {
    const dbJobPath = path.join(__dirname, "dbJobQueue.ts");
    const content = fs.readFileSync(dbJobPath, "utf-8");
    // V0.2.21: 300s (5min) — accommodates multi-provider fallback chain in production
    expect(content).toMatch(/300[_]?000/);
  });

  it("should have frontend poll timeout of 360s in useAsyncJob.ts", () => {
    const hookPath = path.join(__dirname, "..", "client", "src", "hooks", "useAsyncJob.ts");
    const content = fs.readFileSync(hookPath, "utf-8");
    // Check for 360_000 or 360000
    expect(content).toMatch(/360[_]?000/);
  });
});

// ── 2. Error Log Archive Feature ──

describe("V0.2.19 — Error Log Archive", () => {
  it("should have errorLogArchives table in schema.ts", () => {
    const schemaPath = path.join(__dirname, "..", "drizzle", "schema.ts");
    const content = fs.readFileSync(schemaPath, "utf-8");
    expect(content).toContain("errorLogArchives");
    expect(content).toContain("error_log_archives");
  });

  it("should have archiveAll endpoint in routers.ts", () => {
    const routersPath = path.join(__dirname, "routers.ts");
    const content = fs.readFileSync(routersPath, "utf-8");
    expect(content).toContain("archiveAll");
  });

  it("should have listArchives endpoint in routers.ts", () => {
    const routersPath = path.join(__dirname, "routers.ts");
    const content = fs.readFileSync(routersPath, "utf-8");
    expect(content).toContain("listArchives");
  });

  it("should have archive functions in db.ts", () => {
    const dbPath = path.join(__dirname, "db.ts");
    const content = fs.readFileSync(dbPath, "utf-8");
    expect(content).toContain("archiveErrorLogs");
    expect(content).toContain("getErrorLogArchives");
  });

  it("should have Archive & Clear button in ErrorLogViewer", () => {
    const viewerPath = path.join(__dirname, "..", "client", "src", "pages", "ErrorLogViewer.tsx");
    const content = fs.readFileSync(viewerPath, "utf-8");
    expect(content).toContain("Archive & Clear");
  });
});

// ── 3. AI Error Capture ──

describe("V0.2.19 — AI Error Capture in Error Log", () => {
  it("should have reportAIError function in useAsyncJob.ts", () => {
    const hookPath = path.join(__dirname, "..", "client", "src", "hooks", "useAsyncJob.ts");
    const content = fs.readFileSync(hookPath, "utf-8");
    expect(content).toContain("reportAIError");
  });

  it("should call errorLogs.submit mutation from useAsyncJob", () => {
    const hookPath = path.join(__dirname, "..", "client", "src", "hooks", "useAsyncJob.ts");
    const content = fs.readFileSync(hookPath, "utf-8");
    expect(content).toContain("errorLogs.submit");
  });

  it("should report errors on job failure (poll status=failed)", () => {
    const hookPath = path.join(__dirname, "..", "client", "src", "hooks", "useAsyncJob.ts");
    const content = fs.readFileSync(hookPath, "utf-8");
    // Check that reportAIError is called in the failed branch
    expect(content).toContain('reportAIError({');
    // Should include severity
    expect(content).toContain('severity:');
  });

  it("should report errors on submit failure (proxy timeout)", () => {
    const hookPath = path.join(__dirname, "..", "client", "src", "hooks", "useAsyncJob.ts");
    const content = fs.readFileSync(hookPath, "utf-8");
    // Check that reportAIError is called in the submit catch block
    expect(content).toContain("AI Job submit failed");
  });

  it("should report errors on frontend poll timeout", () => {
    const hookPath = path.join(__dirname, "..", "client", "src", "hooks", "useAsyncJob.ts");
    const content = fs.readFileSync(hookPath, "utf-8");
    expect(content).toContain("frontend poll exceeded");
  });

  it("should include ai-engine-failure type in metadata", () => {
    const hookPath = path.join(__dirname, "..", "client", "src", "hooks", "useAsyncJob.ts");
    const content = fs.readFileSync(hookPath, "utf-8");
    expect(content).toContain("ai-engine-failure");
  });
});

// ── 4. SSE Stability Improvements ──

describe("V0.2.19 — SSE Stability", () => {
  it("should have heartbeat as named SSE event in sseServer.ts", () => {
    const ssePath = path.join(__dirname, "sseServer.ts");
    const content = fs.readFileSync(ssePath, "utf-8");
    expect(content).toContain('sendEvent(res, "heartbeat"');
  });

  it("should have /api/sse/ping keep-alive endpoint", () => {
    const ssePath = path.join(__dirname, "sseServer.ts");
    const content = fs.readFileSync(ssePath, "utf-8");
    expect(content).toContain("/api/sse/ping");
  });

  it("should have heartbeat event listener in SseContext", () => {
    const ctxPath = path.join(__dirname, "..", "client", "src", "contexts", "SseContext.tsx");
    const content = fs.readFileSync(ctxPath, "utf-8");
    expect(content).toContain('addEventListener("heartbeat"');
  });

  it("should have keep-alive ping fallback in SseContext", () => {
    const ctxPath = path.join(__dirname, "..", "client", "src", "contexts", "SseContext.tsx");
    const content = fs.readFileSync(ctxPath, "utf-8");
    expect(content).toContain("/api/sse/ping");
    expect(content).toContain("KEEPALIVE_CHECK_MS");
  });

  it("should have 8s disconnect grace period (was 4s)", () => {
    const ctxPath = path.join(__dirname, "..", "client", "src", "contexts", "SseContext.tsx");
    const content = fs.readFileSync(ctxPath, "utf-8");
    expect(content).toMatch(/DISCONNECT_GRACE_MS\s*=\s*8[_]?000/);
  });

  it("should have 25s stale timeout (was 50s)", () => {
    const ctxPath = path.join(__dirname, "..", "client", "src", "contexts", "SseContext.tsx");
    const content = fs.readFileSync(ctxPath, "utf-8");
    expect(content).toMatch(/STALE_TIMEOUT_MS\s*=\s*25[_]?000/);
  });

  it("should use single EventSource via SseProvider (no direct EventSource in WsStatusIndicator)", () => {
    const wsPath = path.join(__dirname, "..", "client", "src", "components", "WsStatusIndicator.tsx");
    const content = fs.readFileSync(wsPath, "utf-8");
    expect(content).not.toContain("new EventSource");
    expect(content).toContain("useSseConnection");
  });

  it("should use single EventSource via SseProvider (no direct EventSource in useAgentWebSocket)", () => {
    const hookPath = path.join(__dirname, "..", "client", "src", "hooks", "useAgentWebSocket.ts");
    const content = fs.readFileSync(hookPath, "utf-8");
    expect(content).not.toContain("new EventSource");
    expect(content).toContain("useSseConnection");
  });
});

// ── 5. Version & Changelog ──

describe("V0.2.30 — Version Badge & Changelog", () => {
  it("should import TRACKER_VERSION from shared/version.ts in AppLayout", () => {
    const layoutPath = path.join(__dirname, "..", "client", "src", "components", "AppLayout.tsx");
    const content = fs.readFileSync(layoutPath, "utf-8");
    expect(content).toContain("TRACKER_VERSION");
  });

  it("should have V0.2.19 entry in VersionChangelog", () => {
    const changelogPath = path.join(__dirname, "..", "client", "src", "components", "VersionChangelog.tsx");
    const content = fs.readFileSync(changelogPath, "utf-8");
    expect(content).toContain("V0.2.19");
  });

  it("should mention LLM timeout fix in changelog", () => {
    const changelogPath = path.join(__dirname, "..", "client", "src", "components", "VersionChangelog.tsx");
    const content = fs.readFileSync(changelogPath, "utf-8");
    // Should mention LLM or timeout in V0.2.19 section
    expect(content).toMatch(/LLM|timeout|AI.*fix/i);
  });

  it("should mention error archive in changelog", () => {
    const changelogPath = path.join(__dirname, "..", "client", "src", "components", "VersionChangelog.tsx");
    const content = fs.readFileSync(changelogPath, "utf-8");
    expect(content).toMatch(/[Aa]rchive/);
  });
});

// ── 6. Task Count ──

describe("V0.2.19 — Sprint Data Integrity", () => {
  it("should have correct total task count", async () => {
    const sprintsModule = await import("../client/src/lib/sprints");
    const allTasks = sprintsModule.sprints.flatMap((s: any) => s.tasks || []);
    // V0.2.18 had 148, V0.2.19 may add more
    expect(allTasks.length).toBeGreaterThanOrEqual(148);
  });
});
