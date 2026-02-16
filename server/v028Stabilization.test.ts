/**
 * V0.2.18 — STABILIZATION Tests
 *
 * Validates the fixes for:
 * 1. SSE unified connection (SseProvider)
 * 2. DB Job Queue timeout and stale recovery
 * 3. Error capture filtering
 * 4. SprintRebalancing empty array guard
 * 5. Version badge update
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { sprints } from "../client/src/lib/sprints";

// ── 1. DB Job Queue Tests ──
describe("V0.2.18: DB Job Queue — Timeout & Recovery", () => {
  it("should export withTimeout-protected runAsDbJob", async () => {
    const mod = await import("./dbJobQueue");
    expect(mod.runAsDbJob).toBeDefined();
    expect(typeof mod.runAsDbJob).toBe("function");
  });

  it("should export stale job cleanup", async () => {
    const mod = await import("./dbJobQueue");
    expect(mod.cleanupOldJobs).toBeDefined();
    expect(mod.startJobCleanupInterval).toBeDefined();
  });

  it("should export SSE broadcast hook setter", async () => {
    const mod = await import("./dbJobQueue");
    expect(mod.setJobBroadcastFn).toBeDefined();
    expect(typeof mod.setJobBroadcastFn).toBe("function");
  });

  it("setJobBroadcastFn should accept a function without throwing", async () => {
    const mod = await import("./dbJobQueue");
    const mockBroadcast = vi.fn();
    expect(() => mod.setJobBroadcastFn(mockBroadcast)).not.toThrow();
  });
});

// ── 2. SSE Server Tests ──
describe("V0.2.18: SSE Server — Heartbeat & Retry", () => {
  it("should have heartbeat interval of 10s (not 15s)", async () => {
    const fs = await import("fs");
    const content = fs.readFileSync("server/sseServer.ts", "utf-8");
    expect(content).toContain("10_000");
    expect(content).not.toContain("HEARTBEAT_INTERVAL_MS = 15_000");
  });

  it("should send retry directive in SSE handshake", async () => {
    const fs = await import("fs");
    const content = fs.readFileSync("server/sseServer.ts", "utf-8");
    expect(content).toContain("retry: 5000");
  });

  it("should wire up job broadcast function", async () => {
    const fs = await import("fs");
    const content = fs.readFileSync("server/sseServer.ts", "utf-8");
    expect(content).toContain("setJobBroadcastFn(broadcastEvent)");
  });

  it("should start job cleanup interval", async () => {
    const fs = await import("fs");
    const content = fs.readFileSync("server/sseServer.ts", "utf-8");
    expect(content).toContain("startJobCleanupInterval()");
  });
});

// ── 3. SseContext (Unified Connection) Tests ──
describe("V0.2.18: SseContext — Unified Connection", () => {
  it("SseContext should exist and export SseProvider", async () => {
    const fs = await import("fs");
    const content = fs.readFileSync("client/src/contexts/SseContext.tsx", "utf-8");
    expect(content).toContain("export function SseProvider");
    expect(content).toContain("export function useSseConnection");
  });

  it("SseContext should create only ONE EventSource", async () => {
    const fs = await import("fs");
    const content = fs.readFileSync("client/src/contexts/SseContext.tsx", "utf-8");
    // Should have exactly one new EventSource call
    const matches = content.match(/new EventSource/g);
    expect(matches).toHaveLength(1);
  });

  it("SseContext should dispatch sona-job-completed events", async () => {
    const fs = await import("fs");
    const content = fs.readFileSync("client/src/contexts/SseContext.tsx", "utf-8");
    expect(content).toContain("sona-job-completed");
  });

  it("SseContext should implement progressive reconnection", async () => {
    const fs = await import("fs");
    const content = fs.readFileSync("client/src/contexts/SseContext.tsx", "utf-8");
    expect(content).toContain("RECONNECT_DELAYS");
    expect(content).toContain("exponential");
    // Should have multiple delays
    expect(content).toContain("2000");
    expect(content).toContain("25000");
  });

  it("WsStatusIndicator should consume SseContext (not create own EventSource)", async () => {
    const fs = await import("fs");
    const content = fs.readFileSync("client/src/components/WsStatusIndicator.tsx", "utf-8");
    expect(content).toContain("useSseConnection");
    expect(content).not.toContain("new EventSource");
  });

  it("useAgentWebSocket should consume SseContext (not create own EventSource)", async () => {
    const fs = await import("fs");
    const content = fs.readFileSync("client/src/hooks/useAgentWebSocket.ts", "utf-8");
    expect(content).toContain("useSseConnection");
    expect(content).not.toContain("new EventSource");
  });
});

// ── 4. Error Capture Filtering Tests ──
describe("V0.2.18: Error Capture — Transient Error Filtering", () => {
  it("should skip 'Service Unavailable' errors", async () => {
    const fs = await import("fs");
    const content = fs.readFileSync("client/src/hooks/useErrorCapture.ts", "utf-8");
    expect(content).toContain("Service Unavailable");
  });

  it("should skip 'Failed to fetch' errors", async () => {
    const fs = await import("fs");
    const content = fs.readFileSync("client/src/hooks/useErrorCapture.ts", "utf-8");
    expect(content).toContain("Failed to fetch");
  });

  it("should skip 'Unexpected end of JSON' errors", async () => {
    const fs = await import("fs");
    const content = fs.readFileSync("client/src/hooks/useErrorCapture.ts", "utf-8");
    expect(content).toContain("Unexpected end of JSON");
  });

  it("should skip job poll errors", async () => {
    const fs = await import("fs");
    const content = fs.readFileSync("client/src/hooks/useErrorCapture.ts", "utf-8");
    // Should skip queries containing "jobs"
    expect(content).toContain('"jobs"');
  });
});

// ── 5. SprintRebalancing Guard Tests ──
describe("V0.2.18: SprintRebalancing — Empty Array Guard", () => {
  it("should guard Math.max with sprintData.length check", async () => {
    const fs = await import("fs");
    const content = fs.readFileSync("client/src/pages/SprintRebalancing.tsx", "utf-8");
    expect(content).toContain("sprintData.length > 0 ? Math.max");
    expect(content).toContain("sprintData.length > 0 ? Math.min");
  });
});

// ── 6. useAsyncJob Improvements Tests ──
describe("V0.2.18: useAsyncJob — Timeout & SSE Integration", () => {
  it("should listen for sona-job-completed events", async () => {
    const fs = await import("fs");
    const content = fs.readFileSync("client/src/hooks/useAsyncJob.ts", "utf-8");
    expect(content).toContain("sona-job-completed");
  });

  it("should have MAX_POLL_DURATION constant", async () => {
    const fs = await import("fs");
    const content = fs.readFileSync("client/src/hooks/useAsyncJob.ts", "utf-8");
    expect(content).toContain("MAX_POLL_DURATION");
    expect(content).toContain("360_000");
  });

  it("should handle Unexpected end of JSON errors", async () => {
    const fs = await import("fs");
    const content = fs.readFileSync("client/src/hooks/useAsyncJob.ts", "utf-8");
    expect(content).toContain("Unexpected end of JSON");
  });

  it("should handle Unexpected token errors", async () => {
    const fs = await import("fs");
    const content = fs.readFileSync("client/src/hooks/useAsyncJob.ts", "utf-8");
    expect(content).toContain("Unexpected token");
  });
});

// ── 7. AIInsightsPanel Error State Tests ──
describe("V0.2.18: AIInsightsPanel — Error State Display", () => {
  it("should display error state with retry button", async () => {
    const fs = await import("fs");
    const content = fs.readFileSync("client/src/components/AIInsightsPanel.tsx", "utf-8");
    expect(content).toContain("Analysis Failed");
    expect(content).toContain("Retry Analysis");
    expect(content).toContain("asyncJob.error");
  });
});

// ── 8. Version Badge Tests ──
describe("V0.2.30: Version Badge", () => {
  it("should import TRACKER_VERSION in AppLayout", async () => {
    const fs = await import("fs");
    const content = fs.readFileSync("client/src/components/AppLayout.tsx", "utf-8");
    expect(content).toContain("TRACKER_VERSION");
  });

  it("should have current version as first changelog entry", async () => {
    const fs = await import("fs");
    const content = fs.readFileSync("client/src/components/VersionChangelog.tsx", "utf-8");
    const firstVersionMatch = content.match(/version:\s*"(V[\d.]+)"/);
    // Dynamic check: first entry should match TRACKER_VERSION from version.ts
    const versionTs = fs.readFileSync("shared/version.ts", "utf-8");
    const currentVersion = versionTs.match(/TRACKER_VERSION\s*=\s*"(V[\d.]+)"/);
    expect(firstVersionMatch?.[1]).toBe(currentVersion?.[1]);
  });
});

// ── 9. Sprint Data Integrity ──
describe("V0.2.18: Sprint Data Integrity", () => {
  it("should have 185 total tasks across all sprints (164 tasks + 20 approval gates + ST2-T9)", () => {
    const totalTasks = sprints.reduce((sum, s) => sum + s.tasks.length, 0);
    expect(totalTasks).toBe(185);
  });

  it("should have 20 sprints", () => {
    expect(sprints.length).toBe(20);
  });
});
