import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

const T = 30_000; // 30s timeout for LLM-backed endpoints

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): { ctx: TrpcContext } {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user",
    email: "test@quantum.dev",
    name: "Test User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };

  return { ctx };
}

describe("priorityActions.engineReview", () => {
  it("returns a structured engine review analysis with intent and socratic engines", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.priorityActions.engineReview();

    expect(result).toHaveProperty("intentEngines");
    expect(result.intentEngines).toHaveProperty("current");
    expect(Array.isArray(result.intentEngines.current)).toBe(true);
    expect(result.intentEngines.current.length).toBeGreaterThan(0);

    const firstEngine = result.intentEngines.current[0];
    expect(firstEngine).toHaveProperty("name");
    expect(firstEngine).toHaveProperty("type");
    expect(firstEngine).toHaveProperty("callerCount");
    expect(firstEngine).toHaveProperty("issues");
    expect(Array.isArray(firstEngine.issues)).toBe(true);

    expect(result.intentEngines).toHaveProperty("consolidationPlan");
    expect(Array.isArray(result.intentEngines.consolidationPlan)).toBe(true);

    expect(result).toHaveProperty("socraticEngines");
    expect(result.socraticEngines).toHaveProperty("current");
    expect(Array.isArray(result.socraticEngines.current)).toBe(true);

    expect(result).toHaveProperty("riskMatrix");
    expect(Array.isArray(result.riskMatrix)).toBe(true);

    expect(result).toHaveProperty("crossDependencies");
    expect(Array.isArray(result.crossDependencies)).toBe(true);
  }, T);

  it("returns consolidation plan steps with phase, action, timeline, and risk", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.priorityActions.engineReview();

    const plan = result.intentEngines.consolidationPlan;
    expect(plan.length).toBeGreaterThan(0);

    const firstStep = plan[0];
    expect(firstStep).toHaveProperty("phase");
    expect(firstStep).toHaveProperty("action");
    expect(firstStep).toHaveProperty("timeline");
    expect(firstStep).toHaveProperty("risk");
  }, T);
});

describe("priorityActions.taxonomyAudit", () => {
  it("returns a structured taxonomy audit with current state and canonical definitions", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.priorityActions.taxonomyAudit();

    expect(result).toHaveProperty("currentState");
    expect(result.currentState).toHaveProperty("totalVariants");
    expect(result.currentState).toHaveProperty("canonicalCells");
    expect(result.currentState).toHaveProperty("entropyScore");
    expect(result.currentState.totalVariants).toBe(22);
    expect(result.currentState.canonicalCells).toBe(5);

    expect(result.currentState).toHaveProperty("variants");
    expect(Array.isArray(result.currentState.variants)).toBe(true);
    expect(result.currentState.variants.length).toBeGreaterThan(0);

    const firstVariant = result.currentState.variants[0];
    expect(firstVariant).toHaveProperty("variant");
    expect(firstVariant).toHaveProperty("canonicalCell");
    expect(firstVariant).toHaveProperty("agentCount");
  }, T);

  it("returns canonical definitions for all 5 cells", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.priorityActions.taxonomyAudit();

    expect(result).toHaveProperty("canonicalDefinitions");
    expect(Array.isArray(result.canonicalDefinitions)).toBe(true);
    expect(result.canonicalDefinitions.length).toBe(5);

    const cells = result.canonicalDefinitions.map((d: any) => d.cell);
    expect(cells).toContain("CREATIVE");
    expect(cells).toContain("ANALYTICAL");
    expect(cells).toContain("GOVERNANCE");
    expect(cells).toContain("EMOTIONAL");
    expect(cells).toContain("TECHNICAL");
  }, T);

  it("returns migration plan and enforcement rules", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.priorityActions.taxonomyAudit();

    expect(result).toHaveProperty("migrationPlan");
    expect(Array.isArray(result.migrationPlan)).toBe(true);
    expect(result.migrationPlan.length).toBeGreaterThan(0);

    expect(result).toHaveProperty("enforcementRules");
    expect(Array.isArray(result.enforcementRules)).toBe(true);
    expect(result.enforcementRules.length).toBeGreaterThan(0);
  }, T);
});

describe("priorityActions.emotionalFramework", () => {
  it("returns a structured emotional framework analysis with current and target architecture", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.priorityActions.emotionalFramework();

    expect(result).toHaveProperty("currentArchitecture");
    expect(Array.isArray(result.currentArchitecture)).toBe(true);
    expect(result.currentArchitecture.length).toBeGreaterThan(0);

    const firstFile = result.currentArchitecture[0];
    expect(firstFile).toHaveProperty("file");
    expect(firstFile).toHaveProperty("responsibility");
    expect(firstFile).toHaveProperty("issues");
    expect(firstFile).toHaveProperty("llmCalls");

    expect(result).toHaveProperty("targetArchitecture");
    expect(result.targetArchitecture).toHaveProperty("moduleName");
    expect(result.targetArchitecture).toHaveProperty("publicAPI");
    expect(Array.isArray(result.targetArchitecture.publicAPI)).toBe(true);
  }, T);

  it("returns performance impact metrics", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.priorityActions.emotionalFramework();

    expect(result).toHaveProperty("performanceImpact");
    expect(result.performanceImpact).toHaveProperty("currentLLMCalls");
    expect(result.performanceImpact).toHaveProperty("targetLLMCalls");
    expect(result.performanceImpact).toHaveProperty("latencyReduction");
    expect(result.performanceImpact.targetLLMCalls).toBeLessThan(result.performanceImpact.currentLLMCalls);
  }, T);

  it("returns scientific foundation references", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.priorityActions.emotionalFramework();

    expect(result).toHaveProperty("scientificFoundation");
    expect(Array.isArray(result.scientificFoundation)).toBe(true);
    expect(result.scientificFoundation.length).toBeGreaterThan(0);

    const firstRef = result.scientificFoundation[0];
    expect(firstRef).toHaveProperty("theory");
    expect(firstRef).toHaveProperty("author");
    expect(firstRef).toHaveProperty("application");
  }, T);
});

describe("priorityActions.componentAudit", () => {
  it("returns a structured component audit with duplicated and unique components", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.priorityActions.componentAudit();

    expect(result).toHaveProperty("duplicatedComponents");
    expect(Array.isArray(result.duplicatedComponents)).toBe(true);
    expect(result.duplicatedComponents.length).toBeGreaterThan(0);

    const firstComp = result.duplicatedComponents[0];
    expect(firstComp).toHaveProperty("name");
    expect(firstComp).toHaveProperty("sonamusicVersion");
    expect(firstComp).toHaveProperty("governanceVersion");
    expect(firstComp).toHaveProperty("recommendation");
    expect(firstComp).toHaveProperty("mergeComplexity");

    expect(result).toHaveProperty("uniqueComponents");
    expect(Array.isArray(result.uniqueComponents)).toBe(true);
  }, T);

  it("returns package structure and monorepo setup", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.priorityActions.componentAudit();

    expect(result).toHaveProperty("packageStructure");
    expect(result.packageStructure).toHaveProperty("name");
    expect(result.packageStructure).toHaveProperty("exports");
    expect(Array.isArray(result.packageStructure.exports)).toBe(true);

    expect(result).toHaveProperty("monorepoSetup");
    expect(Array.isArray(result.monorepoSetup)).toBe(true);
    expect(result.monorepoSetup.length).toBeGreaterThan(0);
  }, T);
});

describe("priorityActions.governanceReview", () => {
  it("returns a structured governance review with dependency chain and prerequisite gaps", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.priorityActions.governanceReview();

    expect(result).toHaveProperty("currentDependencyChain");
    expect(Array.isArray(result.currentDependencyChain)).toBe(true);
    expect(result.currentDependencyChain.length).toBeGreaterThan(0);

    const firstChain = result.currentDependencyChain[0];
    expect(firstChain).toHaveProperty("sprint");
    expect(firstChain).toHaveProperty("dependsOn");
    expect(firstChain).toHaveProperty("status");
    expect(firstChain).toHaveProperty("readiness");

    expect(result).toHaveProperty("prerequisiteGaps");
    expect(Array.isArray(result.prerequisiteGaps)).toBe(true);
  }, T);

  it("returns re-sequenced roadmap with prerequisite gates", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.priorityActions.governanceReview();

    expect(result).toHaveProperty("resequencedRoadmap");
    expect(Array.isArray(result.resequencedRoadmap)).toBe(true);
    expect(result.resequencedRoadmap.length).toBeGreaterThan(0);

    const firstItem = result.resequencedRoadmap[0];
    expect(firstItem).toHaveProperty("order");
    expect(firstItem).toHaveProperty("sprint");
    expect(firstItem).toHaveProperty("rationale");
    expect(firstItem).toHaveProperty("prerequisiteGate");
  }, T);

  it("returns risk matrix and foundational priorities", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.priorityActions.governanceReview();

    expect(result).toHaveProperty("riskMatrix");
    expect(Array.isArray(result.riskMatrix)).toBe(true);

    expect(result).toHaveProperty("foundationalPriorities");
    expect(Array.isArray(result.foundationalPriorities)).toBe(true);
    expect(result.foundationalPriorities.length).toBeGreaterThan(0);

    const firstPriority = result.foundationalPriorities[0];
    expect(firstPriority).toHaveProperty("priority");
    expect(firstPriority).toHaveProperty("action");
    expect(firstPriority).toHaveProperty("sprint");
    expect(firstPriority).toHaveProperty("justification");
  }, T);
});
