import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock the LLM module and capture calls
const invokeLLMMock = vi.fn();
vi.mock("./_core/llm", () => ({
  invokeLLM: (...args: any[]) => invokeLLMMock(...args),
}));

// Mock db functions to avoid real DB calls
vi.mock("./db", () => ({
  getSprintObjectives: vi.fn().mockResolvedValue([]),
  getObjectivesBySprintId: vi.fn().mockResolvedValue([]),
  saveDocument: vi.fn().mockResolvedValue({ externalId: "test" }),
  updateDocument: vi.fn().mockResolvedValue({}),
  archiveDocument: vi.fn().mockResolvedValue({}),
  getDocuments: vi.fn().mockResolvedValue([]),
  saveContextSnapshot: vi.fn().mockResolvedValue({ id: 1 }),
  getContextSnapshots: vi.fn().mockResolvedValue([]),
  getLatestSnapshot: vi.fn().mockResolvedValue(null),
  saveBucketListItem: vi.fn().mockResolvedValue({ externalId: "test" }),
  getBucketListItems: vi.fn().mockResolvedValue([]),
  updateBucketListItem: vi.fn().mockResolvedValue({}),
  deleteBucketListItem: vi.fn().mockResolvedValue({}),
  promoteBucketToObjective: vi.fn().mockResolvedValue("obj-1"),
  getTaskStatusOverrides: vi.fn().mockResolvedValue([]),
  getTaskStatusOverridesBySprintId: vi.fn().mockResolvedValue([]),
  upsertTaskStatusOverride: vi.fn().mockResolvedValue({}),
  seedSprintsToDatabase: vi.fn().mockResolvedValue({ sprintsCreated: 0, tasksCreated: 0 }),
  getVersionSnapshots: vi.fn().mockResolvedValue([]),
  getVersionSnapshotByTag: vi.fn().mockResolvedValue(null),
  saveVersionSnapshot: vi.fn().mockResolvedValue({ id: 1 }),
  getErrorLogs: vi.fn().mockResolvedValue([]),
  getErrorLogById: vi.fn().mockResolvedValue(null),
  createErrorLog: vi.fn().mockResolvedValue({ id: 1 }),
  updateErrorLog: vi.fn().mockResolvedValue({}),
}));

vi.mock("./dbJobQueue", () => ({
  runAsDbJob: vi.fn().mockResolvedValue("job-123"),
  pollDbJob: vi.fn().mockResolvedValue(null),
}));

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

const mockLLMSuccess = (data: any) => {
  invokeLLMMock.mockResolvedValue({
    choices: [{ message: { content: JSON.stringify(data) } }],
  });
};

describe("V0.2.20 — All LLM calls use json_object (not json_schema with strict)", () => {
  let caller: ReturnType<typeof appRouter.createCaller>;

  beforeEach(() => {
    vi.clearAllMocks();
    caller = appRouter.createCaller(createPublicContext());
  });

  it("aiBucketList.generateMoSCoW uses json_object response_format", async () => {
    mockLLMSuccess({ mustHave: [], shouldHave: [], niceToHave: [], analysisContext: "test", roadmapGaps: [] });
    await caller.aiBucketList.generateMoSCoW({});
    expect(invokeLLMMock).toHaveBeenCalledTimes(1);
    const callArgs = invokeLLMMock.mock.calls[0][0];
    expect(callArgs.response_format).toEqual({ type: "json_object" });
  });

  it("aiBucketList.analyzePrompt uses json_object response_format", async () => {
    mockLLMSuccess({ interpretation: "test", alignmentAssessment: { score: 50, verdict: "ALIGNED", explanation: "ok" }, suggestions: [], driftWarnings: [], antiDriftGuards: [] });
    await caller.aiBucketList.analyzePrompt({ userPrompt: "test prompt" });
    expect(invokeLLMMock).toHaveBeenCalledTimes(1);
    const callArgs = invokeLLMMock.mock.calls[0][0];
    expect(callArgs.response_format).toEqual({ type: "json_object" });
  });

  it("aiBucketList.refineEntry uses json_object response_format", async () => {
    mockLLMSuccess({ refinedTitle: "test", refinedDescription: "test", category: "technical", moscowPriority: "should-have", priority: "medium", targetSprint: "S1", tags: [], alignmentScore: 50, driftRisk: "low", refinementNotes: "ok", originalAnalysis: "ok" });
    await caller.aiBucketList.refineEntry({ title: "test" });
    expect(invokeLLMMock).toHaveBeenCalledTimes(1);
    const callArgs = invokeLLMMock.mock.calls[0][0];
    expect(callArgs.response_format).toEqual({ type: "json_object" });
  });

  it("documents.aiAnalyze uses json_object response_format", async () => {
    mockLLMSuccess({ summary: "test", relevance: "medium", relatedSprints: [], keyInsights: [], actionItems: [], isOutdated: false, outdatedReason: null });
    await caller.documents.aiAnalyze({ title: "Test Doc", description: "desc", documentType: "technical" });
    expect(invokeLLMMock).toHaveBeenCalledTimes(1);
    const callArgs = invokeLLMMock.mock.calls[0][0];
    expect(callArgs.response_format).toEqual({ type: "json_object" });
  });

  it("context.generatePrompt uses json_object response_format", async () => {
    mockLLMSuccess({ prompt: "test", title: "test", estimatedTokens: 100, prerequisites: [], validationSteps: [] });
    await caller.context.generatePrompt({ promptType: "sprint-execution" });
    expect(invokeLLMMock).toHaveBeenCalledTimes(1);
    const callArgs = invokeLLMMock.mock.calls[0][0];
    expect(callArgs.response_format).toEqual({ type: "json_object" });
  });

  it("no json_schema or strict:true remains in routers.ts", async () => {
    const fs = await import("fs");
    const content = fs.readFileSync("/home/ubuntu/sona-sprint-tracker/server/routers.ts", "utf-8");
    expect(content).not.toContain("strict: true");
    expect(content).not.toContain("json_schema");
    // Verify json_object is used
    const jsonObjectCount = (content.match(/json_object/g) || []).length;
    expect(jsonObjectCount).toBeGreaterThanOrEqual(15);
  });
});
