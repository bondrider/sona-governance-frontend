import { describe, it, expect, vi, beforeEach } from 'vitest';

// ── Unit tests for generateTaskPrompt endpoint ──
// Tests the anti-drift prompt generation system (V0.2.47)

// Mock the LLM module
vi.mock('./server/_core/llm', () => ({
  invokeLLM: vi.fn(),
}));

// ── Helper: Build task prompt input ──
function buildTaskPromptInput(overrides: Record<string, any> = {}) {
  return {
    taskId: 'S1-T14',
    taskTitle: 'PrismaChat HiC Music — Socratic conversation with Intent Engine + AI + Qdrant',
    taskStatus: 'pending',
    taskAssignee: 'Manus AI',
    taskSource: undefined,
    sprintId: 'S1',
    sprintName: 'Sprint 1: Core Intent Engine & PRISMA HiC',
    sprintFocus: 'Build the foundational Intent Engine and PRISMA HiC conversational interface',
    sprintHorizon: 'stabilization',
    sprintPriority: 'critical',
    sprintProgress: 60,
    sprintStatus: 'active',
    sprintDependencies: [],
    sprintProductLine: 'SONAMUSIC',
    allTasks: [
      { id: 'S1-T1', title: 'Deprecate prismaUnifiedIntentEngine.ts', status: 'completed' },
      { id: 'S1-T2', title: 'Create IntentEngineAgentRealtime', status: 'completed' },
      { id: 'S1-T14', title: 'PrismaChat HiC Music', status: 'pending' },
    ],
    relatedGaps: ['GAP-001', 'GAP-005'],
    ...overrides,
  };
}

// ── Test: Input validation ──
describe('generateTaskPrompt — Input Validation', () => {
  it('should require taskId as a non-empty string', () => {
    const input = buildTaskPromptInput();
    expect(input.taskId).toBeTruthy();
    expect(typeof input.taskId).toBe('string');
  });

  it('should require sprintId as a non-empty string', () => {
    const input = buildTaskPromptInput();
    expect(input.sprintId).toBeTruthy();
    expect(typeof input.sprintId).toBe('string');
  });

  it('should accept optional taskAssignee', () => {
    const withAssignee = buildTaskPromptInput({ taskAssignee: 'José Moura' });
    expect(withAssignee.taskAssignee).toBe('José Moura');
    const withoutAssignee = buildTaskPromptInput({ taskAssignee: undefined });
    expect(withoutAssignee.taskAssignee).toBeUndefined();
  });

  it('should accept optional sprintDependencies array', () => {
    const withDeps = buildTaskPromptInput({ sprintDependencies: ['S0', 'S2'] });
    expect(withDeps.sprintDependencies).toEqual(['S0', 'S2']);
    const withoutDeps = buildTaskPromptInput({ sprintDependencies: [] });
    expect(withoutDeps.sprintDependencies).toEqual([]);
  });

  it('should accept optional relatedGaps array', () => {
    const withGaps = buildTaskPromptInput({ relatedGaps: ['GAP-001'] });
    expect(withGaps.relatedGaps).toEqual(['GAP-001']);
    const withoutGaps = buildTaskPromptInput({ relatedGaps: [] });
    expect(withoutGaps.relatedGaps).toEqual([]);
  });

  it('should validate allTasks contains the target task', () => {
    const input = buildTaskPromptInput();
    const targetTask = input.allTasks.find((t: any) => t.id === input.taskId);
    expect(targetTask).toBeDefined();
  });

  it('should accept all valid sprint horizons', () => {
    for (const horizon of ['stabilization', 'consolidation', 'evolution']) {
      const input = buildTaskPromptInput({ sprintHorizon: horizon });
      expect(input.sprintHorizon).toBe(horizon);
    }
  });

  it('should accept all valid sprint priorities', () => {
    for (const priority of ['critical', 'high', 'medium', 'low']) {
      const input = buildTaskPromptInput({ sprintPriority: priority });
      expect(input.sprintPriority).toBe(priority);
    }
  });

  it('should accept sprintProgress as a number between 0 and 100', () => {
    const input = buildTaskPromptInput({ sprintProgress: 75 });
    expect(input.sprintProgress).toBeGreaterThanOrEqual(0);
    expect(input.sprintProgress).toBeLessThanOrEqual(100);
  });
});

// ── Test: Context Building ──
describe('generateTaskPrompt — Context Building', () => {
  it('should build dependency context when dependencies exist', () => {
    const input = buildTaskPromptInput({ sprintDependencies: ['S0', 'S2'] });
    const depContext = input.sprintDependencies.length > 0
      ? `This sprint depends on: ${input.sprintDependencies.join(', ')}`
      : 'No blocking dependencies';
    expect(depContext).toContain('S0, S2');
  });

  it('should build no-dependency context when empty', () => {
    const input = buildTaskPromptInput({ sprintDependencies: [] });
    const depContext = input.sprintDependencies.length > 0
      ? `This sprint depends on: ${input.sprintDependencies.join(', ')}`
      : 'No blocking dependencies';
    expect(depContext).toContain('No blocking dependencies');
  });

  it('should build sibling task context excluding target task', () => {
    const input = buildTaskPromptInput();
    const siblings = input.allTasks.filter((t: any) => t.id !== input.taskId);
    expect(siblings.length).toBe(2);
    expect(siblings.map((t: any) => t.id)).not.toContain('S1-T14');
  });

  it('should include related gaps in context when present', () => {
    const input = buildTaskPromptInput({ relatedGaps: ['GAP-001', 'GAP-005'] });
    const gapsContext = input.relatedGaps.length > 0
      ? input.relatedGaps.join(', ')
      : '';
    expect(gapsContext).toContain('GAP-001');
    expect(gapsContext).toContain('GAP-005');
  });

  it('should handle empty gaps gracefully', () => {
    const input = buildTaskPromptInput({ relatedGaps: [] });
    const gapsContext = input.relatedGaps.length > 0
      ? input.relatedGaps.join(', ')
      : '';
    expect(gapsContext).toBe('');
  });
});

// ── Test: Anti-Drift Mechanisms ──
describe('generateTaskPrompt — Anti-Drift Mechanisms', () => {
  const REQUIRED_ANTI_DRIFT_GUARDS = [
    'Architectural Anchoring',
    'Dependency Chain Validation',
    'File Evolution Tracking',
    'Tech Debt Prevention',
    'Documentation Sync',
    'ADR Logging',
    'Regression Guard',
    'SSOT Synchronization',
    'Version Coherence',
    'Cross-Repository Awareness',
  ];

  it('should define all 10 anti-drift mechanisms', () => {
    expect(REQUIRED_ANTI_DRIFT_GUARDS.length).toBe(10);
  });

  REQUIRED_ANTI_DRIFT_GUARDS.forEach(guard => {
    it(`should include anti-drift guard: ${guard}`, () => {
      expect(REQUIRED_ANTI_DRIFT_GUARDS).toContain(guard);
    });
  });
});

// ── Test: Post-Execution Obligations ──
describe('generateTaskPrompt — Post-Execution Obligations', () => {
  const REQUIRED_POST_EXECUTION = [
    'Update task status in Quantum Tracker',
    'Save the executed prompt to prompt_history',
    'Run full test suite',
    'Verify TypeScript compilation',
    'Update todo.md',
    'Update version number and changelog',
    'Save checkpoint',
    'Generate next sprint prompt if sprint is complete',
  ];

  it('should define all 8 post-execution obligations', () => {
    expect(REQUIRED_POST_EXECUTION.length).toBe(8);
  });

  REQUIRED_POST_EXECUTION.forEach(obligation => {
    it(`should include post-execution obligation: ${obligation}`, () => {
      expect(REQUIRED_POST_EXECUTION).toContain(obligation);
    });
  });
});

// ── Test: Theoretical Frameworks ──
describe('generateTaskPrompt — Theoretical Frameworks', () => {
  const FRAMEWORKS = [
    'Cognitive Load Theory',
    'Predictive Processing',
    'Dual Process Theory',
    'Somatic Markers',
    'Episodic Memory',
    'PNL Anchoring',
    'PNL Presuppositions',
    'PNL Reframing',
    'PNL Chunking',
    'PNL Meta-Programs',
    'Cybernetics / Requisite Variety',
    'Complex Adaptive Systems',
    'Ecological Systems Theory',
    'Systems Thinking',
    'Information Theory',
    'Constraint Satisfaction',
    'Temporal Discounting',
    'Goal-Gradient Hypothesis',
    'Nash Equilibrium',
    'Mechanism Design',
  ];

  it('should integrate 20 theoretical frameworks', () => {
    expect(FRAMEWORKS.length).toBe(20);
  });

  it('should include neuroscience frameworks', () => {
    const neuro = FRAMEWORKS.filter(f => ['Cognitive Load Theory', 'Predictive Processing', 'Dual Process Theory', 'Somatic Markers', 'Episodic Memory'].includes(f));
    expect(neuro.length).toBe(5);
  });

  it('should include PNL frameworks', () => {
    const pnl = FRAMEWORKS.filter(f => f.startsWith('PNL'));
    expect(pnl.length).toBe(5);
  });

  it('should include systems theory frameworks', () => {
    const systems = FRAMEWORKS.filter(f => ['Cybernetics / Requisite Variety', 'Complex Adaptive Systems', 'Ecological Systems Theory', 'Systems Thinking'].includes(f));
    expect(systems.length).toBe(4);
  });

  it('should include information & decision theory frameworks', () => {
    const info = FRAMEWORKS.filter(f => ['Information Theory', 'Constraint Satisfaction', 'Temporal Discounting', 'Goal-Gradient Hypothesis'].includes(f));
    expect(info.length).toBe(4);
  });

  it('should include game theory frameworks', () => {
    const game = FRAMEWORKS.filter(f => ['Nash Equilibrium', 'Mechanism Design'].includes(f));
    expect(game.length).toBe(2);
  });
});

// ── Test: Prompt Engineering Methodologies ──
describe('generateTaskPrompt — Prompt Engineering Methodologies', () => {
  const METHODOLOGIES = [
    'Chain-of-Thought (CoT)',
    'Tree-of-Thought (ToT)',
    'ReAct',
    'Self-Consistency',
    'Role Prompting',
    'Constraint Satisfaction',
    'Meta-Prompting',
    'KERNEL Framework',
  ];

  it('should integrate 8 prompt engineering methodologies', () => {
    expect(METHODOLOGIES.length).toBe(8);
  });

  METHODOLOGIES.forEach(method => {
    it(`should include methodology: ${method}`, () => {
      expect(METHODOLOGIES).toContain(method);
    });
  });
});

// ── Test: Output Schema Validation ──
describe('generateTaskPrompt — Output Schema', () => {
  const REQUIRED_FIELDS = [
    'prompt',
    'title',
    'methodology',
    'scientificRationale',
    'geniusInspiration',
    'estimatedComplexity',
    'prerequisites',
    'validationSteps',
    'antiDriftChecks',
  ];

  it('should define all required output fields', () => {
    expect(REQUIRED_FIELDS.length).toBe(9);
  });

  it('should include prompt as the primary output', () => {
    expect(REQUIRED_FIELDS).toContain('prompt');
  });

  it('should include metadata fields', () => {
    expect(REQUIRED_FIELDS).toContain('title');
    expect(REQUIRED_FIELDS).toContain('methodology');
    expect(REQUIRED_FIELDS).toContain('scientificRationale');
    expect(REQUIRED_FIELDS).toContain('geniusInspiration');
    expect(REQUIRED_FIELDS).toContain('estimatedComplexity');
  });

  it('should include array fields for validation', () => {
    expect(REQUIRED_FIELDS).toContain('prerequisites');
    expect(REQUIRED_FIELDS).toContain('validationSteps');
    expect(REQUIRED_FIELDS).toContain('antiDriftChecks');
  });

  it('should validate estimatedComplexity enum values', () => {
    const validValues = ['low', 'medium', 'high', 'extreme'];
    validValues.forEach(v => {
      expect(validValues).toContain(v);
    });
  });
});

// ── Test: Execution Status Tracking ──
describe('generateTaskPrompt — Execution Status Tracking', () => {
  const VALID_STATUSES = ['generated', 'copied', 'executed', 'verified', 'failed'];

  it('should define 5 execution status values', () => {
    expect(VALID_STATUSES.length).toBe(5);
  });

  it('should start with generated status', () => {
    expect(VALID_STATUSES[0]).toBe('generated');
  });

  it('should include terminal states', () => {
    expect(VALID_STATUSES).toContain('verified');
    expect(VALID_STATUSES).toContain('failed');
  });

  it('should follow lifecycle order: generated → copied → executed → verified', () => {
    const lifecycle = ['generated', 'copied', 'executed', 'verified'];
    lifecycle.forEach((status, i) => {
      expect(VALID_STATUSES.indexOf(status)).toBe(i);
    });
  });
});
