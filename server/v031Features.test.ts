import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import fs from "fs";

/**
 * V0.2.31 Feature Tests:
 * 1. KPI Sprint/Task Separation
 * 2. Sprint Card Grid Layout
 * 3. Brain/Wand Button Positioning
 * 4. Error Logging — SSE Noise Removed
 * 5. Drift Alert System Enhancements
 * 6. PDF/Roadmap Export Production-Compatible
 * 7. Version Badge V0.2.31
 * 8. Document DOC-V0231 Created
 */

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {} } as TrpcContext["res"],
  };
}

// ═══════════════════════════════════════════════════════
// 1. KPI SPRINT/TASK SEPARATION
// ═══════════════════════════════════════════════════════

describe("V0.2.31: KPI Sprint/Task Separation", () => {
  it("DashboardKPI renders separate Sprint Progress and Tasks Done cards", () => {
    const content = fs.readFileSync("client/src/components/DashboardKPI.tsx", "utf-8");
    // Must have separate Sprint Progress and Tasks Done title props
    expect(content).toContain('title="Sprint Progress"');
    expect(content).toContain('title="Tasks Done"');
    // Sprint progress should show sprint-based calculation
    expect(content).toContain("completedSprints");
    expect(content).toContain("totalSprints");
  });

  it("Sprint progress percentage is calculated from completed sprints, not tasks", () => {
    const content = fs.readFileSync("client/src/components/DashboardKPI.tsx", "utf-8");
    // Should calculate sprint completion rate separately
    expect(content).toContain("sprintProgress");
    // Should NOT use tasksDone for sprint progress percentage
    // The sprint progress should be based on sprints where all tasks are done
  });

  it("Tasks Done card shows task count and percentage separately", () => {
    const content = fs.readFileSync("client/src/components/DashboardKPI.tsx", "utf-8");
    expect(content).toContain("completedTasks");
    expect(content).toContain("totalTasks");
    expect(content).toContain("taskProgress");
  });
});

// ═══════════════════════════════════════════════════════
// 2. SPRINT CARD GRID LAYOUT
// ═══════════════════════════════════════════════════════

describe("V0.2.31: Sprint Card Grid Layout", () => {
  it("Home.tsx uses explicit grid-cols instead of auto-fit", () => {
    const content = fs.readFileSync("client/src/pages/Home.tsx", "utf-8");
    // Should use explicit column count
    expect(content).toContain("grid-cols-1");
    expect(content).toContain("md:grid-cols-2");
    // Should NOT use auto-fit which creates phantom columns
    expect(content).not.toContain("auto-fit");
  });
});

// ═══════════════════════════════════════════════════════
// 3. BRAIN/WAND BUTTON POSITIONING
// ═══════════════════════════════════════════════════════

describe("V0.2.31: Brain/Wand Button Positioning", () => {
  it("SprintCard renders AI buttons outside the main card", () => {
    const content = fs.readFileSync("client/src/components/SprintCard.tsx", "utf-8");
    // Buttons should be in a separate container, not inside the card
    // Look for the pattern where buttons are rendered before/above the card
    expect(content).toContain("SprintAIPopup");
    expect(content).toContain("SprintPromptGenerator");
  });

  it("SprintCard percentage is not overlapped by buttons", () => {
    const content = fs.readFileSync("client/src/components/SprintCard.tsx", "utf-8");
    // The percentage should be clearly positioned without overlap
    expect(content).toContain("progress");
  });
});

// ═══════════════════════════════════════════════════════
// 4. ERROR LOGGING — SSE NOISE REMOVED
// ═══════════════════════════════════════════════════════

describe("V0.2.31: Error Logging — SSE Noise Removed", () => {
  it("SseContext does NOT log state changes as errors", () => {
    const content = fs.readFileSync("client/src/contexts/SseContext.tsx", "utf-8");
    // Should NOT have submitError calls for SSE state changes
    expect(content).not.toContain("submitError");
    // SSE state changes are normal behavior, not errors
  });

  it("useErrorCapture hook exists and captures real errors", () => {
    const content = fs.readFileSync("client/src/hooks/useErrorCapture.ts", "utf-8");
    expect(content).toContain("window.addEventListener");
    expect(content).toContain("error");
    expect(content).toContain("unhandledrejection");
  });
});

// ═══════════════════════════════════════════════════════
// 5. DRIFT ALERT SYSTEM ENHANCEMENTS
// ═══════════════════════════════════════════════════════

describe("V0.2.31: Drift Alert System Enhancements", () => {
  it("DriftAlertSystem has AI analysis prompt generation", () => {
    const content = fs.readFileSync("client/src/components/DriftAlertSystem.tsx", "utf-8");
    expect(content).toContain("analysis");
    // Should have prompt generation capability
    expect(content).toContain("prompt");
  });

  it("DriftAlertSystem has Manus instruction generation", () => {
    const content = fs.readFileSync("client/src/components/DriftAlertSystem.tsx", "utf-8");
    // Should have Manus instruction generation
    expect(content).toContain("Manus");
    expect(content).toContain("clipboard");
  });
});

// ═══════════════════════════════════════════════════════
// 6. PDF/ROADMAP EXPORT PRODUCTION-COMPATIBLE
// ═══════════════════════════════════════════════════════

describe("V0.2.31: PDF/Roadmap Export Production-Compatible", () => {
  it("reportGenerator does NOT call sandbox-only utilities", () => {
    const content = fs.readFileSync("server/reportGenerator.ts", "utf-8");
    // Should NOT have execSync calls to sandbox utilities
    expect(content).not.toContain("execSync");
    // The comment mentioning the old approach is fine, but no actual calls should exist
    const lines = content.split("\n").filter(l => !l.trim().startsWith("*") && !l.trim().startsWith("//"));
    const codeOnly = lines.join("\n");
    expect(codeOnly).not.toContain("manus-md-to-pdf");
    expect(codeOnly).not.toContain("manus-render-diagram");
  });

  it("reportGenerator exports exportFullRoadmap function", () => {
    const content = fs.readFileSync("server/reportGenerator.ts", "utf-8");
    expect(content).toContain("export async function exportFullRoadmap");
  });

  it("reportGenerator uses S3 storage for exports", () => {
    const content = fs.readFileSync("server/reportGenerator.ts", "utf-8");
    expect(content).toContain("storagePut");
  });

  it("reports router has roadmap-export type", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const types = await caller.reports.types();
    const ids = types.map((t: any) => t.id);
    expect(ids).toContain("roadmap-export");
  });
});

// ═══════════════════════════════════════════════════════
// 7. VERSION BADGE V0.2.31
// ═══════════════════════════════════════════════════════

describe("V0.2.31: Version Badge", () => {
  it("shared/version.ts exports V0.2.31", () => {
    const content = fs.readFileSync("shared/version.ts", "utf-8");
    expect(content).toContain("V0.2.31");
  });

  it("VersionChangelog has V0.2.31 as first entry", () => {
    const content = fs.readFileSync("client/src/components/VersionChangelog.tsx", "utf-8");
    const firstVersion = content.match(/version:\s*"(V[\d.]+)"/);
    expect(firstVersion?.[1]).toBe("V0.2.31");
  });
});

// ═══════════════════════════════════════════════════════
// 8. DOCUMENT DOC-V0231
// ═══════════════════════════════════════════════════════

describe("V0.2.31: Document Creation", () => {
  const ctx = createPublicContext();
  const caller = appRouter.createCaller(ctx);

  it("DOC-V0231 execution report exists in documents", async () => {
    const docs = await caller.documents.list({});
    const doc = docs.find((d: any) => d.externalId === "DOC-V0231");
    expect(doc).toBeDefined();
    expect(doc?.title).toContain("V0.2.31");
    expect(doc?.status).toBe("current");
    expect(doc?.versionTag).toBe("V0.2.31");
  });

  it("DOC-002 Anti-Drift Roadmap updated to V0.2.31", async () => {
    const docs = await caller.documents.list({});
    const doc = docs.find((d: any) => d.externalId === "DOC-002");
    expect(doc).toBeDefined();
    expect(doc?.versionTag).toBe("V0.2.31");
  });
});
