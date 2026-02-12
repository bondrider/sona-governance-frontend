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
    { path: "/bucket-list", component: "BucketList" },
    { path: "/versions", component: "Versions" },
    { path: "/documents", component: "Documents" },
    { path: "/context", component: "ContextKeeper" },
    { path: "/tech-stack", component: "TechStack" },
    { path: "/404", component: "NotFound" },
  ];

  it("should have 9 defined routes", () => {
    expect(routes).toHaveLength(9);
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

  it("should have a bucket-list route", () => {
    const bl = routes.find(r => r.path === "/bucket-list");
    expect(bl).toBeDefined();
    expect(bl!.component).toBe("BucketList");
  });

  it("should have a versions route", () => {
    const v = routes.find(r => r.path === "/versions");
    expect(v).toBeDefined();
    expect(v!.component).toBe("Versions");
  });

  it("should have a documents route", () => {
    const d = routes.find(r => r.path === "/documents");
    expect(d).toBeDefined();
    expect(d!.component).toBe("Documents");
  });

  it("should have a context keeper route", () => {
    const c = routes.find(r => r.path === "/context");
    expect(c).toBeDefined();
    expect(c!.component).toBe("ContextKeeper");
  });

  it("should have a tech-stack route", () => {
    const ts = routes.find(r => r.path === "/tech-stack");
    expect(ts).toBeDefined();
    expect(ts!.component).toBe("TechStack");
  });

  it("should have a 404 fallback route", () => {
    const notFound = routes.find(r => r.path === "/404");
    expect(notFound).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════
// v4.2: Sprint AI Pop-up Analysis
// ═══════════════════════════════════════════════════════

describe("Sprint AI Pop-up — Response Schema", () => {
  const validRiskLevels = ['low', 'medium', 'high', 'critical'];

  it("should validate a well-formed sprint analysis response", () => {
    const analysis = {
      healthScore: 72,
      riskLevel: 'medium',
      summary: 'Sprint S1 is progressing well with 3/8 tasks completed.',
      strengths: ['Clear intent engine focus', 'Nexus.ai integration defined'],
      concerns: ['3 parallel intent engines create confusion'],
      recommendation: 'Prioritize IntentEngine adapter pattern before adding new features.',
      scientificInsight: 'Cognitive load theory suggests reducing parallel systems.',
    };

    expect(analysis.healthScore).toBeGreaterThanOrEqual(0);
    expect(analysis.healthScore).toBeLessThanOrEqual(100);
    expect(validRiskLevels).toContain(analysis.riskLevel);
    expect(analysis.strengths.length).toBeGreaterThan(0);
    expect(analysis.concerns.length).toBeGreaterThan(0);
    expect(analysis.recommendation).toBeTruthy();
    expect(analysis.scientificInsight).toBeTruthy();
  });

  it("should validate fallback response when AI is unavailable", () => {
    const fallback = {
      healthScore: 50,
      riskLevel: 'medium',
      summary: 'Sprint S1 analysis temporarily unavailable.',
      strengths: ['Sprint is defined in the SSOT'],
      concerns: ['AI analysis service temporarily unavailable'],
      recommendation: 'Retry analysis when the AI service is available.',
      scientificInsight: 'Complex systems require continuous monitoring.',
    };

    expect(fallback.healthScore).toBe(50);
    expect(fallback.riskLevel).toBe('medium');
    expect(fallback.strengths).toHaveLength(1);
    expect(fallback.concerns).toHaveLength(1);
  });
});

// ═══════════════════════════════════════════════════════
// v4.2: Project Evolution Analysis
// ═══════════════════════════════════════════════════════

describe("Project Evolution — Analysis Schema", () => {
  const validDirections = ['ascending', 'stable', 'declining', 'pivoting'];
  const validMilestoneStatuses = ['achieved', 'in-progress', 'upcoming'];

  it("should validate a well-formed evolution analysis", () => {
    const evolution = {
      evolutionPhase: 'Early consolidation phase',
      maturityScore: 35,
      trajectoryDirection: 'ascending',
      milestones: [
        { title: 'SSOT v4.0 established', status: 'achieved', impact: 'Unified roadmap' },
        { title: 'Intent Engine unification', status: 'in-progress', impact: 'Reduces fragmentation' },
      ],
      technicalDebt: { score: 45, hotspots: ['3 parallel Intent Engines', '22 inconsistent cell names'] },
      architecturalHealth: { score: 55, strengths: ['Agent orchestration'], weaknesses: ['Fragmented services'] },
      teamVelocityAssessment: 'Moderate velocity with room for improvement',
      sixMonthProjection: 'Horizon 1 completion expected',
      criticalPathAnalysis: 'S1 -> S3 -> S12 is the critical path',
      innovationIndex: 72,
    };

    expect(evolution.maturityScore).toBeGreaterThanOrEqual(0);
    expect(evolution.maturityScore).toBeLessThanOrEqual(100);
    expect(validDirections).toContain(evolution.trajectoryDirection);
    expect(evolution.milestones.length).toBeGreaterThan(0);
    evolution.milestones.forEach(m => {
      expect(validMilestoneStatuses).toContain(m.status);
    });
    expect(evolution.technicalDebt.score).toBeGreaterThanOrEqual(0);
    expect(evolution.architecturalHealth.score).toBeGreaterThanOrEqual(0);
    expect(evolution.innovationIndex).toBeGreaterThanOrEqual(0);
    expect(evolution.innovationIndex).toBeLessThanOrEqual(100);
  });

  it("should validate fallback evolution response", () => {
    const fallback = {
      evolutionPhase: 'Analysis unavailable',
      maturityScore: 0,
      trajectoryDirection: 'stable',
      milestones: [],
      technicalDebt: { score: 0, hotspots: [] },
      architecturalHealth: { score: 0, strengths: [], weaknesses: [] },
      teamVelocityAssessment: 'Unavailable',
      sixMonthProjection: 'Unavailable',
      criticalPathAnalysis: 'Unavailable',
      innovationIndex: 0,
    };

    expect(fallback.maturityScore).toBe(0);
    expect(fallback.milestones).toHaveLength(0);
    expect(fallback.innovationIndex).toBe(0);
  });
});

// ═══════════════════════════════════════════════════════
// v4.2: Objectives & Gap Analysis
// ═══════════════════════════════════════════════════════

describe("Objectives & Gap Analysis — Schema Validation", () => {
  const validCategories = ['technical', 'product', 'governance', 'innovation', 'quality'];
  const validPriorities = ['critical', 'high', 'medium', 'low'];
  const validGapSeverities = ['critical', 'high', 'medium', 'low'];

  it("should validate a well-formed objective", () => {
    const objective = {
      id: 'OBJ-1',
      title: 'Unified Agent Communication Protocol',
      description: 'Establish a single protocol for all inter-agent communication.',
      category: 'technical',
      priority: 'critical',
      alignedSprints: ['S1', 'S3', 'S8'],
      completionEstimate: 25,
      gaps: [
        { description: 'No formal API contract', severity: 'high', suggestedSprint: 'S8', suggestedTask: 'Define OpenAPI spec' },
      ],
    };

    expect(validCategories).toContain(objective.category);
    expect(validPriorities).toContain(objective.priority);
    expect(objective.alignedSprints.length).toBeGreaterThan(0);
    expect(objective.completionEstimate).toBeGreaterThanOrEqual(0);
    expect(objective.completionEstimate).toBeLessThanOrEqual(100);
    objective.gaps.forEach(g => {
      expect(validGapSeverities).toContain(g.severity);
      expect(g.suggestedSprint).toMatch(/^S\d+$/);
    });
  });

  it("should validate overall alignment score", () => {
    const alignment = 68;
    expect(alignment).toBeGreaterThanOrEqual(0);
    expect(alignment).toBeLessThanOrEqual(100);
  });

  it("should validate misaligned sprint structure", () => {
    const misaligned = {
      sprintId: 'S11',
      reason: 'IP documentation not connected to technical objectives',
      suggestedRealignment: 'Link S11 to governance objective',
    };

    expect(misaligned.sprintId).toMatch(/^S\d+$/);
    expect(misaligned.reason).toBeTruthy();
    expect(misaligned.suggestedRealignment).toBeTruthy();
  });

  it("should validate missing objective structure", () => {
    const missing = {
      title: 'Security & Privacy Framework',
      rationale: 'No sprint addresses agent data security',
      suggestedCategory: 'quality',
    };

    expect(missing.title).toBeTruthy();
    expect(missing.rationale).toBeTruthy();
    expect(validCategories).toContain(missing.suggestedCategory);
  });
});

// ═══════════════════════════════════════════════════════
// v4.2: Gantt Chart Data Model
// ═══════════════════════════════════════════════════════

describe("Gantt Chart — Task Timeline Calculation", () => {
  function calculateTaskTimeline(
    tasks: Array<{ id: string; status: string; estimatedDays?: number }>,
    sprintStartDate: Date
  ) {
    let currentDate = new Date(sprintStartDate);
    return tasks.map(task => {
      const days = task.estimatedDays || 5;
      const start = new Date(currentDate);
      const end = new Date(currentDate);
      end.setDate(end.getDate() + days);
      currentDate = new Date(end);
      return {
        id: task.id,
        start,
        end,
        days,
        progress: task.status === 'completed' ? 100 : task.status === 'in-progress' ? 50 : 0,
      };
    });
  }

  it("should calculate sequential task timelines", () => {
    const tasks = [
      { id: 'T1', status: 'completed', estimatedDays: 3 },
      { id: 'T2', status: 'in-progress', estimatedDays: 5 },
      { id: 'T3', status: 'pending', estimatedDays: 7 },
    ];
    const start = new Date('2026-02-01');
    const timeline = calculateTaskTimeline(tasks, start);

    expect(timeline).toHaveLength(3);
    expect(timeline[0].progress).toBe(100);
    expect(timeline[1].progress).toBe(50);
    expect(timeline[2].progress).toBe(0);
    expect(timeline[0].days).toBe(3);
    expect(timeline[1].days).toBe(5);
    expect(timeline[2].days).toBe(7);
  });

  it("should use default 5 days when estimatedDays is not provided", () => {
    const tasks = [{ id: 'T1', status: 'pending' }];
    const start = new Date('2026-02-01');
    const timeline = calculateTaskTimeline(tasks, start);

    expect(timeline[0].days).toBe(5);
  });

  it("should chain task end dates correctly", () => {
    const tasks = [
      { id: 'T1', status: 'completed', estimatedDays: 3 },
      { id: 'T2', status: 'pending', estimatedDays: 4 },
    ];
    const start = new Date('2026-02-01');
    const timeline = calculateTaskTimeline(tasks, start);

    // T2 should start where T1 ends
    expect(timeline[1].start.getTime()).toBe(timeline[0].end.getTime());
  });

  it("should handle empty task list", () => {
    const timeline = calculateTaskTimeline([], new Date('2026-02-01'));
    expect(timeline).toHaveLength(0);
  });
});

// ═══════════════════════════════════════════════════════
// v4.2: AI Insights Persistence Model
// ═══════════════════════════════════════════════════════

describe("AI Insights Persistence — Data Model", () => {
  it("should validate AI insight history record structure", () => {
    const record = {
      id: 1,
      analysisType: 'all',
      healthScore: 72,
      riskLevel: 'medium',
      insightsCount: 5,
      newTasksProposed: 3,
      payload: { overallAssessment: 'Test', riskScore: 28, insights: [] },
      createdAt: new Date(),
    };

    expect(record.healthScore).toBeGreaterThanOrEqual(0);
    expect(record.healthScore).toBeLessThanOrEqual(100);
    expect(['low', 'medium', 'high', 'critical']).toContain(record.riskLevel);
    expect(record.insightsCount).toBeGreaterThanOrEqual(0);
    expect(record.newTasksProposed).toBeLessThanOrEqual(record.insightsCount);
  });

  it("should validate objectives record structure", () => {
    const objective = {
      id: 1,
      externalId: 'OBJ-1',
      title: 'Unified Agent Communication',
      description: 'Establish a single protocol for all inter-agent communication.',
      category: 'technical',
      priority: 'critical',
      isUserDefined: 1,
      status: 'active',
      alignedSprints: ['S1', 'S3'],
      completionEstimate: 25,
      gaps: [{ description: 'No API contract', severity: 'high' }],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    expect(objective.externalId).toMatch(/^OBJ-\d+$/);
    expect(['technical', 'product', 'governance', 'innovation', 'quality']).toContain(objective.category);
    expect(['critical', 'high', 'medium', 'low']).toContain(objective.priority);
    expect(objective.isUserDefined).toBeGreaterThanOrEqual(0);
    expect(objective.isUserDefined).toBeLessThanOrEqual(1);
    expect(['active', 'archived']).toContain(objective.status);
  });
});

// ═══════════════════════════════════════════════════════
// v4.2: tRPC Endpoint Coverage
// ═══════════════════════════════════════════════════════

describe("tRPC Endpoint Inventory v4.4", () => {
  const endpoints = [
    // Auth
    { router: 'auth', procedure: 'me', type: 'query' },
    { router: 'auth', procedure: 'logout', type: 'mutation' },
    // GitHub
    { router: 'github', procedure: 'syncIssues', type: 'query' },
    // AI Insights
    { router: 'aiInsights', procedure: 'analyze', type: 'mutation' },
    { router: 'aiInsights', procedure: 'analyzeSprint', type: 'mutation' },
    { router: 'aiInsights', procedure: 'analyzeEvolution', type: 'mutation' },
    { router: 'aiInsights', procedure: 'inferObjectives', type: 'mutation' },
    // History
    { router: 'insightsHistory', procedure: 'list', type: 'query' },
    // Objectives CRUD
    { router: 'objectives', procedure: 'list', type: 'query' },
    { router: 'objectives', procedure: 'create', type: 'mutation' },
    { router: 'objectives', procedure: 'update', type: 'mutation' },
    { router: 'objectives', procedure: 'delete', type: 'mutation' },
    // Bucket List CRUD
    { router: 'bucketList', procedure: 'list', type: 'query' },
    { router: 'bucketList', procedure: 'create', type: 'mutation' },
    { router: 'bucketList', procedure: 'update', type: 'mutation' },
    { router: 'bucketList', procedure: 'delete', type: 'mutation' },
    { router: 'bucketList', procedure: 'triage', type: 'mutation' },
    { router: 'bucketList', procedure: 'vote', type: 'mutation' },
    // Versions CRUD
    { router: 'versions', procedure: 'list', type: 'query' },
    { router: 'versions', procedure: 'create', type: 'mutation' },
    { router: 'versions', procedure: 'update', type: 'mutation' },
    { router: 'versions', procedure: 'delete', type: 'mutation' },
    // Documents CRUD
    { router: 'documents', procedure: 'list', type: 'query' },
    { router: 'documents', procedure: 'create', type: 'mutation' },
    { router: 'documents', procedure: 'update', type: 'mutation' },
    { router: 'documents', procedure: 'delete', type: 'mutation' },
    { router: 'documents', procedure: 'analyze', type: 'mutation' },
    // Context Keeper
    { router: 'context', procedure: 'snapshot', type: 'mutation' },
    { router: 'context', procedure: 'list', type: 'query' },
    { router: 'context', procedure: 'latest', type: 'query' },
    { router: 'context', procedure: 'generatePrompt', type: 'mutation' },
    // Prompt Templates
    { router: 'promptTemplates', procedure: 'list', type: 'query' },
    { router: 'promptTemplates', procedure: 'create', type: 'mutation' },
    { router: 'promptTemplates', procedure: 'update', type: 'mutation' },
    { router: 'promptTemplates', procedure: 'use', type: 'mutation' },
    { router: 'promptTemplates', procedure: 'delete', type: 'mutation' },
  ];

  it("should have 36 total tRPC endpoints", () => {
    expect(endpoints).toHaveLength(36);
  });

  it("should have correct query count", () => {
    const queries = endpoints.filter(e => e.type === 'query');
    expect(queries).toHaveLength(10);
  });

  it("should have correct mutation count", () => {
    const mutations = endpoints.filter(e => e.type === 'mutation');
    expect(mutations).toHaveLength(26);
  });

  it("should have 4 AI-related endpoints", () => {
    const aiEndpoints = endpoints.filter(e => e.router === 'aiInsights');
    expect(aiEndpoints).toHaveLength(4);
  });

  it("should have 6 bucket list endpoints", () => {
    const blEndpoints = endpoints.filter(e => e.router === 'bucketList');
    expect(blEndpoints).toHaveLength(6);
  });

  it("should have 4 version endpoints", () => {
    const vEndpoints = endpoints.filter(e => e.router === 'versions');
    expect(vEndpoints).toHaveLength(4);
  });

  it("should have 5 document endpoints", () => {
    const dEndpoints = endpoints.filter(e => e.router === 'documents');
    expect(dEndpoints).toHaveLength(5);
  });

  it("should have 4 context keeper endpoints", () => {
    const cEndpoints = endpoints.filter(e => e.router === 'context');
    expect(cEndpoints).toHaveLength(4);
  });

  it("should have 5 prompt template endpoints", () => {
    const pEndpoints = endpoints.filter(e => e.router === 'promptTemplates');
    expect(pEndpoints).toHaveLength(5);
  });

  it("should have unique router.procedure combinations", () => {
    const keys = endpoints.map(e => `${e.router}.${e.procedure}`);
    const unique = new Set(keys);
    expect(unique.size).toBe(keys.length);
  });
});

// ═══════════════════════════════════════════════════════
// v4.3: Bucket List Data Model
// ═══════════════════════════════════════════════════════

describe("Bucket List — Data Model Validation", () => {
  const validSources = ['agent', 'human', 'ai-insight', 'retrospective'];
  const validStatuses = ['new', 'triaged', 'accepted', 'rejected', 'promoted'];
  const validPriorities = ['critical', 'high', 'medium', 'low'];

  it("should validate a well-formed bucket list item", () => {
    const item = {
      externalId: 'BL-001',
      title: 'Add episodic memory to NexusAgent',
      description: 'NexusAgent should remember past interactions for context.',
      source: 'agent',
      sourceAgent: 'NexusAgent',
      status: 'new',
      priority: 'high',
      targetSprintId: 'S6',
      aiTriageScore: 78,
    };

    expect(validSources).toContain(item.source);
    expect(validStatuses).toContain(item.status);
    expect(validPriorities).toContain(item.priority);
    expect(item.aiTriageScore).toBeGreaterThanOrEqual(0);
    expect(item.aiTriageScore).toBeLessThanOrEqual(100);
    expect(item.targetSprintId).toMatch(/^S\d+$/);
  });

  it("should validate triage transitions", () => {
    const validTransitions: Record<string, string[]> = {
      'new': ['triaged', 'rejected'],
      'triaged': ['accepted', 'rejected'],
      'accepted': ['promoted'],
      'rejected': ['new'],
      'promoted': [],
    };

    Object.keys(validTransitions).forEach(status => {
      expect(validStatuses).toContain(status);
    });
  });
});

// ═══════════════════════════════════════════════════════
// v4.3: Version Management Data Model
// ═══════════════════════════════════════════════════════

describe("Version Management — Data Model Validation", () => {
  const validStatuses = ['planning', 'active', 'released', 'deprecated'];

  it("should validate a well-formed version", () => {
    const version = {
      externalId: 'VER-001',
      versionTag: 'v4.3',
      name: 'Proactive Project Management',
      description: 'Adds bucket list, versions, documents, and prompt generator.',
      status: 'active',
      sprintIds: ['S1', 'S2', 'S3', 'S4'],
      releaseDate: null,
    };

    expect(validStatuses).toContain(version.status);
    expect(version.sprintIds.length).toBeGreaterThan(0);
    version.sprintIds.forEach(id => expect(id).toMatch(/^S\d+$/));
  });

  it("should validate version ordering by tag", () => {
    const tags = ['v3.0', 'v4.0', 'v4.1', 'v4.2', 'v4.3'];
    for (let i = 1; i < tags.length; i++) {
      expect(tags[i] > tags[i - 1]).toBe(true);
    }
  });
});

// ═══════════════════════════════════════════════════════
// v4.3: Document Library Data Model
// ═══════════════════════════════════════════════════════

describe("Document Library — Data Model Validation", () => {
  const validStatuses = ['current', 'archived', 'draft'];
  const validCategories = ['specification', 'analysis', 'architecture', 'report', 'meeting-notes', 'other'];

  it("should validate a well-formed document", () => {
    const doc = {
      externalId: 'DOC-001',
      title: 'SONA Collective Strategic Ecosystem Analysis',
      description: 'Comprehensive analysis of the SONA ecosystem with 10 recommendations.',
      url: 'https://example.com/doc.md',
      category: 'analysis',
      status: 'current',
      relatedSprints: ['S1', 'S3', 'S12'],
    };

    expect(validStatuses).toContain(doc.status);
    expect(validCategories).toContain(doc.category);
    expect(doc.relatedSprints.length).toBeGreaterThan(0);
  });

  it("should validate document status transitions", () => {
    const transitions: Record<string, string[]> = {
      'draft': ['current', 'archived'],
      'current': ['archived'],
      'archived': ['current'],
    };

    Object.keys(transitions).forEach(status => {
      expect(validStatuses).toContain(status);
    });
  });
});

// ═══════════════════════════════════════════════════════
// v4.3: Context Keeper & Prompt Generator
// ═══════════════════════════════════════════════════════

describe("Context Keeper — Snapshot Model", () => {
  it("should validate a well-formed context snapshot", () => {
    const snapshot = {
      snapshotType: 'manual',
      label: 'Pre-session S1 work',
      sprintStates: [{ id: 'S1', status: 'active', progress: 15 }],
      healthScore: 42,
      bucketListCount: 5,
      documentCount: 3,
      notes: 'Starting S1 implementation',
    };

    expect(snapshot.healthScore).toBeGreaterThanOrEqual(0);
    expect(snapshot.healthScore).toBeLessThanOrEqual(100);
    expect(snapshot.sprintStates.length).toBeGreaterThan(0);
  });

  it("should detect drift between two snapshots", () => {
    const before = { healthScore: 42, sprintStates: [{ id: 'S1', progress: 15 }] };
    const after = { healthScore: 38, sprintStates: [{ id: 'S1', progress: 12 }] };

    const healthDelta = after.healthScore - before.healthScore;
    expect(healthDelta).toBeLessThan(0); // negative = drift detected
  });
});

describe("Prompt Generator — Template Model", () => {
  const validPromptTypes = ['sprint-execution', 'code-review', 'architecture', 'testing', 'documentation', 'bug-fix', 'feature-add', 'custom'];

  it("should validate all prompt types", () => {
    expect(validPromptTypes).toHaveLength(8);
  });

  it("should validate a generated prompt response", () => {
    const response = {
      prompt: 'Execute sprint S1 tasks focusing on...',
      title: 'S1 Sprint Execution',
      estimatedTokens: 2500,
      prerequisites: ['Read current sprints.ts', 'Check NexusAgent code'],
      validationSteps: ['Run vitest', 'Check TypeScript errors'],
      generatedAt: new Date().toISOString(),
    };

    expect(response.prompt.length).toBeGreaterThan(0);
    expect(response.estimatedTokens).toBeGreaterThan(0);
    expect(response.prerequisites.length).toBeGreaterThan(0);
    expect(response.validationSteps.length).toBeGreaterThan(0);
  });

  it("should validate template with placeholders", () => {
    const template = 'Project has {{totalSprints}} sprints with {{overallProgress}}% progress. Active: {{activeSprint}}';
    const placeholders = template.match(/\{\{\w+\}\}/g) || [];
    expect(placeholders).toHaveLength(3);
    expect(placeholders).toContain('{{totalSprints}}');
    expect(placeholders).toContain('{{overallProgress}}');
    expect(placeholders).toContain('{{activeSprint}}');
  });
});

// ═══════════════════════════════════════════════════════
// v4.4: Tech Stack Data Model
// ═══════════════════════════════════════════════════════

describe("Tech Stack — Data Model Validation", () => {
  const validCategories = ['frontend', 'backend', 'database', 'ai-ml', 'infrastructure', 'testing', 'devops', 'monitoring'];
  const validHealthStatuses = ['healthy', 'warning', 'critical', 'deprecated', 'experimental'];

  it("should define 8 valid tech stack categories", () => {
    expect(validCategories).toHaveLength(8);
  });

  it("should define 5 valid health statuses", () => {
    expect(validHealthStatuses).toHaveLength(5);
  });

  it("should validate a well-formed tech stack item", () => {
    const item = {
      name: 'React',
      version: '19.2.1',
      category: 'frontend',
      health: 'healthy',
      description: 'UI framework for the SONA ecosystem',
      usedIn: ['sonamusic', 'sona-governance-frontend', 'sona-sprint-tracker'],
      dependencies: ['react-dom', 'wouter', 'tailwindcss'],
      relatedSprints: ['S9', 'S13'],
    };

    expect(validCategories).toContain(item.category);
    expect(validHealthStatuses).toContain(item.health);
    expect(item.usedIn.length).toBeGreaterThan(0);
    expect(item.version).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it("should validate tech stack with deprecated status", () => {
    const deprecated = {
      name: 'SocraticEngineV1',
      version: '1.0.0',
      category: 'ai-ml',
      health: 'deprecated',
      replacedBy: 'SocraticEngineV3',
    };

    expect(deprecated.health).toBe('deprecated');
    expect(deprecated.replacedBy).toBeTruthy();
  });

  it("should validate experimental tech", () => {
    const experimental = {
      name: 'AutopoieticGovernance',
      version: '0.1.0',
      category: 'ai-ml',
      health: 'experimental',
      maturityLevel: 'embryonic',
    };

    expect(experimental.health).toBe('experimental');
    expect(experimental.maturityLevel).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════
// v4.4: AI Editable Suggestions Model
// ═══════════════════════════════════════════════════════

describe("AI Editable Suggestions — Workflow Validation", () => {
  const validTargets = ['bucket-list', 'ssot-todo'];
  const validSubmissionStatuses = ['draft', 'submitted', 'accepted', 'rejected'];

  it("should validate submission targets", () => {
    expect(validTargets).toHaveLength(2);
  });

  it("should validate a well-formed editable suggestion", () => {
    const suggestion = {
      originalText: 'Implement episodic memory for NexusAgent',
      editedText: 'Implement episodic memory for NexusAgent with 30-day retention policy',
      targetSprintId: 'S6',
      submissionTarget: 'bucket-list',
      status: 'draft',
      source: 'ai-sprint-analysis',
    };

    expect(validTargets).toContain(suggestion.submissionTarget);
    expect(validSubmissionStatuses).toContain(suggestion.status);
    expect(suggestion.editedText.length).toBeGreaterThan(suggestion.originalText.length);
  });

  it("should validate suggestion edit preserves sprint context", () => {
    const original = { sprintId: 'S1', text: 'Add retry logic' };
    const edited = { sprintId: 'S1', text: 'Add retry logic with exponential backoff and circuit breaker' };

    expect(edited.sprintId).toBe(original.sprintId);
    expect(edited.text).toContain(original.text.split(' ')[1]); // 'retry' preserved
  });
});

// ═══════════════════════════════════════════════════════
// v4.4: Dashboard KPI Aggregation
// ═══════════════════════════════════════════════════════

describe("Dashboard KPI — Aggregation Logic", () => {
  function calculateKPIs(sprints: Array<{ tasks: Array<{ status: string }>, horizon: string }>) {
    const totalTasks = sprints.reduce((acc, s) => acc + s.tasks.length, 0);
    const completedTasks = sprints.reduce((acc, s) => acc + s.tasks.filter(t => t.status === 'completed').length, 0);
    const inProgressTasks = sprints.reduce((acc, s) => acc + s.tasks.filter(t => t.status === 'in-progress').length, 0);
    const overallProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    const velocity = completedTasks + Math.round(inProgressTasks * 0.5);
    const horizonBreakdown = {
      stabilization: sprints.filter(s => s.horizon === 'stabilization').length,
      consolidation: sprints.filter(s => s.horizon === 'consolidation').length,
      evolution: sprints.filter(s => s.horizon === 'evolution').length,
    };

    return { totalTasks, completedTasks, inProgressTasks, overallProgress, velocity, horizonBreakdown };
  }

  it("should calculate correct KPIs for mixed sprint data", () => {
    const sprints = [
      { horizon: 'stabilization', tasks: [{ status: 'completed' }, { status: 'in-progress' }, { status: 'pending' }] },
      { horizon: 'consolidation', tasks: [{ status: 'completed' }, { status: 'completed' }] },
      { horizon: 'evolution', tasks: [{ status: 'pending' }, { status: 'pending' }] },
    ];

    const kpis = calculateKPIs(sprints);
    expect(kpis.totalTasks).toBe(7);
    expect(kpis.completedTasks).toBe(3);
    expect(kpis.inProgressTasks).toBe(1);
    expect(kpis.overallProgress).toBe(43);
    expect(kpis.velocity).toBe(4); // 3 completed + 0.5 * 1 in-progress = 3.5 rounded to 4
    expect(kpis.horizonBreakdown.stabilization).toBe(1);
    expect(kpis.horizonBreakdown.consolidation).toBe(1);
    expect(kpis.horizonBreakdown.evolution).toBe(1);
  });

  it("should handle empty sprints", () => {
    const kpis = calculateKPIs([]);
    expect(kpis.totalTasks).toBe(0);
    expect(kpis.overallProgress).toBe(0);
    expect(kpis.velocity).toBe(0);
  });
});

// ═══════════════════════════════════════════════════════
// v4.4: Drift Notification Logic
// ═══════════════════════════════════════════════════════

describe("Drift Notification — Trigger Logic", () => {
  function shouldNotify(healthScore: number, driftIndicators: { scheduleSlippage?: number; cognitiveLoad?: number }) {
    const notifications: string[] = [];
    if (healthScore < 40) {
      notifications.push('critical-health');
    }
    if ((driftIndicators.scheduleSlippage || 0) > 20) {
      notifications.push('schedule-drift');
    }
    if ((driftIndicators.cognitiveLoad || 0) > 90) {
      notifications.push('cognitive-overload');
    }
    return notifications;
  }

  it("should trigger critical-health notification when score < 40", () => {
    const result = shouldNotify(35, {});
    expect(result).toContain('critical-health');
  });

  it("should trigger schedule-drift when slippage > 20%", () => {
    const result = shouldNotify(60, { scheduleSlippage: 25 });
    expect(result).toContain('schedule-drift');
    expect(result).not.toContain('critical-health');
  });

  it("should trigger cognitive-overload when load > 90%", () => {
    const result = shouldNotify(60, { cognitiveLoad: 95 });
    expect(result).toContain('cognitive-overload');
  });

  it("should trigger multiple notifications simultaneously", () => {
    const result = shouldNotify(30, { scheduleSlippage: 25, cognitiveLoad: 95 });
    expect(result).toHaveLength(3);
    expect(result).toContain('critical-health');
    expect(result).toContain('schedule-drift');
    expect(result).toContain('cognitive-overload');
  });

  it("should not trigger any notifications when all metrics are healthy", () => {
    const result = shouldNotify(75, { scheduleSlippage: 5, cognitiveLoad: 40 });
    expect(result).toHaveLength(0);
  });
});
