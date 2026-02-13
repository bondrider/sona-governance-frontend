import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock the LLM module
vi.mock("./_core/llm", () => ({
  invokeLLM: vi.fn(),
}));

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

describe("aiBucketList", () => {
  let caller: ReturnType<typeof appRouter.createCaller>;

  beforeEach(() => {
    vi.clearAllMocks();
    caller = appRouter.createCaller(createPublicContext());
  });

  describe("generateMoSCoW", () => {
    it("returns MoSCoW structure with fallback when LLM fails", async () => {
      // LLM is mocked to throw, so fallback should kick in
      const { invokeLLM } = await import("./_core/llm");
      (invokeLLM as any).mockRejectedValue(new Error("LLM unavailable"));

      const result = await caller.aiBucketList.generateMoSCoW({});

      expect(result).toHaveProperty("mustHave");
      expect(result).toHaveProperty("shouldHave");
      expect(result).toHaveProperty("niceToHave");
      expect(result).toHaveProperty("analysisContext");
      expect(result).toHaveProperty("roadmapGaps");
      expect(result).toHaveProperty("generatedAt");
      expect(Array.isArray(result.mustHave)).toBe(true);
      expect(Array.isArray(result.shouldHave)).toBe(true);
      expect(Array.isArray(result.niceToHave)).toBe(true);
    });

    it("returns parsed LLM response when successful", async () => {
      const { invokeLLM } = await import("./_core/llm");
      const mockResponse = {
        mustHave: [{ title: "Test Must Have", description: "desc", category: "technical", targetSprint: "S1", rationale: "reason", alignmentScore: 90, effort: "medium", impact: "high" }],
        shouldHave: [{ title: "Test Should Have", description: "desc", category: "ux", targetSprint: "S2", rationale: "reason", alignmentScore: 75, effort: "small", impact: "medium" }],
        niceToHave: [],
        analysisContext: "Test analysis",
        roadmapGaps: ["Gap 1"],
      };
      (invokeLLM as any).mockResolvedValue({
        choices: [{ message: { content: JSON.stringify(mockResponse) } }],
      });

      const result = await caller.aiBucketList.generateMoSCoW({ focusArea: "architecture" });

      expect(result.mustHave).toHaveLength(1);
      expect(result.mustHave[0].title).toBe("Test Must Have");
      expect(result.shouldHave).toHaveLength(1);
      expect(result.analysisContext).toBe("Test analysis");
      expect(result.generatedAt).toBeDefined();
    });
  });

  describe("analyzePrompt", () => {
    it("returns analysis structure with fallback when LLM fails", async () => {
      const { invokeLLM } = await import("./_core/llm");
      (invokeLLM as any).mockRejectedValue(new Error("LLM unavailable"));

      const result = await caller.aiBucketList.analyzePrompt({ userPrompt: "Add notifications" });

      expect(result).toHaveProperty("interpretation");
      expect(result).toHaveProperty("alignmentAssessment");
      expect(result).toHaveProperty("suggestions");
      expect(result).toHaveProperty("driftWarnings");
      expect(result).toHaveProperty("antiDriftGuards");
      expect(result).toHaveProperty("generatedAt");
    });

    it("returns parsed LLM analysis when successful", async () => {
      const { invokeLLM } = await import("./_core/llm");
      const mockResponse = {
        interpretation: "User wants push notifications",
        alignmentAssessment: { score: 80, verdict: "ALIGNED", explanation: "Fits with S5" },
        suggestions: [{
          title: "Push Notification System",
          description: "Implement WebSocket-based push notifications",
          category: "technical",
          moscowPriority: "should-have",
          targetSprint: "S5",
          rationale: "Enhances real-time awareness",
          alignmentScore: 80,
          effort: "medium",
          impact: "high",
          driftRisk: "low",
        }],
        driftWarnings: ["May add complexity to S5"],
        antiDriftGuards: ["Limit scope to sprint-related notifications only"],
      };
      (invokeLLM as any).mockResolvedValue({
        choices: [{ message: { content: JSON.stringify(mockResponse) } }],
      });

      const result = await caller.aiBucketList.analyzePrompt({ userPrompt: "Add push notifications for blocked tasks" });

      expect(result.interpretation).toBe("User wants push notifications");
      expect(result.alignmentAssessment.score).toBe(80);
      expect(result.suggestions).toHaveLength(1);
      expect(result.suggestions[0].driftRisk).toBe("low");
    });
  });

  describe("refineEntry", () => {
    it("returns refinement structure with fallback when LLM fails", async () => {
      const { invokeLLM } = await import("./_core/llm");
      (invokeLLM as any).mockRejectedValue(new Error("LLM unavailable"));

      const result = await caller.aiBucketList.refineEntry({ title: "Add feature X" });

      expect(result).toHaveProperty("refinedTitle");
      expect(result).toHaveProperty("refinedDescription");
      expect(result).toHaveProperty("category");
      expect(result).toHaveProperty("moscowPriority");
      expect(result).toHaveProperty("priority");
      expect(result).toHaveProperty("alignmentScore");
      expect(result).toHaveProperty("driftRisk");
      expect(result).toHaveProperty("generatedAt");
      expect(result.refinedTitle).toBe("Add feature X");
    });

    it("returns refined entry when LLM succeeds", async () => {
      const { invokeLLM } = await import("./_core/llm");
      const mockResponse = {
        refinedTitle: "Implement Feature X with Anti-Drift Guards",
        refinedDescription: "Detailed aligned description",
        category: "technical",
        moscowPriority: "should-have",
        priority: "high",
        targetSprint: "S3",
        tags: ["architecture", "anti-drift"],
        alignmentScore: 85,
        driftRisk: "low",
        refinementNotes: "Refined to align with S3 focus",
        originalAnalysis: "Original was too vague",
      };
      (invokeLLM as any).mockResolvedValue({
        choices: [{ message: { content: JSON.stringify(mockResponse) } }],
      });

      const result = await caller.aiBucketList.refineEntry({ title: "Add feature X", description: "Some feature" });

      expect(result.refinedTitle).toBe("Implement Feature X with Anti-Drift Guards");
      expect(result.alignmentScore).toBe(85);
      expect(result.tags).toContain("anti-drift");
    });
  });
});

describe("versionSnapshots", () => {
  let caller: ReturnType<typeof appRouter.createCaller>;

  beforeEach(() => {
    caller = appRouter.createCaller(createPublicContext());
  });

  describe("list", () => {
    it("returns an array of snapshots", async () => {
      const result = await caller.versionSnapshots.list();
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe("getByTag", () => {
    it("returns null for non-existent tag", async () => {
      const result = await caller.versionSnapshots.getByTag({ versionTag: "v999.999.999" });
      expect(result).toBeNull();
    });
  });

  describe("compare", () => {
    it("returns error when snapshots not found", async () => {
      const result = await caller.versionSnapshots.compare({ versionA: "v0.0.0", versionB: "v0.0.1" });
      expect(result.error).toBeDefined();
      expect(result.diff).toBeNull();
    });
  });
});
