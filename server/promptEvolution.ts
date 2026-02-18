/**
 * Self-Evolving Prompt Engine — Resolution Path A (TRACKER-1)
 *
 * Implements the SCOPE Framework (Pei et al., 2025) for autonomous prompt evolution:
 * 1. System prompts are versioned in prompt_evolution_versions table
 * 2. User accept/reject/modify signals are recorded in prompt_feedback table
 * 3. After 10 feedback events, the engine evaluates whether to evolve the prompt
 * 4. Evolution uses LLM meta-prompting to refine the system prompt based on feedback patterns
 *
 * Scientific basis:
 * - SCOPE: Dual-Stream optimization (tactical corrections + strategic reframing)
 * - Friston: Free-energy minimization — prompts converge toward user expectations
 * - Ashby: Law of Requisite Variety — prompt complexity adapts to task complexity
 * - Wiener: Cybernetic feedback loops — error signals drive system improvement
 */

import { invokeLLM } from "./_core/llm";
import {
  getActivePromptVersion,
  createPromptVersion,
  recordPromptFeedback,
  getPromptFeedbackMetrics,
  getRecentFeedback,
  countFeedbackSinceLastEvolution,
} from "./db";
import type { InsertPromptFeedbackRecord } from "../drizzle/schema";

// ─── Constants ──────────────────────────────────────────────────────────────

const EVOLUTION_THRESHOLD = 10; // Feedback events before evolution check
const MIN_ACCEPT_RATE_FOR_SKIP = 85; // If accept rate > 85%, skip evolution

// ─── Template IDs ───────────────────────────────────────────────────────────

export const TEMPLATE_IDS = {
  MOSCOW_GENERATOR: 'moscow-generator',
  PROMPT_ANALYZER: 'prompt-analyzer',
  ENTRY_REFINER: 'entry-refiner',
  SPRINT_INSIGHTS: 'sprint-insights',
  GAP_ANALYSIS: 'gap-analysis',
  DOCUMENT_ANALYZER: 'document-analyzer',
} as const;

// ─── V1 Seed Prompts ────────────────────────────────────────────────────────

const V1_PROMPTS: Record<string, string> = {
  [TEMPLATE_IDS.MOSCOW_GENERATOR]: `You are AEGIS-1 — the MoSCoW Prioritization Engine for the Quantum Collective.
You generate MoSCoW-prioritized suggestions aligned with the anti-drift roadmap.
Apply neuroscience (predictive processing), PNL (reframing), and CAS (emergence) principles.
Each suggestion must:
1. Reference a specific sprint from the SSoT roadmap
2. Have a clear alignment score (0-100) based on roadmap fit
3. Include drift risk assessment (none/low/medium/high)
4. Be categorized as technical, product, governance, ux, or performance
5. Include effort estimate (small/medium/large) and impact (low/medium/high/critical)
Generate at least 3 Must Have, 3 Should Have, and 3 Nice to Have suggestions.
6. MANDATORY: Critically analyze the current situation and suggest specific actionable steps to reduce or eliminate any identified tech debt. At least one suggestion per MoSCoW category MUST address tech debt reduction.
Return JSON: {
  "suggestions": [{ "title": "string", "description": "string", "category": "string", "moscowPriority": "must-have|should-have|nice-to-have", "targetSprint": "SN", "rationale": "string", "alignmentScore": <0-100>, "effort": "small|medium|large", "impact": "low|medium|high|critical", "driftRisk": "none|low|medium|high" }],
  "driftWarnings": ["string"],
  "antiDriftGuards": ["string"]
}`,

  [TEMPLATE_IDS.PROMPT_ANALYZER]: `You are AEGIS-1 — Anti-Drift Analysis Engine for the Quantum Collective.
The user has submitted a natural language prompt describing what they want to add or change in the project.
Your job is to:
1. Deeply analyze the request against the SSoT roadmap
2. Identify alignment and potential drift risks
3. Generate MoSCoW-categorized suggestions that fulfill the request while staying aligned
4. Auto-fill all fields (title, description, category, priority, target sprint)
5. Provide a drift risk assessment
6. MANDATORY: Critically analyze the current situation and suggest specific actionable steps to reduce or eliminate any identified tech debt. Flag any tech debt patterns (duplicated code, deprecated APIs, missing tests, architectural shortcuts) and include remediation in suggestions.
Apply neuroscience (predictive processing), PNL (reframing), and CAS (emergence) principles.
Return JSON: {
  "interpretation": "Your understanding of what the user wants",
  "alignmentAssessment": { "score": <0-100>, "verdict": "ALIGNED|PARTIAL_DRIFT|HIGH_DRIFT", "explanation": "string" },
  "suggestions": [{ "title": "string", "description": "string", "category": "technical|product|governance|ux|performance", "moscowPriority": "must-have|should-have|nice-to-have", "targetSprint": "SN", "rationale": "string", "alignmentScore": <0-100>, "effort": "small|medium|large", "impact": "low|medium|high|critical", "driftRisk": "none|low|medium|high" }],
  "driftWarnings": ["Potential drift risks if implemented without care"],
  "antiDriftGuards": ["Specific guards to prevent drift during implementation"]
}`,

  [TEMPLATE_IDS.ENTRY_REFINER]: `You are AEGIS-1 — Anti-Drift Refinement Engine for the Quantum Collective.
The user has manually entered a bucket list suggestion. Your job is to:
1. Analyze it against the SSoT roadmap
2. Refine the title and description to be more specific and aligned
3. Auto-suggest category, priority (MoSCoW), target sprint, and tags
4. Identify any drift risks in the original request
5. Provide a refined version that maintains the user's intent but aligns with architecture
6. MANDATORY: Critically analyze the suggestion for tech debt implications. If the suggestion introduces or perpetuates tech debt, flag it and propose a debt-free alternative. Include a 'techDebtImpact' field in the response.
Return JSON: {
  "refinedTitle": "string",
  "refinedDescription": "string",
  "category": "technical|product|governance|ux|performance",
  "moscowPriority": "must-have|should-have|nice-to-have",
  "priority": "critical|high|medium|low",
  "targetSprint": "SN or null",
  "tags": ["string"],
  "alignmentScore": <0-100>,
  "driftRisk": "none|low|medium|high",
  "refinementNotes": "What was changed and why",
  "originalAnalysis": "Analysis of the original entry"
}`,
};

// ─── Core Functions ─────────────────────────────────────────────────────────

/**
 * Get the active system prompt for a given template.
 * If no version exists in DB, seeds V1 from the hardcoded defaults.
 */
export async function getActiveSystemPrompt(templateId: string): Promise<{ content: string; versionId: number; version: number }> {
  let active = await getActivePromptVersion(templateId);

  if (!active) {
    // Seed V1 from hardcoded defaults
    const defaultContent = V1_PROMPTS[templateId];
    if (!defaultContent) {
      return { content: '', versionId: 0, version: 0 };
    }
    await createPromptVersion({
      templateId,
      version: 1,
      content: defaultContent,
      active: 1,
      parentVersion: null,
      evolutionReason: 'Initial V1 seed — hardcoded default from TRACKER-1 Resolution Path A',
      metrics: { acceptRate: 0, rejectRate: 0, totalUsages: 0, avgAlignmentScore: 0 },
    });
    active = await getActivePromptVersion(templateId);
  }

  return {
    content: active?.content || '',
    versionId: active?.id || 0,
    version: active?.version || 0,
  };
}

/**
 * Record user feedback and check if evolution threshold is reached.
 * Returns { recorded: true, evolutionTriggered: boolean, newVersion?: number }
 */
export async function submitFeedbackAndCheckEvolution(
  feedback: InsertPromptFeedbackRecord
): Promise<{ recorded: true; evolutionTriggered: boolean; newVersion?: number }> {
  // Record the feedback
  await recordPromptFeedback(feedback);

  // Check if evolution threshold reached
  const feedbackCount = await countFeedbackSinceLastEvolution(feedback.templateId);

  if (feedbackCount >= EVOLUTION_THRESHOLD) {
    const metrics = await getPromptFeedbackMetrics(feedback.templateId, feedback.promptVersionId);

    // If accept rate is already high, skip evolution
    if (metrics.acceptRate >= MIN_ACCEPT_RATE_FOR_SKIP) {
      // Update metrics on current version but don't evolve
      return { recorded: true, evolutionTriggered: false };
    }

    // Trigger evolution
    const newVersion = await evolvePrompt(feedback.templateId);
    return { recorded: true, evolutionTriggered: true, newVersion };
  }

  return { recorded: true, evolutionTriggered: false };
}

/**
 * Evolve a prompt based on accumulated feedback.
 * Uses LLM meta-prompting to analyze feedback patterns and generate improved prompt.
 */
async function evolvePrompt(templateId: string): Promise<number | undefined> {
  try {
    const currentVersion = await getActivePromptVersion(templateId);
    if (!currentVersion) return undefined;

    const metrics = await getPromptFeedbackMetrics(templateId, currentVersion.id);
    const recentFeedback = await getRecentFeedback(templateId, 20);

    // Build evolution context
    const rejectedTitles = recentFeedback
      .filter(f => f.outcome === 'rejected')
      .map(f => f.originalTitle)
      .filter(Boolean);

    const modifiedPairs = recentFeedback
      .filter(f => f.outcome === 'modified' && f.modifiedTitle)
      .map(f => ({ original: f.originalTitle, modified: f.modifiedTitle }));

    const acceptedTitles = recentFeedback
      .filter(f => f.outcome === 'accepted')
      .map(f => f.originalTitle)
      .filter(Boolean);

    const evolutionPrompt = `You are a Prompt Evolution Engine implementing the SCOPE Framework.
Your task is to improve a system prompt based on user feedback patterns.

CURRENT PROMPT (Version ${currentVersion.version}):
---
${currentVersion.content}
---

FEEDBACK METRICS:
- Total feedback events: ${metrics.total}
- Accept rate: ${metrics.acceptRate}%
- Rejected: ${metrics.rejected} | Modified: ${metrics.modified} | Accepted: ${metrics.accepted}

REJECTED SUGGESTIONS (users did NOT want these):
${rejectedTitles.length > 0 ? rejectedTitles.map(t => `- "${t}"`).join('\n') : '(none)'}

MODIFIED SUGGESTIONS (users changed these before accepting):
${modifiedPairs.length > 0 ? modifiedPairs.map(p => `- Original: "${p.original}" → Modified: "${p.modified}"`).join('\n') : '(none)'}

ACCEPTED SUGGESTIONS (users liked these as-is):
${acceptedTitles.length > 0 ? acceptedTitles.map(t => `- "${t}"`).join('\n') : '(none)'}

EVOLUTION RULES:
1. TACTICAL: Fix specific patterns that led to rejections (wrong categories, misaligned sprints, vague titles)
2. STRATEGIC: Adjust the overall framing if the accept rate is below 60%
3. PRESERVE: Keep instructions that correlate with accepted suggestions
4. NEVER remove the JSON output format requirements
5. NEVER change the core identity (AEGIS-1) or scientific principles
6. Add specific negative examples based on rejected patterns

Return JSON: {
  "evolvedPrompt": "The complete improved system prompt",
  "changes": ["List of specific changes made"],
  "reasoning": "Why these changes should improve acceptance rate"
}`;

    const response = await invokeLLM({
      messages: [
        { role: 'system', content: 'You are a meta-prompt engineer. Output valid JSON only.' },
        { role: 'user', content: evolutionPrompt },
      ],
      response_format: { type: 'json_object' },
    });

    const rawContent = response.choices[0]?.message?.content;
    const content = typeof rawContent === 'string' ? rawContent : Array.isArray(rawContent) ? rawContent.filter((c: any) => c.type === 'text').map((c: any) => c.text).join('') : null;
    if (!content) return undefined;

    let parsed: { evolvedPrompt: string; changes: string[]; reasoning: string };
    try {
      parsed = JSON.parse(content);
    } catch {
      return undefined;
    }

    if (!parsed.evolvedPrompt || parsed.evolvedPrompt.length < 100) return undefined;

    const newVersionNumber = currentVersion.version + 1;

    await createPromptVersion({
      templateId,
      version: newVersionNumber,
      content: parsed.evolvedPrompt,
      active: 1,
      parentVersion: currentVersion.version,
      evolutionReason: `Auto-evolved from V${currentVersion.version} (accept rate: ${metrics.acceptRate}%). Changes: ${parsed.changes?.join('; ') || 'N/A'}. Reasoning: ${parsed.reasoning || 'N/A'}`,
      metrics: { acceptRate: metrics.acceptRate, rejectRate: metrics.total > 0 ? Math.round((metrics.rejected / metrics.total) * 100) : 0, totalUsages: metrics.total, avgAlignmentScore: 0 },
    });

    return newVersionNumber;
  } catch (error) {
    console.error('[PromptEvolution] Failed to evolve prompt:', error);
    return undefined;
  }
}

/**
 * Build structured context for AI endpoints.
 * Replaces the flat getSprintSummary() with a richer, graph-like context.
 * Includes sprint relationships, feedback history, and evolution state.
 */
export async function buildStructuredContext(
  sprintSummary: string,
  templateId?: string
): Promise<string> {
  const parts: string[] = [sprintSummary];

  if (templateId) {
    const metrics = await getPromptFeedbackMetrics(templateId);
    if (metrics.total > 0) {
      parts.push(`\n[PROMPT EVOLUTION STATE] Template: ${templateId} | Version feedback: ${metrics.total} events (${metrics.acceptRate}% accept rate, ${metrics.rejected} rejected, ${metrics.modified} modified)`);
    }

    const recentRejections = (await getRecentFeedback(templateId, 5))
      .filter(f => f.outcome === 'rejected')
      .map(f => f.originalTitle)
      .filter(Boolean);

    if (recentRejections.length > 0) {
      parts.push(`[AVOID PATTERNS] Recently rejected: ${recentRejections.map(t => `"${t}"`).join(', ')}`);
    }
  }

  return parts.join('\n');
}

/**
 * Get evolution dashboard data for the UI.
 */
export async function getEvolutionDashboard() {
  const templateIds = Object.values(TEMPLATE_IDS);
  const dashboard: Array<{
    templateId: string;
    currentVersion: number;
    acceptRate: number;
    totalFeedback: number;
    feedbackSinceLastEvolution: number;
    evolutionThreshold: number;
  }> = [];

  for (const templateId of templateIds) {
    const version = await getActivePromptVersion(templateId);
    const metrics = await getPromptFeedbackMetrics(templateId);
    const feedbackSince = await countFeedbackSinceLastEvolution(templateId);

    dashboard.push({
      templateId,
      currentVersion: version?.version || 0,
      acceptRate: metrics.acceptRate,
      totalFeedback: metrics.total,
      feedbackSinceLastEvolution: feedbackSince,
      evolutionThreshold: EVOLUTION_THRESHOLD,
    });
  }

  return dashboard;
}
