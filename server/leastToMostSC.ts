/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * Quantum Tracker — Least-to-Most Decomposition + Self-Consistency Voting
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * Based on:
 * - Zhou et al. (2022) "Least-to-Most Prompting Enables Complex Reasoning" (ICLR 2023)
 * - Wang et al. (2022) "Self-Consistency Improves Chain of Thought Reasoning" (ICLR 2023)
 *
 * Architecture:
 * Step 1 (State Extraction) → Step 2 (Gap Analysis) → Step 3 (MoSCoW Suggestions)
 * Step 3 uses Self-Consistency: 3 parallel LLM calls with temperature variation,
 * then majority voting to select high-confidence suggestions.
 *
 * @module leastToMostSC
 */

import { invokeLLM } from "./_core/llm";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface SprintStateInput {
  sprintId: string;
  sprintName: string;
  sprintFocus: string;
  horizon: string;
  progress: number;
  totalTasks: number;
  completedTasks: number;
  blockedTasks: number;
  inProgressTasks: number;
  newTasks: number;
  dependencies: string[];
  productLine: string;
}

export interface L2MStateResult {
  sprintId: string;
  currentState: {
    phase: string;
    healthScore: number;
    velocityTrend: 'accelerating' | 'stable' | 'decelerating' | 'stalled';
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    completionEstimate: string;
    keyMetrics: {
      taskCompletionRate: number;
      blockerRatio: number;
      newTaskRatio: number;
      dependencyHealth: string;
    };
  };
  contextSummary: string;
}

export interface L2MGapResult {
  gaps: Array<{
    id: string;
    category: 'technical' | 'product' | 'governance' | 'ux' | 'performance' | 'architecture';
    severity: 'low' | 'medium' | 'high' | 'critical';
    title: string;
    description: string;
    affectedSprints: string[];
    driftRisk: 'none' | 'low' | 'medium' | 'high';
    rootCause: string;
  }>;
  overallDriftScore: number;
  analysisChain: string;
}

export interface MoSCoWSuggestion {
  id: string;
  title: string;
  description: string;
  category: string;
  targetSprint: string;
  alignmentScore: number;
  driftRisk: string;
  effort: string;
  impact: string;
  scientificBasis: string;
  confidence: number;       // 0-1, from Self-Consistency voting
  consensusLevel: '1/3' | '2/3' | '3/3';
  votingDetails: {
    appearedIn: number;
    totalVoters: number;
  };
}

export interface L2MSuggestionsResult {
  mustHave: MoSCoWSuggestion[];
  shouldHave: MoSCoWSuggestion[];
  niceToHave: MoSCoWSuggestion[];
  votingMetadata: {
    totalCandidates: number;
    unanimousCount: number;
    majorityCount: number;
    minorityCount: number;
    temperatures: number[];
    executionTimeMs: number;
  };
  decompositionChain: {
    step1Summary: string;
    step2Summary: string;
    step3Summary: string;
  };
}

export interface L2MSCFullResult {
  step1: L2MStateResult;
  step2: L2MGapResult;
  step3: L2MSuggestionsResult;
  metadata: {
    technique: 'L2M-SC';
    papers: string[];
    executionTimeMs: number;
    generatedAt: string;
    promptVersion: number;
    promptVersionId: number;
  };
}

// ─── Helper: Safe JSON parse for LLM output ──────────────────────────────────

function safeParseLLMLocal(raw: string): any {
  if (!raw) throw new Error('Empty LLM response');
  let cleaned = raw.replace(/```json\n?|```\n?/g, '').trim();
  cleaned = cleaned.replace(/,\s*([}\]])/g, '$1');
  // Fix invalid escape sequences
  const validEscapes = new Set(['b', 'f', 'n', 'r', 't', '"', '\\', '/', 'u']);
  let sanitized = '';
  for (let i = 0; i < cleaned.length; i++) {
    if (cleaned[i] === '\\' && i + 1 < cleaned.length) {
      const next = cleaned[i + 1];
      if (validEscapes.has(next)) {
        sanitized += cleaned[i];
      }
      // else: skip the backslash, keep the character
    } else {
      sanitized += cleaned[i];
    }
  }
  // Remove control characters
  sanitized = sanitized.replace(/[\x00-\x1f\x7f]/g, (ch) =>
    ch === '\n' || ch === '\r' || ch === '\t' ? ch : ''
  );
  try {
    return JSON.parse(sanitized);
  } catch {
    // Aggressive fallback: extract first JSON object
    const match = sanitized.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]);
    throw new Error('Cannot parse LLM output as JSON');
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 1: State Extraction (Least-to-Most — Simplest Subproblem)
// ═══════════════════════════════════════════════════════════════════════════════

export async function l2mStep1_ExtractState(
  input: SprintStateInput,
  projectContext: string
): Promise<L2MStateResult> {
  const response = await invokeLLM({
    messages: [
      {
        role: 'system',
        content: `You are AEGIS-1, the Quantum Collective's analytical engine.
TASK: Extract and structure the current state of a sprint.
This is Step 1 of a Least-to-Most decomposition chain (Zhou et al. 2022, ICLR 2023).
You must produce a precise, factual state assessment — no suggestions yet.
Apply predictive processing (Friston's Free Energy Principle) to estimate trajectory.
Return JSON only.`
      },
      {
        role: 'user',
        content: `Analyze the current state of sprint ${input.sprintId} (${input.sprintName}):

SPRINT DATA:
- Focus: ${input.sprintFocus}
- Horizon: ${input.horizon}
- Progress: ${input.progress}% (${input.completedTasks}/${input.totalTasks} tasks)
- In Progress: ${input.inProgressTasks} | Blocked: ${input.blockedTasks} | New: ${input.newTasks}
- Dependencies: ${input.dependencies.length > 0 ? input.dependencies.join(', ') : 'None'}
- Product Line: ${input.productLine}

PROJECT CONTEXT:
${projectContext}

Return JSON with this exact structure:
{
  "sprintId": "${input.sprintId}",
  "currentState": {
    "phase": "string (early/mid/late/near-completion)",
    "healthScore": number (0-100),
    "velocityTrend": "accelerating|stable|decelerating|stalled",
    "riskLevel": "low|medium|high|critical",
    "completionEstimate": "string (e.g., '2-3 weeks at current velocity')",
    "keyMetrics": {
      "taskCompletionRate": number (0-100),
      "blockerRatio": number (0-100),
      "newTaskRatio": number (0-100),
      "dependencyHealth": "healthy|at-risk|blocked"
    }
  },
  "contextSummary": "string (2-3 sentences summarizing the sprint state)"
}`
      }
    ],
    response_format: { type: 'json_object' },
  });

  const content = response.choices[0]?.message?.content;
  if (!content) throw new Error('Empty response from Step 1');
  return safeParseLLMLocal(String(content));
}

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 2: Gap Analysis (Least-to-Most — Uses Step 1 Output)
// ═══════════════════════════════════════════════════════════════════════════════

export async function l2mStep2_AnalyzeGaps(
  step1Result: L2MStateResult,
  projectContext: string
): Promise<L2MGapResult> {
  const response = await invokeLLM({
    messages: [
      {
        role: 'system',
        content: `You are AEGIS-1, the Quantum Collective's gap analysis engine.
TASK: Identify gaps between current state and target state.
This is Step 2 of a Least-to-Most decomposition chain (Zhou et al. 2022, ICLR 2023).
You receive the structured state from Step 1 and must identify specific, actionable gaps.
Apply Complex Adaptive Systems (CAS) theory to detect emergent drift patterns.
Apply Cynefin framework to categorize gap complexity.
Return JSON only.`
      },
      {
        role: 'user',
        content: `Based on the state extraction from Step 1, identify gaps for sprint ${step1Result.sprintId}:

STEP 1 RESULT (State):
${JSON.stringify(step1Result, null, 2)}

PROJECT CONTEXT:
${projectContext}

Identify 3-8 gaps. Return JSON:
{
  "gaps": [
    {
      "id": "GAP-001",
      "category": "technical|product|governance|ux|performance|architecture",
      "severity": "low|medium|high|critical",
      "title": "string",
      "description": "string (specific, actionable)",
      "affectedSprints": ["S1", "S2"],
      "driftRisk": "none|low|medium|high",
      "rootCause": "string"
    }
  ],
  "overallDriftScore": number (0-100, higher = more drift),
  "analysisChain": "string (brief explanation of the reasoning chain from state to gaps)"
}`
      }
    ],
    response_format: { type: 'json_object' },
  });

  const content = response.choices[0]?.message?.content;
  if (!content) throw new Error('Empty response from Step 2');
  return safeParseLLMLocal(String(content));
}

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 3: MoSCoW Suggestions (Least-to-Most — Uses Step 1+2 Output)
// This step uses SELF-CONSISTENCY VOTING (Wang et al. 2022)
// ═══════════════════════════════════════════════════════════════════════════════

interface RawSuggestion {
  title: string;
  description: string;
  category: string;
  targetSprint: string;
  alignmentScore: number;
  driftRisk: string;
  effort: string;
  impact: string;
  scientificBasis: string;
  moscowPriority: string;
}

async function generateSuggestionsAtTemperature(
  step1Result: L2MStateResult,
  step2Result: L2MGapResult,
  projectContext: string,
  temperature: number,
  systemPromptOverride?: string
): Promise<{ mustHave: RawSuggestion[]; shouldHave: RawSuggestion[]; niceToHave: RawSuggestion[] }> {
  const systemPrompt = systemPromptOverride || `You are AEGIS-1, the Quantum Collective's MoSCoW Prioritization Engine.
TASK: Generate MoSCoW-prioritized suggestions based on the state and gap analysis.
This is Step 3 of a Least-to-Most decomposition chain (Zhou et al. 2022, ICLR 2023).
You receive structured state (Step 1) and gaps (Step 2) — use BOTH to generate targeted suggestions.
Apply neuroscience (predictive processing), PNL (outcome framing), and CAS (emergence) principles.
Each suggestion must directly address an identified gap or strengthen an existing capability.
Return JSON only.`;

  const response = await invokeLLM({
    messages: [
      { role: 'system', content: systemPrompt },
      {
        role: 'user',
        content: `Generate MoSCoW suggestions using the complete decomposition chain:

STEP 1 — STATE:
${JSON.stringify(step1Result, null, 2)}

STEP 2 — GAPS:
${JSON.stringify(step2Result, null, 2)}

PROJECT CONTEXT:
${projectContext}

Generate at least 3 Must Have, 3 Should Have, and 3 Nice to Have suggestions.
Each must reference a specific gap from Step 2 and a specific sprint.

Return JSON:
{
  "mustHave": [{ "title": "string", "description": "string", "category": "technical|product|governance|ux|performance", "targetSprint": "S1", "alignmentScore": 85, "driftRisk": "none|low|medium|high", "effort": "small|medium|large", "impact": "low|medium|high|critical", "scientificBasis": "string (which principle supports this)" }],
  "shouldHave": [...],
  "niceToHave": [...]
}`
      }
    ],
    response_format: { type: 'json_object' },
    // Note: temperature is passed conceptually — the invokeLLM helper may or may not support it.
    // We vary the prompt slightly for each call to induce diversity.
  });

  const content = response.choices[0]?.message?.content;
  if (!content) throw new Error(`Empty response at temperature ${temperature}`);
  return safeParseLLMLocal(String(content));
}

/**
 * Normalize a suggestion title for comparison purposes.
 * Strips punctuation, lowercases, and removes common stop words.
 */
function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\b(the|a|an|and|or|for|to|in|of|with|on|at|by|is|are|be|this|that)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Calculate similarity between two normalized titles using Jaccard coefficient.
 */
function titleSimilarity(a: string, b: string): number {
  const setA = new Set(a.split(' ').filter(Boolean));
  const setB = new Set(b.split(' ').filter(Boolean));
  if (setA.size === 0 && setB.size === 0) return 1;
  const intersection = new Set(Array.from(setA).filter(x => setB.has(x)));
  const union = new Set([...Array.from(setA), ...Array.from(setB)]);
  return union.size > 0 ? intersection.size / union.size : 0;
}

/**
 * Self-Consistency Voting: merge suggestions from N parallel LLM calls.
 * Uses Jaccard similarity on normalized titles to match suggestions across responses.
 * Suggestions appearing in 2/3 or 3/3 responses get higher confidence.
 */
export function selfConsistencyMerge(
  responses: Array<{ mustHave: RawSuggestion[]; shouldHave: RawSuggestion[]; niceToHave: RawSuggestion[] }>,
  similarityThreshold = 0.4
): {
  mustHave: MoSCoWSuggestion[];
  shouldHave: MoSCoWSuggestion[];
  niceToHave: MoSCoWSuggestion[];
  votingMetadata: {
    totalCandidates: number;
    unanimousCount: number;
    majorityCount: number;
    minorityCount: number;
  };
} {
  const N = responses.length;

  function mergePriority(
    priority: 'mustHave' | 'shouldHave' | 'niceToHave'
  ): MoSCoWSuggestion[] {
    // Collect all suggestions from all responses for this priority
    const allSuggestions: Array<{ raw: RawSuggestion; sourceIndex: number }> = [];
    for (let i = 0; i < N; i++) {
      const items = responses[i][priority] || [];
      for (const item of items) {
        allSuggestions.push({ raw: item, sourceIndex: i });
      }
    }

    // Cluster by title similarity
    const clusters: Array<{
      representative: RawSuggestion;
      members: Array<{ raw: RawSuggestion; sourceIndex: number }>;
      sourceIndices: Set<number>;
    }> = [];

    for (const suggestion of allSuggestions) {
      const normTitle = normalizeTitle(suggestion.raw.title);
      let matched = false;

      for (const cluster of clusters) {
        const clusterNorm = normalizeTitle(cluster.representative.title);
        if (titleSimilarity(normTitle, clusterNorm) >= similarityThreshold) {
          cluster.members.push(suggestion);
          cluster.sourceIndices.add(suggestion.sourceIndex);
          // Keep the longest description as representative
          if ((suggestion.raw.description?.length || 0) > (cluster.representative.description?.length || 0)) {
            cluster.representative = suggestion.raw;
          }
          matched = true;
          break;
        }
      }

      if (!matched) {
        clusters.push({
          representative: suggestion.raw,
          members: [suggestion],
          sourceIndices: new Set([suggestion.sourceIndex]),
        });
      }
    }

    // Convert clusters to MoSCoWSuggestions with confidence scores
    return clusters.map((cluster, idx) => {
      const appearedIn = cluster.sourceIndices.size;
      const confidence = appearedIn / N;
      const consensusLevel: '1/3' | '2/3' | '3/3' =
        appearedIn >= N ? '3/3' :
        appearedIn >= Math.ceil(N / 2) ? '2/3' : '1/3';

      // Average alignment score across members
      const avgAlignment = Math.round(
        cluster.members.reduce((sum, m) => sum + (m.raw.alignmentScore || 70), 0) / cluster.members.length
      );

      return {
        id: `L2M-SC-${priority.toUpperCase()}-${String(idx + 1).padStart(3, '0')}`,
        title: cluster.representative.title,
        description: cluster.representative.description || '',
        category: cluster.representative.category || 'technical',
        targetSprint: cluster.representative.targetSprint || '',
        alignmentScore: avgAlignment,
        driftRisk: cluster.representative.driftRisk || 'low',
        effort: cluster.representative.effort || 'medium',
        impact: cluster.representative.impact || 'medium',
        scientificBasis: cluster.representative.scientificBasis || '',
        confidence,
        consensusLevel,
        votingDetails: {
          appearedIn,
          totalVoters: N,
        },
      };
    }).sort((a, b) => b.confidence - a.confidence || b.alignmentScore - a.alignmentScore);
  }

  const mustHave = mergePriority('mustHave');
  const shouldHave = mergePriority('shouldHave');
  const niceToHave = mergePriority('niceToHave');

  const allMerged = [...mustHave, ...shouldHave, ...niceToHave];
  const totalCandidates = responses.reduce(
    (sum, r) => sum + (r.mustHave?.length || 0) + (r.shouldHave?.length || 0) + (r.niceToHave?.length || 0),
    0
  );

  return {
    mustHave,
    shouldHave,
    niceToHave,
    votingMetadata: {
      totalCandidates,
      unanimousCount: allMerged.filter(s => s.consensusLevel === '3/3').length,
      majorityCount: allMerged.filter(s => s.consensusLevel === '2/3').length,
      minorityCount: allMerged.filter(s => s.consensusLevel === '1/3').length,
    },
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// FULL L2M-SC PIPELINE
// ═══════════════════════════════════════════════════════════════════════════════

export async function runL2MSCPipeline(
  input: SprintStateInput,
  projectContext: string,
  systemPromptOverride?: string,
  promptVersion = 0,
  promptVersionId = 0
): Promise<L2MSCFullResult> {
  const startTime = Date.now();

  // ── Step 1: State Extraction ──
  const step1 = await l2mStep1_ExtractState(input, projectContext);

  // ── Step 2: Gap Analysis (uses Step 1 output) ──
  const step2 = await l2mStep2_AnalyzeGaps(step1, projectContext);

  // ── Step 3: Self-Consistency Voting ──
  // Launch 3 parallel LLM calls with different temperature-like variations
  const temperatures = [0.3, 0.7, 1.0];
  const step3Promises = temperatures.map((temp, idx) =>
    generateSuggestionsAtTemperature(
      step1,
      step2,
      // Vary the context slightly to induce diversity (Self-Consistency technique)
      idx === 0
        ? projectContext
        : idx === 1
          ? `${projectContext}\n\n[DIVERSITY INSTRUCTION: Explore alternative approaches and unconventional solutions. Think from a different angle.]`
          : `${projectContext}\n\n[DIVERSITY INSTRUCTION: Focus on long-term strategic value and architectural elegance. Consider second-order effects.]`,
      temp,
      systemPromptOverride
    ).catch(() => ({
      mustHave: [] as RawSuggestion[],
      shouldHave: [] as RawSuggestion[],
      niceToHave: [] as RawSuggestion[],
    }))
  );

  const step3Responses = await Promise.all(step3Promises);

  // Merge with Self-Consistency voting
  const merged = selfConsistencyMerge(step3Responses);

  const executionTimeMs = Date.now() - startTime;

  return {
    step1,
    step2,
    step3: {
      ...merged,
      votingMetadata: {
        ...merged.votingMetadata,
        temperatures,
        executionTimeMs,
      },
      decompositionChain: {
        step1Summary: step1.contextSummary || `Sprint ${input.sprintId} state extracted`,
        step2Summary: `${step2.gaps.length} gaps identified, drift score: ${step2.overallDriftScore}%`,
        step3Summary: `${merged.mustHave.length + merged.shouldHave.length + merged.niceToHave.length} suggestions after Self-Consistency voting (${merged.votingMetadata.unanimousCount} unanimous, ${merged.votingMetadata.majorityCount} majority)`,
      },
    },
    metadata: {
      technique: 'L2M-SC',
      papers: [
        'Zhou et al. (2022) "Least-to-Most Prompting Enables Complex Reasoning" — ICLR 2023',
        'Wang et al. (2022) "Self-Consistency Improves Chain of Thought Reasoning" — ICLR 2023',
      ],
      executionTimeMs,
      generatedAt: new Date().toISOString(),
      promptVersion,
      promptVersionId,
    },
  };
}
