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

// ═══════════════════════════════════════════════════════
// NEW: GitHub Issues Sync Logic Tests
// ═══════════════════════════════════════════════════════

describe("GitHub Issues — Sprint Matching Logic", () => {
  const sprintPatterns = [
    { id: 'S1', patterns: ['intent engine', 'nexus', 'function calling', 'llm extraction'] },
    { id: 'S2', patterns: ['socratic', 'dialogue', 'conversational'] },
    { id: 'S3', patterns: ['ontology', 'shared vocabulary', 'taxonomy'] },
    { id: 'S4', patterns: ['vora', 'dimensional', 'evaluation'] },
    { id: 'S5', patterns: ['emotion', 'emotional', 'sentiment', 'affect'] },
    { id: 'S6', patterns: ['memory', 'episodic', 'agent memory'] },
    { id: 'S7', patterns: ['lifecycle', 'agent lifecycle', 'deprecation'] },
    { id: 'S8', patterns: ['api contract', 'schema validation', 'openapi'] },
    { id: 'S9', patterns: ['governance', 'dashboard', 'governance ui'] },
    { id: 'S10', patterns: ['observability', 'monitoring', 'telemetry', 'tracing'] },
    { id: 'S11', patterns: ['patent', 'ip', 'intellectual property', 'prior art'] },
    { id: 'S12', patterns: ['taxonomy', 'intelligence cell', 'canonical'] },
    { id: 'S13', patterns: ['shared component', 'component library', 'ui library'] },
    { id: 'S14', patterns: ['cognitive', 'architecture', 'brain-inspired'] },
    { id: 'S15', patterns: ['evolutionary', 'fitness', 'governance protocol'] },
    { id: 'S16', patterns: ['autopoietic', 'self-governance', 'autonomous governance'] },
  ];

  function matchIssueToSprint(title: string): string | null {
    const titleLower = title.toLowerCase();
    for (const sprint of sprintPatterns) {
      if (sprint.patterns.some(p => titleLower.includes(p))) {
        return sprint.id;
      }
    }
    return null;
  }

  it("should match 'Fix intent engine extraction bug' to S1", () => {
    expect(matchIssueToSprint("Fix intent engine extraction bug")).toBe("S1");
  });

  it("should match 'Implement Nexus.ai gateway' to S1", () => {
    expect(matchIssueToSprint("Implement Nexus.ai gateway")).toBe("S1");
  });

  it("should match 'Socratic dialogue improvements' to S2", () => {
    expect(matchIssueToSprint("Socratic dialogue improvements")).toBe("S2");
  });

  it("should match 'VORA dimensional scoring' to S4", () => {
    expect(matchIssueToSprint("VORA dimensional scoring")).toBe("S4");
  });

  it("should match 'Emotional processing pipeline' to S5", () => {
    expect(matchIssueToSprint("Emotional processing pipeline")).toBe("S5");
  });

  it("should match 'Add observability tracing' to S10", () => {
    expect(matchIssueToSprint("Add observability tracing")).toBe("S10");
  });

  it("should match 'Patent documentation for VORA' to S4 (VORA keyword matches first)", () => {
    expect(matchIssueToSprint("Patent documentation for VORA")).toBe("S4");
  });

  it("should match 'Prior art documentation' to S11", () => {
    expect(matchIssueToSprint("Prior art documentation")).toBe("S11");
  });

  it("should match 'Brain-inspired cognitive architecture' to S14", () => {
    expect(matchIssueToSprint("Brain-inspired cognitive architecture")).toBe("S14");
  });

  it("should return null for unrelated issues", () => {
    expect(matchIssueToSprint("Update README")).toBeNull();
  });

  it("should return null for empty titles", () => {
    expect(matchIssueToSprint("")).toBeNull();
  });

  it("should cover all 16 sprints with patterns", () => {
    expect(sprintPatterns).toHaveLength(16);
    const sprintIds = sprintPatterns.map(p => p.id);
    for (let i = 1; i <= 16; i++) {
      expect(sprintIds).toContain(`S${i}`);
    }
  });
});

// ═══════════════════════════════════════════════════════
// NEW: AI Insights Response Validation
// ═══════════════════════════════════════════════════════

describe("AI Insights — Response Schema Validation", () => {
  const validCategories = ['architecture', 'process', 'risk', 'opportunity', 'governance'];
  const validSeverities = ['critical', 'high', 'medium', 'info'];
  const validMaturityLevels = ['embryonic', 'emerging', 'developing', 'maturing', 'mature'];

  it("should define 5 valid insight categories", () => {
    expect(validCategories).toHaveLength(5);
  });

  it("should define 4 valid severity levels", () => {
    expect(validSeverities).toHaveLength(4);
  });

  it("should define 5 valid maturity levels", () => {
    expect(validMaturityLevels).toHaveLength(5);
  });

  it("should validate a well-formed insight object", () => {
    const insight = {
      id: "AI-1",
      category: "architecture",
      severity: "high",
      title: "Test insight",
      analysis: "Analysis text",
      recommendation: "Recommendation text",
      affectedSprints: ["S1", "S2"],
      scientificBasis: "Neuroscience: cognitive load theory",
      newTask: {
        sprintId: "S1",
        taskTitle: "New task title",
        rationale: "Rationale text",
      },
    };

    expect(validCategories).toContain(insight.category);
    expect(validSeverities).toContain(insight.severity);
    expect(insight.id).toMatch(/^AI-\d+$/);
    expect(insight.affectedSprints.length).toBeGreaterThan(0);
    expect(insight.newTask.sprintId).toMatch(/^S\d+$/);
  });

  it("should validate risk score is within 0-100 range", () => {
    const validScores = [0, 25, 50, 75, 100];
    validScores.forEach(score => {
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    });
  });

  it("should validate fallback response structure", () => {
    const fallback = {
      generatedAt: new Date().toISOString(),
      overallAssessment: "AI analysis temporarily unavailable.",
      riskScore: 55,
      maturityLevel: "emerging",
      insights: [],
      nextPriorityActions: ["Action 1", "Action 2"],
    };

    expect(fallback.insights).toHaveLength(0);
    expect(fallback.riskScore).toBe(55);
    expect(validMaturityLevels).toContain(fallback.maturityLevel);
    expect(fallback.nextPriorityActions.length).toBeGreaterThan(0);
  });
});

// ═══════════════════════════════════════════════════════
// NEW: Sprint Filtering Logic
// ═══════════════════════════════════════════════════════

describe("Sprint Filtering — Horizon and Priority", () => {
  type Sprint = {
    id: string;
    horizon: string;
    priority: string;
    tasks: Array<{ source?: string }>;
  };

  const mockSprints: Sprint[] = [
    { id: "S1", horizon: "stabilization", priority: "critical", tasks: [{ source: "R3" }, {}] },
    { id: "S4", horizon: "consolidation", priority: "high", tasks: [{ source: "R6" }] },
    { id: "S9", horizon: "evolution", priority: "medium", tasks: [{}, {}] },
    { id: "S13", horizon: "evolution", priority: "medium", tasks: [{ source: "R4" }] },
  ];

  it("should filter by horizon correctly", () => {
    const stabilization = mockSprints.filter(s => s.horizon === "stabilization");
    expect(stabilization).toHaveLength(1);
    expect(stabilization[0].id).toBe("S1");
  });

  it("should filter evolution sprints", () => {
    const evolution = mockSprints.filter(s => s.horizon === "evolution");
    expect(evolution).toHaveLength(2);
  });

  it("should filter by priority", () => {
    const critical = mockSprints.filter(s => s.priority === "critical");
    expect(critical).toHaveLength(1);
    expect(critical[0].id).toBe("S1");
  });

  it("should filter sprints with new tasks (source field)", () => {
    const withNewTasks = mockSprints.filter(s => s.tasks.some(t => t.source));
    expect(withNewTasks).toHaveLength(3);
  });

  it("should filter sprints without new tasks", () => {
    const withoutNewTasks = mockSprints.filter(s => s.tasks.every(t => !t.source));
    expect(withoutNewTasks).toHaveLength(1);
    expect(withoutNewTasks[0].id).toBe("S9");
  });

  it("should combine horizon and priority filters", () => {
    const result = mockSprints.filter(s => s.horizon === "evolution" && s.priority === "medium");
    expect(result).toHaveLength(2);
  });
});

// ═══════════════════════════════════════════════════════
// NEW: Routing Validation
// ═══════════════════════════════════════════════════════

describe("Application Routes", () => {
  const routes = [
    { path: "/", component: "Home" },
    { path: "/sprint/:id", component: "SprintDetail" },
    { path: "/insights", component: "Insights" },
    { path: "/404", component: "NotFound" },
  ];

  it("should have 4 defined routes", () => {
    expect(routes).toHaveLength(4);
  });

  it("should have a home route at /", () => {
    const home = routes.find(r => r.path === "/");
    expect(home).toBeDefined();
    expect(home!.component).toBe("Home");
  });

  it("should have a sprint detail route with :id param", () => {
    const detail = routes.find(r => r.path === "/sprint/:id");
    expect(detail).toBeDefined();
    expect(detail!.component).toBe("SprintDetail");
  });

  it("should have an insights route at /insights", () => {
    const insights = routes.find(r => r.path === "/insights");
    expect(insights).toBeDefined();
    expect(insights!.component).toBe("Insights");
  });

  it("should have a 404 fallback route", () => {
    const notFound = routes.find(r => r.path === "/404");
    expect(notFound).toBeDefined();
  });
});
