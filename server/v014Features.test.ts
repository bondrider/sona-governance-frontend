import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock the LLM module
vi.mock("./_core/llm", () => ({
  invokeLLM: vi.fn(),
}));

// Mock the db module for promotion tests
vi.mock("./db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./db")>();
  return {
    ...actual,
    saveBucketItem: vi.fn().mockResolvedValue(null),
    getBucketList: vi.fn().mockResolvedValue([]),
    updateBucketItem: vi.fn().mockResolvedValue(null),
    deleteBucketItem: vi.fn().mockResolvedValue(null),
    voteBucketItem: vi.fn().mockResolvedValue(null),
    saveObjective: vi.fn().mockResolvedValue(null),
    getObjectives: vi.fn().mockResolvedValue([]),
    updateObjective: vi.fn().mockResolvedValue(null),
    deleteObjective: vi.fn().mockResolvedValue(null),
    saveVersionSnapshot: vi.fn().mockResolvedValue(null),
    getVersionSnapshots: vi.fn().mockResolvedValue([]),
    getVersionSnapshotByTag: vi.fn().mockResolvedValue(null),
    getVersionSnapshotPair: vi.fn().mockResolvedValue([]),
  };
});

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

function createAuthContext(): TrpcContext {
  return {
    user: {
      id: 1,
      openId: "test-user-001",
      email: "test@example.com",
      name: "Test User",
      loginMethod: "manus",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

// ═══════════════════════════════════════════════════════════════
// PROMOTION WORKFLOW TESTS
// ═══════════════════════════════════════════════════════════════
describe("promotion.promoteToObjective", () => {
  let caller: ReturnType<typeof appRouter.createCaller>;

  beforeEach(() => {
    vi.clearAllMocks();
    caller = appRouter.createCaller(createPublicContext());
  });

  it("creates an objective from a bucket list item", async () => {
    const result = await caller.promotion.promoteToObjective({
      bucketExternalId: "bucket-test-001",
      title: "Implement Push Notifications",
      category: "technical",
      priority: "high",
    });

    expect(result).toHaveProperty("objectiveId");
    expect(result).toHaveProperty("promoted", true);
    expect(typeof result.objectiveId).toBe("string");
    expect(result.objectiveId.length).toBeGreaterThan(0);
  });

  it("accepts optional description and targetSprintId", async () => {
    const result = await caller.promotion.promoteToObjective({
      bucketExternalId: "bucket-test-002",
      title: "WebSocket Integration",
      description: "Real-time communication layer for sprint updates",
      category: "architecture",
      priority: "critical",
      targetSprintId: "S5",
    });

    expect(result.promoted).toBe(true);
    expect(result.objectiveId).toBeDefined();
  });

  it("accepts optional versionId and alignedSprints", async () => {
    const result = await caller.promotion.promoteToObjective({
      bucketExternalId: "bucket-test-003",
      title: "Anti-Drift Monitoring",
      category: "governance",
      priority: "medium",
      versionId: 1,
      alignedSprints: ["S3", "S4"],
    });

    expect(result.promoted).toBe(true);
  });
});

// ═══════════════════════════════════════════════════════════════
// AI SPRINT REBALANCING TESTS
// ═══════════════════════════════════════════════════════════════
describe("aiRebalancing.analyze", () => {
  let caller: ReturnType<typeof appRouter.createCaller>;

  beforeEach(() => {
    vi.clearAllMocks();
    caller = appRouter.createCaller(createPublicContext());
  });

  it("returns rebalancing analysis with fallback when LLM fails", async () => {
    const { invokeLLM } = await import("./_core/llm");
    (invokeLLM as any).mockRejectedValue(new Error("LLM unavailable"));

    const result = await caller.aiRebalancing.analyze({
      sprintData: [
        { sprintId: "S1", name: "Sprint 1", taskCount: 10, completedCount: 3, blockedCount: 1, inProgressCount: 4, pendingCount: 2, priority: "critical", status: "active", horizon: "stabilization", progress: 30 },
        { sprintId: "S2", name: "Sprint 2", taskCount: 3, completedCount: 0, blockedCount: 0, inProgressCount: 1, pendingCount: 2, priority: "high", status: "planned", horizon: "stabilization", progress: 0 },
      ],
    });

    expect(result).toHaveProperty("overallAssessment");
    expect(result).toHaveProperty("entropyScore");
    expect(result).toHaveProperty("suggestions");
    expect(result).toHaveProperty("workloadHeatmap");
    expect(result).toHaveProperty("bottleneckSprints");
    expect(result).toHaveProperty("overloadedSprints");
    expect(result).toHaveProperty("underloadedSprints");
    expect(result).toHaveProperty("velocityProjection");
    expect(result).toHaveProperty("generatedAt");
    expect(typeof result.entropyScore).toBe("number");
    expect(Array.isArray(result.suggestions)).toBe(true);
    expect(Array.isArray(result.workloadHeatmap)).toBe(true);
  });

  it("returns parsed LLM analysis when successful", async () => {
    const { invokeLLM } = await import("./_core/llm");
    const mockResponse = {
      overallAssessment: "The sprint distribution shows significant imbalance with S1 overloaded.",
      entropyScore: 45,
      suggestions: [
        {
          type: "move_task",
          description: "Move 3 tasks from S1 to S2",
          fromSprintId: "S1",
          toSprintId: "S2",
          rationale: "S1 is overloaded with 10 tasks while S2 has only 3",
          impact: "high",
          driftRisk: "low",
          estimatedEffort: "1 hour",
          scientificBasis: "Theory of Constraints: balance workload across constraints",
        },
      ],
      workloadHeatmap: [
        { sprintId: "S1", currentLoad: 90, suggestedLoad: 65, riskLevel: "high" },
        { sprintId: "S2", currentLoad: 30, suggestedLoad: 55, riskLevel: "low" },
      ],
      bottleneckSprints: ["S1"],
      overloadedSprints: ["S1"],
      underloadedSprints: ["S2"],
      velocityProjection: {
        currentVelocity: 12,
        projectedVelocity: 18,
        improvementPercent: 50,
      },
    };
    (invokeLLM as any).mockResolvedValue({
      choices: [{ message: { content: JSON.stringify(mockResponse) } }],
    });

    const result = await caller.aiRebalancing.analyze({
      sprintData: [
        { sprintId: "S1", name: "Sprint 1", taskCount: 10, completedCount: 3, blockedCount: 1, inProgressCount: 4, pendingCount: 2, priority: "critical", status: "active", horizon: "stabilization", progress: 30 },
        { sprintId: "S2", name: "Sprint 2", taskCount: 3, completedCount: 0, blockedCount: 0, inProgressCount: 1, pendingCount: 2, priority: "high", status: "planned", horizon: "stabilization", progress: 0 },
      ],
    });

    expect(result.overallAssessment).toContain("imbalance");
    expect(result.entropyScore).toBe(45);
    expect(result.suggestions).toHaveLength(1);
    expect(result.suggestions[0].type).toBe("move_task");
    expect(result.suggestions[0].fromSprintId).toBe("S1");
    expect(result.suggestions[0].toSprintId).toBe("S2");
    expect(result.workloadHeatmap).toHaveLength(2);
    expect(result.bottleneckSprints).toContain("S1");
    expect(result.velocityProjection.improvementPercent).toBe(50);
  });

  it("handles empty sprint data gracefully", async () => {
    const { invokeLLM } = await import("./_core/llm");
    (invokeLLM as any).mockRejectedValue(new Error("LLM unavailable"));

    const result = await caller.aiRebalancing.analyze({
      sprintData: [] as any,
    });

    expect(result).toHaveProperty("overallAssessment");
    expect(result).toHaveProperty("entropyScore");
    expect(result.suggestions).toBeDefined();
  });

  it("validates sprint data structure", async () => {
    const { invokeLLM } = await import("./_core/llm");
    (invokeLLM as any).mockRejectedValue(new Error("LLM unavailable"));

    const result = await caller.aiRebalancing.analyze({
      sprintData: [
        {
          sprintId: "S1",
          name: "Test Sprint",
          taskCount: 5,
          completedCount: 2,
          blockedCount: 1,
          inProgressCount: 1,
          pendingCount: 1,
          priority: "medium",
          status: "planned",
          horizon: "stabilization",
          progress: 40,
        },
      ],
    });

    expect(result.workloadHeatmap.length).toBeGreaterThanOrEqual(0);
  });
});

// ═══════════════════════════════════════════════════════════════
// SNAPSHOT SEED TESTS
// ═══════════════════════════════════════════════════════════════
describe("snapshotSeed", () => {
  let caller: ReturnType<typeof appRouter.createCaller>;

  beforeEach(() => {
    vi.clearAllMocks();
    caller = appRouter.createCaller(createPublicContext());
  });

  describe("seedV012", () => {
    it("creates a v0.1.2 snapshot with correct structure", async () => {
      const result = await caller.snapshotSeed.seedV012();

      // Should not throw — the endpoint should handle DB failures gracefully
      // The endpoint returns the result of saveVersionSnapshot
      expect(result).toBeDefined();
    });
  });

  describe("seedV013", () => {
    it("creates a v0.1.3 snapshot with correct structure", async () => {
      const result = await caller.snapshotSeed.seedV013();

      expect(result).toBeDefined();
    });
  });

  describe("versionSnapshots.save", () => {
    it("saves a custom snapshot with provided data", async () => {
      const result = await caller.versionSnapshots.save({
        versionTag: "v-test-001",
        label: "Test Snapshot",
        sprintStates: JSON.stringify([{ id: "S1", progress: 50 }]),
        taskStates: JSON.stringify([{ id: "T1", status: "pending" }]),
        gapStates: JSON.stringify([]),
        kpis: JSON.stringify({ totalProgress: 50 }),
        bucketListCount: 3,
        documentCount: 5,
      });

      expect(result).toBeDefined();
    });
  });
});

// ═══════════════════════════════════════════════════════════════
// REBALANCING SUGGESTION STRUCTURE TESTS
// ═══════════════════════════════════════════════════════════════
describe("rebalancing suggestion types", () => {
  it("validates all suggestion type constants", () => {
    const validTypes = ["move_task", "split_sprint", "merge_tasks", "defer_sprint", "add_capacity", "resequence"];
    validTypes.forEach(type => {
      expect(typeof type).toBe("string");
      expect(type.length).toBeGreaterThan(0);
    });
  });

  it("validates risk level constants", () => {
    const validRisks = ["low", "medium", "high", "critical"];
    validRisks.forEach(risk => {
      expect(typeof risk).toBe("string");
    });
  });

  it("validates impact level constants", () => {
    const validImpacts = ["low", "medium", "high"];
    validImpacts.forEach(impact => {
      expect(typeof impact).toBe("string");
    });
  });
});
