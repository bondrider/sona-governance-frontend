/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * Tests for Least-to-Most Decomposition + Self-Consistency Voting (ST1-T46/T47)
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * Tests the core selfConsistencyMerge function and type contracts.
 * LLM-dependent functions (l2mStep1, l2mStep2, runL2MSCPipeline) are integration tests
 * and are covered by the safeParseLLM tests + manual validation.
 */
import { describe, it, expect } from 'vitest';
import {
  selfConsistencyMerge,
  type MoSCoWSuggestion,
  type L2MStateResult,
  type L2MGapResult,
  type L2MSuggestionsResult,
  type L2MSCFullResult,
  type SprintStateInput,
} from './leastToMostSC';

// ─── Helper: create a raw suggestion ─────────────────────────────────────────
function rawSuggestion(overrides: Partial<{
  title: string; description: string; category: string; targetSprint: string;
  alignmentScore: number; driftRisk: string; effort: string; impact: string;
  scientificBasis: string; moscowPriority: string;
}> = {}) {
  return {
    title: overrides.title || 'Default Suggestion',
    description: overrides.description || 'A test suggestion',
    category: overrides.category || 'technical',
    targetSprint: overrides.targetSprint || 'S1',
    alignmentScore: overrides.alignmentScore ?? 80,
    driftRisk: overrides.driftRisk || 'low',
    effort: overrides.effort || 'medium',
    impact: overrides.impact || 'high',
    scientificBasis: overrides.scientificBasis || 'Predictive processing',
    moscowPriority: overrides.moscowPriority || 'must-have',
  };
}

describe('selfConsistencyMerge — Self-Consistency Voting Engine', () => {
  it('should return empty arrays when all responses are empty', () => {
    const result = selfConsistencyMerge([
      { mustHave: [], shouldHave: [], niceToHave: [] },
      { mustHave: [], shouldHave: [], niceToHave: [] },
      { mustHave: [], shouldHave: [], niceToHave: [] },
    ]);
    expect(result.mustHave).toHaveLength(0);
    expect(result.shouldHave).toHaveLength(0);
    expect(result.niceToHave).toHaveLength(0);
    expect(result.votingMetadata.totalCandidates).toBe(0);
    expect(result.votingMetadata.unanimousCount).toBe(0);
    expect(result.votingMetadata.majorityCount).toBe(0);
    expect(result.votingMetadata.minorityCount).toBe(0);
  });

  it('should mark suggestions appearing in all 3 responses as 3/3 unanimous', () => {
    const suggestion = rawSuggestion({ title: 'Implement EventBus' });
    const result = selfConsistencyMerge([
      { mustHave: [suggestion], shouldHave: [], niceToHave: [] },
      { mustHave: [suggestion], shouldHave: [], niceToHave: [] },
      { mustHave: [suggestion], shouldHave: [], niceToHave: [] },
    ]);
    expect(result.mustHave).toHaveLength(1);
    expect(result.mustHave[0].consensusLevel).toBe('3/3');
    expect(result.mustHave[0].confidence).toBe(1);
    expect(result.mustHave[0].votingDetails.appearedIn).toBe(3);
    expect(result.mustHave[0].votingDetails.totalVoters).toBe(3);
    expect(result.votingMetadata.unanimousCount).toBe(1);
  });

  it('should mark suggestions appearing in 2/3 responses as 2/3 majority', () => {
    const suggestion = rawSuggestion({ title: 'Add VORA Foundation' });
    const result = selfConsistencyMerge([
      { mustHave: [suggestion], shouldHave: [], niceToHave: [] },
      { mustHave: [suggestion], shouldHave: [], niceToHave: [] },
      { mustHave: [], shouldHave: [], niceToHave: [] },
    ]);
    expect(result.mustHave).toHaveLength(1);
    expect(result.mustHave[0].consensusLevel).toBe('2/3');
    expect(result.mustHave[0].confidence).toBeCloseTo(2 / 3, 2);
    expect(result.votingMetadata.majorityCount).toBe(1);
  });

  it('should mark suggestions appearing in only 1/3 responses as 1/3 minority', () => {
    const suggestion = rawSuggestion({ title: 'Nice UI polish' });
    const result = selfConsistencyMerge([
      { mustHave: [], shouldHave: [], niceToHave: [suggestion] },
      { mustHave: [], shouldHave: [], niceToHave: [] },
      { mustHave: [], shouldHave: [], niceToHave: [] },
    ]);
    expect(result.niceToHave).toHaveLength(1);
    expect(result.niceToHave[0].consensusLevel).toBe('1/3');
    expect(result.niceToHave[0].confidence).toBeCloseTo(1 / 3, 2);
    expect(result.votingMetadata.minorityCount).toBe(1);
  });

  it('should cluster similar titles across responses (Jaccard similarity)', () => {
    const result = selfConsistencyMerge([
      { mustHave: [rawSuggestion({ title: 'Implement the EventBus system' })], shouldHave: [], niceToHave: [] },
      { mustHave: [rawSuggestion({ title: 'Implement EventBus system' })], shouldHave: [], niceToHave: [] },
      { mustHave: [rawSuggestion({ title: 'EventBus system implementation' })], shouldHave: [], niceToHave: [] },
    ]);
    // Should cluster all 3 into a single suggestion with 3/3 consensus
    expect(result.mustHave).toHaveLength(1);
    expect(result.mustHave[0].consensusLevel).toBe('3/3');
  });

  it('should keep distinct suggestions separate when titles are very different', () => {
    const result = selfConsistencyMerge([
      { mustHave: [rawSuggestion({ title: 'EventBus architecture' })], shouldHave: [], niceToHave: [] },
      { mustHave: [rawSuggestion({ title: 'Database migration tool' })], shouldHave: [], niceToHave: [] },
      { mustHave: [rawSuggestion({ title: 'UI accessibility audit' })], shouldHave: [], niceToHave: [] },
    ]);
    // All 3 are different, should result in 3 separate items each at 1/3
    expect(result.mustHave).toHaveLength(3);
    result.mustHave.forEach(s => {
      expect(s.consensusLevel).toBe('1/3');
    });
  });

  it('should sort by confidence descending, then alignment score descending', () => {
    const result = selfConsistencyMerge([
      {
        mustHave: [
          rawSuggestion({ title: 'Unanimous EventBus integration', alignmentScore: 90 }),
          rawSuggestion({ title: 'Rare database sharding feature', alignmentScore: 95 }),
        ],
        shouldHave: [],
        niceToHave: [],
      },
      {
        mustHave: [
          rawSuggestion({ title: 'Unanimous EventBus integration', alignmentScore: 85 }),
        ],
        shouldHave: [],
        niceToHave: [],
      },
      {
        mustHave: [
          rawSuggestion({ title: 'Unanimous EventBus integration', alignmentScore: 92 }),
        ],
        shouldHave: [],
        niceToHave: [],
      },
    ]);
    // "Unanimous EventBus integration" appears 3/3 (confidence=1), "Rare database sharding" appears 1/3 (confidence=0.33)
    expect(result.mustHave).toHaveLength(2);
    expect(result.mustHave[0].confidence).toBe(1);
    expect(result.mustHave[0].title).toContain('EventBus');
    expect(result.mustHave[1].confidence).toBeCloseTo(1 / 3, 2);
    expect(result.mustHave[1].title).toContain('database sharding');
  });

  it('should average alignment scores across clustered members', () => {
    const result = selfConsistencyMerge([
      { mustHave: [rawSuggestion({ title: 'EventBus', alignmentScore: 80 })], shouldHave: [], niceToHave: [] },
      { mustHave: [rawSuggestion({ title: 'EventBus', alignmentScore: 90 })], shouldHave: [], niceToHave: [] },
      { mustHave: [rawSuggestion({ title: 'EventBus', alignmentScore: 100 })], shouldHave: [], niceToHave: [] },
    ]);
    expect(result.mustHave[0].alignmentScore).toBe(90); // avg(80, 90, 100)
  });

  it('should keep the longest description as representative', () => {
    const result = selfConsistencyMerge([
      { mustHave: [rawSuggestion({ title: 'EventBus', description: 'Short' })], shouldHave: [], niceToHave: [] },
      { mustHave: [rawSuggestion({ title: 'EventBus', description: 'A much longer and more detailed description of the EventBus system' })], shouldHave: [], niceToHave: [] },
      { mustHave: [rawSuggestion({ title: 'EventBus', description: 'Medium length desc' })], shouldHave: [], niceToHave: [] },
    ]);
    expect(result.mustHave[0].description).toContain('much longer');
  });

  it('should correctly count totalCandidates across all responses', () => {
    const result = selfConsistencyMerge([
      { mustHave: [rawSuggestion(), rawSuggestion({ title: 'B' })], shouldHave: [rawSuggestion({ title: 'C' })], niceToHave: [] },
      { mustHave: [rawSuggestion()], shouldHave: [], niceToHave: [rawSuggestion({ title: 'D' })] },
      { mustHave: [], shouldHave: [rawSuggestion({ title: 'E' })], niceToHave: [] },
    ]);
    // 2+1+0 + 1+0+0 + 0+1+1 = 5 total candidates (before dedup)
    // Wait: response 1 has 2+1+0=3, response 2 has 1+0+1=2, response 3 has 0+1+0=1 → 6
    expect(result.votingMetadata.totalCandidates).toBe(6);
  });

  it('should generate proper L2M-SC IDs for each suggestion', () => {
    const result = selfConsistencyMerge([
      { mustHave: [rawSuggestion({ title: 'A' }), rawSuggestion({ title: 'B' })], shouldHave: [], niceToHave: [] },
      { mustHave: [], shouldHave: [], niceToHave: [] },
      { mustHave: [], shouldHave: [], niceToHave: [] },
    ]);
    expect(result.mustHave[0].id).toMatch(/^L2M-SC-MUSTHAVE-\d{3}$/);
    expect(result.mustHave[1].id).toMatch(/^L2M-SC-MUSTHAVE-\d{3}$/);
  });

  it('should handle mixed consensus levels in a single priority', () => {
    const result = selfConsistencyMerge([
      {
        mustHave: [
          rawSuggestion({ title: 'Unanimous item' }),
          rawSuggestion({ title: 'Majority item' }),
          rawSuggestion({ title: 'Minority item' }),
        ],
        shouldHave: [],
        niceToHave: [],
      },
      {
        mustHave: [
          rawSuggestion({ title: 'Unanimous item' }),
          rawSuggestion({ title: 'Majority item' }),
        ],
        shouldHave: [],
        niceToHave: [],
      },
      {
        mustHave: [
          rawSuggestion({ title: 'Unanimous item' }),
        ],
        shouldHave: [],
        niceToHave: [],
      },
    ]);
    const unanimous = result.mustHave.find(s => s.title === 'Unanimous item');
    const majority = result.mustHave.find(s => s.title === 'Majority item');
    const minority = result.mustHave.find(s => s.title === 'Minority item');
    expect(unanimous?.consensusLevel).toBe('3/3');
    expect(majority?.consensusLevel).toBe('2/3');
    expect(minority?.consensusLevel).toBe('1/3');
  });

  it('should handle responses with missing priority arrays gracefully', () => {
    const result = selfConsistencyMerge([
      { mustHave: [rawSuggestion()], shouldHave: [], niceToHave: [] },
      { mustHave: undefined as any, shouldHave: [rawSuggestion({ title: 'X' })], niceToHave: undefined as any },
      { mustHave: [], shouldHave: [], niceToHave: [] },
    ]);
    // Should not throw
    expect(result.mustHave.length).toBeGreaterThanOrEqual(0);
    expect(result.shouldHave.length).toBeGreaterThanOrEqual(0);
  });
});

describe('L2M-SC Type Contracts', () => {
  it('SprintStateInput should have all required fields', () => {
    const input: SprintStateInput = {
      sprintId: 'S1',
      sprintName: 'Intent Engine v2',
      sprintFocus: 'Stabilization',
      horizon: 'Stabilization',
      progress: 86,
      totalTasks: 14,
      completedTasks: 12,
      blockedTasks: 0,
      inProgressTasks: 1,
      newTasks: 1,
      dependencies: [],
      productLine: 'tracker',
    };
    expect(input.sprintId).toBe('S1');
    expect(input.progress).toBe(86);
  });

  it('L2MStateResult should have currentState with all metrics', () => {
    const result: L2MStateResult = {
      sprintId: 'S1',
      currentState: {
        phase: 'stabilization',
        healthScore: 85,
        velocityTrend: 'accelerating',
        riskLevel: 'low',
        completionEstimate: '2 weeks',
        keyMetrics: {
          taskCompletionRate: 0.86,
          blockerRatio: 0,
          newTaskRatio: 0.07,
          dependencyHealth: 'healthy',
        },
      },
      contextSummary: 'Sprint S1 is in good shape',
    };
    expect(result.currentState.healthScore).toBe(85);
    expect(result.currentState.keyMetrics.taskCompletionRate).toBe(0.86);
  });

  it('L2MGapResult should have gaps array with severity levels', () => {
    const result: L2MGapResult = {
      gaps: [
        {
          id: 'GAP-001',
          category: 'technical',
          severity: 'high',
          title: 'Missing EventBus',
          description: 'No event system',
          affectedSprints: ['S1', 'S2'],
          driftRisk: 'medium',
          rootCause: 'Architecture gap',
        },
      ],
      overallDriftScore: 25,
      analysisChain: 'Step 2 analysis chain',
    };
    expect(result.gaps).toHaveLength(1);
    expect(result.gaps[0].severity).toBe('high');
    expect(result.overallDriftScore).toBe(25);
  });

  it('MoSCoWSuggestion should have confidence and consensusLevel', () => {
    const suggestion: MoSCoWSuggestion = {
      id: 'L2M-SC-MUSTHAVE-001',
      title: 'Test',
      description: 'Test desc',
      category: 'technical',
      targetSprint: 'S1',
      alignmentScore: 90,
      driftRisk: 'low',
      effort: 'medium',
      impact: 'high',
      scientificBasis: 'Predictive processing',
      confidence: 1,
      consensusLevel: '3/3',
      votingDetails: { appearedIn: 3, totalVoters: 3 },
    };
    expect(suggestion.confidence).toBe(1);
    expect(suggestion.consensusLevel).toBe('3/3');
  });

  it('L2MSCFullResult should have all 3 steps and metadata', () => {
    const result: L2MSCFullResult = {
      step1: {
        sprintId: 'S1',
        currentState: {
          phase: 'active', healthScore: 80, velocityTrend: 'stable',
          riskLevel: 'medium', completionEstimate: '3 weeks',
          keyMetrics: { taskCompletionRate: 0.5, blockerRatio: 0.1, newTaskRatio: 0.2, dependencyHealth: 'ok' },
        },
        contextSummary: 'Summary',
      },
      step2: {
        gaps: [],
        overallDriftScore: 10,
        analysisChain: 'Chain',
      },
      step3: {
        mustHave: [], shouldHave: [], niceToHave: [],
        votingMetadata: { totalCandidates: 0, unanimousCount: 0, majorityCount: 0, minorityCount: 0, temperatures: [0.3, 0.7, 1.0], executionTimeMs: 5000 },
        decompositionChain: { step1Summary: 'S1', step2Summary: 'S2', step3Summary: 'S3' },
      },
      metadata: {
        technique: 'L2M-SC',
        papers: ['Zhou et al. 2022', 'Wang et al. 2022'],
        executionTimeMs: 5000,
        generatedAt: new Date().toISOString(),
        promptVersion: 1,
        promptVersionId: 1,
      },
    };
    expect(result.metadata.technique).toBe('L2M-SC');
    expect(result.metadata.papers).toHaveLength(2);
    expect(result.step3.votingMetadata.temperatures).toEqual([0.3, 0.7, 1.0]);
  });
});
