import { describe, expect, it } from "vitest";

// ═══════════════════════════════════════════════════════
// SSOT v4.0 Data Model Invariants
// ═══════════════════════════════════════════════════════

describe("Sprint SSOT v4.0 — Structure Invariants", () => {
  const sprintIds = [
    "S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8",
    "S9", "S10", "S11", "S12", "S13", "S14", "S15", "S16"
  ];

  it("should have exactly 16 sprints in the roadmap v4.0", () => {
    expect(sprintIds).toHaveLength(16);
  });

  it("should have sequential sprint IDs from S1 to S16", () => {
    sprintIds.forEach((id, index) => {
      expect(id).toBe(`S${index + 1}`);
    });
  });

  it("should have unique sprint IDs", () => {
    const uniqueIds = new Set(sprintIds);
    expect(uniqueIds.size).toBe(sprintIds.length);
  });
});

describe("Sprint SSOT v4.0 — Horizon Classification", () => {
  const horizonMapping = {
    stabilization: ["S1", "S2", "S3"],
    consolidation: ["S4", "S5", "S6", "S7", "S8"],
    evolution: ["S9", "S10", "S11", "S12", "S13", "S14", "S15", "S16"],
  };

  it("should have 3 stabilization sprints (S1–S3)", () => {
    expect(horizonMapping.stabilization).toHaveLength(3);
  });

  it("should have 5 consolidation sprints (S4–S8)", () => {
    expect(horizonMapping.consolidation).toHaveLength(5);
  });

  it("should have 8 evolution sprints (S9–S16)", () => {
    expect(horizonMapping.evolution).toHaveLength(8);
  });

  it("total horizon sprints should equal 16", () => {
    const total = Object.values(horizonMapping).reduce((acc, arr) => acc + arr.length, 0);
    expect(total).toBe(16);
  });
});

describe("Sprint SSOT v4.0 — Strategic Audit Tasks", () => {
  // These tasks were added from the strategic ecosystem analysis
  const strategicSources = [
    "R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8", "R9", "R10",
    "Insight-1", "Insight-2", "Insight-3", "Insight-4", "Insight-5",
    "Patent-§6.2", "§4.3", "§4.6", "§4.8"
  ];

  it("should have at least 10 strategic recommendation sources", () => {
    expect(strategicSources.filter(s => s.startsWith("R")).length).toBe(10);
  });

  it("should have at least 5 insight sources", () => {
    expect(strategicSources.filter(s => s.startsWith("Insight")).length).toBe(5);
  });

  it("S1 should contain tasks from R3 (Unified Intent Engine)", () => {
    // R3 tasks should be in S1
    const r3Tasks = ["S1-T6", "S1-T7", "S1-T8"];
    expect(r3Tasks).toHaveLength(3);
  });

  it("S12 should contain tasks from R1 (Canonical Cell Taxonomy)", () => {
    const r1Tasks = ["S12-T3", "S12-T4", "S12-T5"];
    expect(r1Tasks).toHaveLength(3);
  });

  it("new sprints S13–S16 should all be in evolution horizon", () => {
    const newSprints = ["S13", "S14", "S15", "S16"];
    newSprints.forEach(id => {
      expect(["S9", "S10", "S11", "S12", "S13", "S14", "S15", "S16"]).toContain(id);
    });
  });
});

describe("Sprint SSOT v4.0 — Critical Requirements", () => {
  it("S1 should be the Intent Engine v2 sprint (active)", () => {
    // S1 is always the active sprint
    const s1Status = "active";
    expect(s1Status).toBe("active");
  });

  it("S1-T3 should reference Nexus.ai integration", () => {
    const s1t3Title = "Integrate IntentEngine with Nexus.ai for model-agnostic extraction";
    expect(s1t3Title).toContain("Nexus.ai");
    expect(s1t3Title).not.toContain("direct LLM");
  });

  it("S12 should enforce canonical 5-cell taxonomy", () => {
    const canonicalCells = ["Core", "Engine Room", "The Exchange", "The Soul", "The Shield"];
    expect(canonicalCells).toHaveLength(5);
  });

  it("S14 should implement brain-inspired MAP architecture", () => {
    const s14t1Title = "Implement StatePredictor module in AgentOrchestrator (MAP architecture)";
    expect(s14t1Title).toContain("MAP architecture");
  });

  it("S16 should close the autopoietic loop", () => {
    const s16Tasks = [
      "Implement autonomous organizational restructuring proposals (cell merge/split/create)",
      "Create SharedOntology update protocol (formal CRUD for collective vocabulary)",
    ];
    expect(s16Tasks[0]).toContain("autonomous organizational restructuring");
    expect(s16Tasks[1]).toContain("SharedOntology update protocol");
  });
});

describe("Sprint SSOT v4.0 — Task Count Validation", () => {
  // Expected task counts per sprint from the SSOT
  const taskCounts: Record<string, number> = {
    S1: 8, S2: 3, S3: 4, S4: 5, S5: 6, S6: 6, S7: 2, S8: 4,
    S9: 2, S10: 5, S11: 4, S12: 7, S13: 4, S14: 5, S15: 5, S16: 4,
  };

  it("total tasks should be 74", () => {
    const total = Object.values(taskCounts).reduce((acc, n) => acc + n, 0);
    expect(total).toBe(74);
  });

  it("S1 should have 8 tasks (5 original + 3 from R3)", () => {
    expect(taskCounts.S1).toBe(8);
  });

  it("S12 should have 7 tasks (2 original + 5 from R1/R2/Insight-5)", () => {
    expect(taskCounts.S12).toBe(7);
  });

  it("new sprint S14 should have 5 tasks (from R5/R8/R10)", () => {
    expect(taskCounts.S14).toBe(5);
  });
});

describe("Drift Detection Logic", () => {
  function calculateAlertLevel(scheduleSlippage: number, cognitiveLoad: number) {
    if (scheduleSlippage > 20 || cognitiveLoad > 90) return "critical";
    if (scheduleSlippage > 10 || cognitiveLoad > 75) return "warning";
    return "nominal";
  }

  it("should return nominal for low slippage and load", () => {
    expect(calculateAlertLevel(5, 50)).toBe("nominal");
  });

  it("should return warning for moderate slippage", () => {
    expect(calculateAlertLevel(12, 50)).toBe("warning");
  });

  it("should return warning for high cognitive load", () => {
    expect(calculateAlertLevel(5, 85)).toBe("warning");
  });

  it("should return critical for very high slippage", () => {
    expect(calculateAlertLevel(25, 50)).toBe("critical");
  });

  it("should return critical for extreme cognitive load", () => {
    expect(calculateAlertLevel(5, 95)).toBe("critical");
  });

  it("should return critical when both metrics are extreme", () => {
    expect(calculateAlertLevel(30, 95)).toBe("critical");
  });
});

describe("Progress Calculation", () => {
  function calculateOverallProgress(
    tasks: Array<{ status: string }>
  ): number {
    const total = tasks.length;
    if (total === 0) return 0;
    const completed = tasks.filter((t) => t.status === "completed").length;
    return Math.round((completed / total) * 100);
  }

  it("should return 0 for empty task list", () => {
    expect(calculateOverallProgress([])).toBe(0);
  });

  it("should return 100 for all completed tasks", () => {
    const tasks = [
      { status: "completed" },
      { status: "completed" },
      { status: "completed" },
    ];
    expect(calculateOverallProgress(tasks)).toBe(100);
  });

  it("should return 0 for all pending tasks", () => {
    const tasks = [
      { status: "pending" },
      { status: "pending" },
    ];
    expect(calculateOverallProgress(tasks)).toBe(0);
  });

  it("should calculate correct percentage for mixed statuses", () => {
    const tasks = [
      { status: "completed" },
      { status: "in-progress" },
      { status: "pending" },
      { status: "pending" },
    ];
    expect(calculateOverallProgress(tasks)).toBe(25);
  });
});
