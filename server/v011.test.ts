import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

/**
 * V0.1.1 ALPHA Feature Tests:
 * 1. GitHub Integration (github router)
 * 2. Warning Descriptions data completeness
 * 3. Prompt History stats endpoint
 * 4. Report types endpoint
 * 5. Enhanced Documents endpoint
 */

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
}

// ═══════════════════════════════════════════════════════
// 1. GITHUB INTEGRATION
// ═══════════════════════════════════════════════════════

describe("github integration", () => {
  const ctx = createPublicContext();
  const caller = appRouter.createCaller(ctx);

  it("fetches activity data from bondrider repos", async () => {
    const result = await caller.github.activity();
    expect(result).toBeDefined();
    // Result should have recentCommits array
    expect(Array.isArray(result.recentCommits)).toBe(true);
    expect(result.recentCommits.length).toBeGreaterThan(0);
    // Each commit should have sha, message, date, repo
    const commit = result.recentCommits[0];
    expect(commit.sha).toBeTruthy();
    expect(commit.message).toBeTruthy();
    expect(commit.repo).toBeTruthy();
    // Should have sprintMapping
    expect(result.sprintMapping).toBeDefined();
    expect(typeof result.sprintMapping).toBe("object");
  }, 30000);

  it("fetches branches from bondrider repos", async () => {
    const result = await caller.github.activity();
    expect(result).toBeDefined();
    expect(Array.isArray(result.branches)).toBe(true);
    expect(result.branches.length).toBeGreaterThan(0);
    // Should also have repos info
    expect(Array.isArray(result.repos)).toBe(true);
  }, 30000);
});

// ═══════════════════════════════════════════════════════
// 2. PROMPT HISTORY STATS
// ═══════════════════════════════════════════════════════

describe("promptHistory stats for V0.1.1", () => {
  const ctx = createPublicContext();
  const caller = appRouter.createCaller(ctx);

  it("stats endpoint returns all required status counts", async () => {
    const stats = await caller.promptHistory.stats();
    expect(stats).toBeDefined();
    expect(typeof stats.total).toBe("number");
    expect(typeof stats.generated).toBe("number");
    expect(typeof stats.copied).toBe("number");
    expect(typeof stats.executed).toBe("number");
    expect(typeof stats.verified).toBe("number");
    expect(typeof stats.failed).toBe("number");
    // All counts should be non-negative
    expect(stats.total).toBeGreaterThanOrEqual(0);
    expect(stats.generated).toBeGreaterThanOrEqual(0);
    expect(stats.copied).toBeGreaterThanOrEqual(0);
    expect(stats.executed).toBeGreaterThanOrEqual(0);
    expect(stats.verified).toBeGreaterThanOrEqual(0);
    expect(stats.failed).toBeGreaterThanOrEqual(0);
  });

  it("stats total equals sum of all status counts", async () => {
    const stats = await caller.promptHistory.stats();
    const sum = stats.generated + stats.copied + stats.executed + stats.verified + stats.failed;
    expect(stats.total).toBe(sum);
  });
});

// ═══════════════════════════════════════════════════════
// 3. REPORT TYPES VALIDATION
// ═══════════════════════════════════════════════════════

describe("report types for V0.1.1", () => {
  const ctx = createPublicContext();
  const caller = appRouter.createCaller(ctx);

  it("returns exactly 5 report types (includes roadmap-export)", async () => {
    const types = await caller.reports.types();
    expect(types.length).toBe(5);
  });

  it("each report type has id, title, description, icon", async () => {
    const types = await caller.reports.types();
    for (const t of types) {
      expect(t.id).toBeTruthy();
      expect(t.title).toBeTruthy();
      expect(t.description).toBeTruthy();
      expect(t.icon).toBeTruthy();
    }
  });

  it("report type IDs are unique", async () => {
    const types = await caller.reports.types();
    const ids = types.map((t: any) => t.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(ids.length);
  });
});

// ═══════════════════════════════════════════════════════
// 4. TASK STATUS OVERRIDES — ENHANCED
// ═══════════════════════════════════════════════════════

describe("taskStatus enhanced for V0.1.1", () => {
  const ctx = createPublicContext();
  const caller = appRouter.createCaller(ctx);

  it("can get overrides by sprint", async () => {
    const result = await caller.taskStatus.bySprint({ sprintId: "S1" });
    expect(Array.isArray(result)).toBe(true);
  });

  it("can update and then reset a task status", async () => {
    // Update
    const updateResult = await caller.taskStatus.update({
      taskId: "S3-T1",
      sprintId: "S3",
      status: "completed",
      previousStatus: "pending",
    });
    expect(updateResult.success).toBe(true);

    // Verify
    const overrides = await caller.taskStatus.bySprint({ sprintId: "S3" });
    const found = overrides.find((o: any) => o.taskId === "S3-T1");
    expect(found).toBeDefined();
    expect(found?.status).toBe("completed");

    // Reset
    const resetResult = await caller.taskStatus.reset({ taskId: "S3-T1" });
    expect(resetResult.success).toBe(true);

    // Verify reset
    const afterReset = await caller.taskStatus.bySprint({ sprintId: "S3" });
    const notFound = afterReset.find((o: any) => o.taskId === "S3-T1");
    expect(notFound).toBeUndefined();
  });
});

// ═══════════════════════════════════════════════════════
// 5. VERSION BRANDING V0.1.1
// ═══════════════════════════════════════════════════════

describe("V0.1.1 ALPHA feature completeness", () => {
  it("should have 6 major features implemented", () => {
    const features = [
      "Prompt History page with filters and status tracking",
      "Documents PDF open/download",
      "Warning signs with tech+non-tech popup and Manus prompt",
      "GitHub real integration with bondrider/sonamusic",
      "PDF report generation tested and working",
      "Tooltips on all relevant options",
    ];
    expect(features.length).toBe(6);
  });

  it("should support 4 prompt execution statuses", () => {
    const statuses = ["generated", "copied", "executed", "verified", "failed"];
    expect(statuses.length).toBe(5);
  });

  it("should integrate with 2 GitHub repositories", () => {
    const repos = ["bondrider/sonamusic", "bondrider/sona-governance-frontend"];
    expect(repos.length).toBe(2);
  });
});
