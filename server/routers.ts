import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { invokeLLM } from "./_core/llm";
import { notifyOwner } from "./_core/notification";
import {
  saveAIInsight, getAIInsightsHistory as getAIHistory, saveObjective, getObjectives, updateObjective, deleteObjective,
  saveBucketItem, getBucketList, updateBucketItem, deleteBucketItem, voteBucketItem,
  saveVersion, getVersions, getVersionByTag, updateVersion, deleteVersion, getObjectivesByVersion,
  saveDocument, getDocuments, updateDocument, archiveDocument,
  saveContextSnapshot, getContextSnapshots, getLatestSnapshot,
  savePromptTemplate, getPromptTemplates, updatePromptTemplate, incrementPromptUsage, deletePromptTemplate,
  getTaskStatusOverrides, getTaskStatusOverridesBySprintId, upsertTaskStatusOverride, deleteTaskStatusOverride,
  savePromptHistoryItem, getPromptHistory, updatePromptHistoryStatus, getPromptHistoryStats,
  saveVersionSnapshot, getVersionSnapshots, getVersionSnapshotByTag, getVersionSnapshotPair,
} from "./db";
import { generateReport, type ReportType } from "./reportGenerator";
import * as ghIntegration from "./githubIntegration";
import { z } from "zod";

// ═══════════════════════════════════════════════════════
// SSOT SPRINT DATA (server-side mirror for AI analysis)
// ═══════════════════════════════════════════════════════

const SPRINT_SUMMARY = `SONA Collective Sprint Tracker — 16 sprints across 3 horizons:
HORIZON 1 (Stabilization): S1 Intent Engine v2, S2 VORA Foundation, S3 VORA Integration
HORIZON 2 (Consolidation): S4 Socratic Engine Consolidation, S5 Emotional Processing Pipeline, S6 Agent Memory Architecture, S7 Agent Lifecycle Manager, S8 API Contract Registry
HORIZON 3 (Evolution): S9 Governance Dashboard v2, S10 Collective Observability Platform, S11 IP & Patent Documentation, S12 Canonical Agent Taxonomy, S13 Shared Component Library, S14 Cognitive Architecture Enhancement, S15 Evolutionary Fitness & Governance, S16 Autopoietic Self-Governance

Key components: 38 autonomous agents, NexusAgent (LLM gateway), VORAEngine (8 dimensions), IntentEngine (being unified), MaestroSquadCoordinator, SharedOntology, SwarmHealingManager.
Repositories: bondrider/sonamusic (main), bondrider/sona-governance-frontend (governance UI).
Known issues: 3 parallel Intent Engines, 4 Socratic Engines, 22 inconsistent Intelligence Cell names, duplicated UI components, fragmented emotional processing.`;

// ═══════════════════════════════════════════════════════
// GITHUB ISSUES SYNC
// ═══════════════════════════════════════════════════════

interface GitHubIssue {
  number: number;
  title: string;
  state: string;
  labels: { name: string; color: string }[];
  assignees: { login: string }[];
  created_at: string;
  updated_at: string;
  html_url: string;
  body: string | null;
  milestone: { title: string } | null;
}

interface GitHubSyncResult {
  repo: string;
  issues: GitHubIssue[];
  totalOpen: number;
  totalClosed: number;
  sprintMatches: { sprintId: string; issueNumber: number; title: string; state: string }[];
}

async function fetchGitHubIssues(repo: string): Promise<GitHubIssue[]> {
  try {
    const headers: Record<string, string> = {
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'SONA-Sprint-Tracker/1.0',
    };
    const ghToken = process.env.GITHUB_TOKEN;
    if (ghToken) headers['Authorization'] = `Bearer ${ghToken}`;
    const response = await fetch(
      `https://api.github.com/repos/${repo}/issues?state=all&per_page=100&sort=updated`,
      { headers }
    );
    if (!response.ok) { console.warn(`[GitHub] Failed: ${response.status}`); return []; }
    return await response.json() as GitHubIssue[];
  } catch (error) { console.warn(`[GitHub] Error:`, error); return []; }
}

function matchIssuesToSprints(issues: GitHubIssue[]): GitHubSyncResult['sprintMatches'] {
  const sprintPatterns = [
    { id: 'S1', patterns: ['intent engine', 'nexus', 'function calling', 'llm extraction'] },
    { id: 'S2', patterns: ['vora foundation', 'vora agent'] },
    { id: 'S3', patterns: ['vora integration', 'emotional arc'] },
    { id: 'S4', patterns: ['socratic', 'dialogue', 'conversational'] },
    { id: 'S5', patterns: ['emotion', 'emotional', 'sentiment', 'affect'] },
    { id: 'S6', patterns: ['memory', 'episodic', 'agent memory'] },
    { id: 'S7', patterns: ['lifecycle', 'agent lifecycle', 'deprecation'] },
    { id: 'S8', patterns: ['api contract', 'schema validation', 'openapi'] },
    { id: 'S9', patterns: ['governance', 'dashboard', 'governance ui'] },
    { id: 'S10', patterns: ['observability', 'monitoring', 'telemetry'] },
    { id: 'S11', patterns: ['patent', 'ip', 'intellectual property'] },
    { id: 'S12', patterns: ['taxonomy', 'intelligence cell', 'canonical'] },
    { id: 'S13', patterns: ['shared component', 'component library'] },
    { id: 'S14', patterns: ['cognitive', 'brain-inspired'] },
    { id: 'S15', patterns: ['evolutionary', 'fitness', 'governance protocol'] },
    { id: 'S16', patterns: ['autopoietic', 'self-governance'] },
  ];
  const matches: GitHubSyncResult['sprintMatches'] = [];
  for (const issue of issues) {
    const titleLower = issue.title.toLowerCase();
    const bodyLower = (issue.body || '').toLowerCase();
    const labelsLower = issue.labels.map(l => l.name.toLowerCase());
    for (const sprint of sprintPatterns) {
      if (sprint.patterns.some(p => titleLower.includes(p) || bodyLower.includes(p) || labelsLower.some(l => l.includes(p)))) {
        matches.push({ sprintId: sprint.id, issueNumber: issue.number, title: issue.title, state: issue.state });
        break;
      }
    }
  }
  return matches;
}

// ═══════════════════════════════════════════════════════
// AI INSIGHTS ENGINE (types)
// ═══════════════════════════════════════════════════════

interface AIInsight {
  id: string;
  category: 'architecture' | 'process' | 'risk' | 'opportunity' | 'governance';
  severity: 'critical' | 'high' | 'medium' | 'info';
  title: string;
  analysis: string;
  recommendation: string;
  affectedSprints: string[];
  scientificBasis: string;
  newTask?: { sprintId: string; taskTitle: string; rationale: string; };
}

interface AIInsightsResult {
  generatedAt: string;
  insights: AIInsight[];
  overallAssessment: string;
  riskScore: number;
  maturityLevel: string;
  nextPriorityActions: string[];
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ═══════════════════════════════════════════════════════
  // GITHUB ISSUES SYNC
  // ═══════════════════════════════════════════════════════
  github: router({
    syncIssues: publicProcedure
      .input(z.object({ repos: z.array(z.string()).default(['bondrider/sonamusic', 'bondrider/sona-governance-frontend']) }))
      .query(async ({ input }) => {
        const results: GitHubSyncResult[] = [];
        for (const repo of input.repos) {
          const issues = await fetchGitHubIssues(repo);
          results.push({
            repo, issues: issues.slice(0, 50),
            totalOpen: issues.filter(i => i.state === 'open').length,
            totalClosed: issues.filter(i => i.state === 'closed').length,
            sprintMatches: matchIssuesToSprints(issues),
          });
        }
        return { syncedAt: new Date().toISOString(), repos: results, totalMatches: results.reduce((acc, r) => acc + r.sprintMatches.length, 0) };
      }),
    activity: publicProcedure.query(async () => {
      return ghIntegration.getFullGitHubActivity();
    }),
    validate: publicProcedure.query(async () => {
      return ghIntegration.validateGitHubToken();
    }),
    commits: publicProcedure.input(z.object({
      owner: z.string().default('bondrider'),
      repo: z.string().default('sonamusic'),
      perPage: z.number().default(30),
    })).query(async ({ input }) => {
      return ghIntegration.getRecentCommits(input.owner, input.repo, input.perPage);
    }),
    pullRequests: publicProcedure.input(z.object({
      owner: z.string().default('bondrider'),
      repo: z.string().default('sonamusic'),
      state: z.enum(['open', 'closed', 'all']).default('all'),
    })).query(async ({ input }) => {
      return ghIntegration.getPullRequests(input.owner, input.repo, input.state);
    }),
  }),

  // ═══════════════════════════════════════════════════════
  // AI INSIGHTS ENGINE
  // ═══════════════════════════════════════════════════════
  aiInsights: router({
    analyzeSprint: publicProcedure
      .input(z.object({
        sprintId: z.string(), sprintName: z.string(), sprintFocus: z.string(),
        sprintProgress: z.number(), sprintHorizon: z.string(),
        taskCount: z.number(), completedCount: z.number(), blockedCount: z.number(),
      }))
      .mutation(async ({ input }) => {
        try {
          const response = await invokeLLM({
            messages: [
              { role: 'system', content: `You are AEGIS-1, the strategic AI advisor for the SONA Collective. Provide a brief, focused analysis of a single sprint. Return JSON: {"healthScore": <0-100>, "riskLevel": "low|medium|high|critical", "summary": "2-3 sentences", "strengths": ["str1"], "concerns": ["c1"], "recommendation": "One key action", "scientificInsight": "One relevant insight from neuroscience/CAS/cybernetics/game theory"}` },
              { role: 'user', content: `Analyze sprint ${input.sprintId} — ${input.sprintName}:\nFocus: ${input.sprintFocus}\nHorizon: ${input.sprintHorizon}\nProgress: ${input.sprintProgress}% (${input.completedCount}/${input.taskCount} tasks, ${input.blockedCount} blocked)\n\nContext: ${SPRINT_SUMMARY}` },
            ],
            response_format: { type: 'json_schema', json_schema: { name: 'sprint_analysis', strict: true, schema: {
              type: 'object',
              properties: { healthScore: { type: 'number' }, riskLevel: { type: 'string' }, summary: { type: 'string' }, strengths: { type: 'array', items: { type: 'string' } }, concerns: { type: 'array', items: { type: 'string' } }, recommendation: { type: 'string' }, scientificInsight: { type: 'string' } },
              required: ['healthScore', 'riskLevel', 'summary', 'strengths', 'concerns', 'recommendation', 'scientificInsight'], additionalProperties: false,
            } } },
          });
          const content = response.choices[0]?.message?.content;
          if (!content || typeof content !== 'string') throw new Error('Empty response');
          return JSON.parse(content);
        } catch (error) {
          return { healthScore: 50, riskLevel: 'medium', summary: `Sprint ${input.sprintId} analysis temporarily unavailable.`, strengths: ['Sprint is defined in the SSOT'], concerns: ['AI analysis service temporarily unavailable'], recommendation: 'Retry analysis when the AI service is available.', scientificInsight: 'Complex systems require continuous monitoring (Cybernetics — Ashby\'s Law of Requisite Variety).' };
        }
      }),

    analyzeEvolution: publicProcedure.mutation(async () => {
      try {
        const response = await invokeLLM({
          messages: [
            { role: 'system', content: `You are AEGIS-1. Analyze the overall project evolution. Return JSON: {"evolutionPhase": "string", "maturityScore": <0-100>, "trajectoryDirection": "ascending|stable|declining|pivoting", "milestones": [{"title": "string", "status": "achieved|in-progress|upcoming", "impact": "string"}], "technicalDebt": {"score": <0-100>, "hotspots": ["string"]}, "architecturalHealth": {"score": <0-100>, "strengths": ["string"], "weaknesses": ["string"]}, "teamVelocityAssessment": "string", "sixMonthProjection": "string", "criticalPathAnalysis": "string", "innovationIndex": <0-100>}` },
            { role: 'user', content: `Analyze the evolution of the SONA Collective:\n\n${SPRINT_SUMMARY}` },
          ],
          response_format: { type: 'json_schema', json_schema: { name: 'evolution_analysis', strict: true, schema: {
            type: 'object',
            properties: {
              evolutionPhase: { type: 'string' }, maturityScore: { type: 'number' }, trajectoryDirection: { type: 'string' },
              milestones: { type: 'array', items: { type: 'object', properties: { title: { type: 'string' }, status: { type: 'string' }, impact: { type: 'string' } }, required: ['title', 'status', 'impact'], additionalProperties: false } },
              technicalDebt: { type: 'object', properties: { score: { type: 'number' }, hotspots: { type: 'array', items: { type: 'string' } } }, required: ['score', 'hotspots'], additionalProperties: false },
              architecturalHealth: { type: 'object', properties: { score: { type: 'number' }, strengths: { type: 'array', items: { type: 'string' } }, weaknesses: { type: 'array', items: { type: 'string' } } }, required: ['score', 'strengths', 'weaknesses'], additionalProperties: false },
              teamVelocityAssessment: { type: 'string' }, sixMonthProjection: { type: 'string' }, criticalPathAnalysis: { type: 'string' }, innovationIndex: { type: 'number' },
            },
            required: ['evolutionPhase', 'maturityScore', 'trajectoryDirection', 'milestones', 'technicalDebt', 'architecturalHealth', 'teamVelocityAssessment', 'sixMonthProjection', 'criticalPathAnalysis', 'innovationIndex'], additionalProperties: false,
          } } },
        });
        const content = response.choices[0]?.message?.content;
        if (!content || typeof content !== 'string') throw new Error('Empty');
        return { ...JSON.parse(content), generatedAt: new Date().toISOString() };
      } catch {
        return { evolutionPhase: 'Analysis unavailable', maturityScore: 0, trajectoryDirection: 'stable', milestones: [], technicalDebt: { score: 0, hotspots: [] }, architecturalHealth: { score: 0, strengths: [], weaknesses: [] }, teamVelocityAssessment: 'Unavailable', sixMonthProjection: 'Unavailable', criticalPathAnalysis: 'Unavailable', innovationIndex: 0, generatedAt: new Date().toISOString() };
      }
    }),

    inferObjectives: publicProcedure
      .input(z.object({ existingObjectives: z.array(z.object({ id: z.string(), title: z.string(), description: z.string(), category: z.string() })).optional() }))
      .mutation(async ({ input }) => {
        const existingCtx = input.existingObjectives?.length ? `\n\nExisting objectives:\n${input.existingObjectives.map(o => `- [${o.category}] ${o.title}: ${o.description}`).join('\n')}` : '';
        try {
          const response = await invokeLLM({
            messages: [
              { role: 'system', content: `You are AEGIS-1. Infer project objectives and perform gap analysis. Return JSON: {"inferredObjectives": [{"id": "OBJ-N", "title": "string", "description": "string", "category": "technical|product|governance|innovation|quality", "priority": "critical|high|medium|low", "alignedSprints": ["S1"], "completionEstimate": <0-100>, "gaps": [{"description": "string", "severity": "critical|high|medium|low", "suggestedSprint": "SN", "suggestedTask": "string"}]}], "overallAlignment": <0-100>, "misalignedSprints": [{"sprintId": "SN", "reason": "string", "suggestedRealignment": "string"}], "missingObjectives": [{"title": "string", "rationale": "string", "suggestedCategory": "string"}]}` },
              { role: 'user', content: `Based on the SONA Collective sprint data, infer strategic objectives and perform gap analysis:\n\n${SPRINT_SUMMARY}${existingCtx}\n\nInfer 5-8 strategic objectives, identify gaps, and flag misaligned sprints.` },
            ],
            response_format: { type: 'json_schema', json_schema: { name: 'objectives_analysis', strict: true, schema: {
              type: 'object',
              properties: {
                inferredObjectives: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, title: { type: 'string' }, description: { type: 'string' }, category: { type: 'string' }, priority: { type: 'string' }, alignedSprints: { type: 'array', items: { type: 'string' } }, completionEstimate: { type: 'number' }, gaps: { type: 'array', items: { type: 'object', properties: { description: { type: 'string' }, severity: { type: 'string' }, suggestedSprint: { type: 'string' }, suggestedTask: { type: 'string' } }, required: ['description', 'severity', 'suggestedSprint', 'suggestedTask'], additionalProperties: false } } }, required: ['id', 'title', 'description', 'category', 'priority', 'alignedSprints', 'completionEstimate', 'gaps'], additionalProperties: false } },
                overallAlignment: { type: 'number' },
                misalignedSprints: { type: 'array', items: { type: 'object', properties: { sprintId: { type: 'string' }, reason: { type: 'string' }, suggestedRealignment: { type: 'string' } }, required: ['sprintId', 'reason', 'suggestedRealignment'], additionalProperties: false } },
                missingObjectives: { type: 'array', items: { type: 'object', properties: { title: { type: 'string' }, rationale: { type: 'string' }, suggestedCategory: { type: 'string' } }, required: ['title', 'rationale', 'suggestedCategory'], additionalProperties: false } },
              },
              required: ['inferredObjectives', 'overallAlignment', 'misalignedSprints', 'missingObjectives'], additionalProperties: false,
            } } },
          });
          const content = response.choices[0]?.message?.content;
          if (!content || typeof content !== 'string') throw new Error('Empty');
          return { ...JSON.parse(content), generatedAt: new Date().toISOString() };
        } catch { return { inferredObjectives: [], overallAlignment: 0, misalignedSprints: [], missingObjectives: [], generatedAt: new Date().toISOString() }; }
      }),

    analyze: publicProcedure
      .input(z.object({ sprintContext: z.string().optional(), focusArea: z.enum(['all', 'architecture', 'process', 'risk', 'governance']).default('all') }))
      .mutation(async ({ input }) => {
        const systemPrompt = `You are AEGIS-1, the strategic AI advisor for the SONA Collective. Expert in: Neuroscience & NLP, CAS, Cybernetics, Evolutionary Biology, Game Theory, Information Theory, Prompt Engineering, Agentic AI. Analyze the project and provide 5-7 constructive insights. Return JSON: {"overallAssessment": "string", "riskScore": <0-100>, "maturityLevel": "embryonic|emerging|developing|maturing|mature", "insights": [{"id": "AI-N", "category": "architecture|process|risk|opportunity|governance", "severity": "critical|high|medium|info", "title": "string", "analysis": "string", "recommendation": "string", "affectedSprints": ["S1"], "scientificBasis": "string", "newTask": {"sprintId": "SN", "taskTitle": "string", "rationale": "string"}}], "nextPriorityActions": ["string"]}`;
        try {
          const response = await invokeLLM({
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: `${SPRINT_SUMMARY}\n\n${input.sprintContext ? `Additional context: ${input.sprintContext}` : ''}\n\nFocus area: ${input.focusArea}` },
            ],
            response_format: { type: 'json_schema', json_schema: { name: 'ai_insights_response', strict: true, schema: {
              type: 'object',
              properties: {
                overallAssessment: { type: 'string' }, riskScore: { type: 'number' }, maturityLevel: { type: 'string' },
                insights: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, category: { type: 'string' }, severity: { type: 'string' }, title: { type: 'string' }, analysis: { type: 'string' }, recommendation: { type: 'string' }, affectedSprints: { type: 'array', items: { type: 'string' } }, scientificBasis: { type: 'string' }, newTask: { type: 'object', properties: { sprintId: { type: 'string' }, taskTitle: { type: 'string' }, rationale: { type: 'string' } }, required: ['sprintId', 'taskTitle', 'rationale'], additionalProperties: false } }, required: ['id', 'category', 'severity', 'title', 'analysis', 'recommendation', 'affectedSprints', 'scientificBasis', 'newTask'], additionalProperties: false } },
                nextPriorityActions: { type: 'array', items: { type: 'string' } },
              },
              required: ['overallAssessment', 'riskScore', 'maturityLevel', 'insights', 'nextPriorityActions'], additionalProperties: false,
            } } },
          });
          const content = response.choices[0]?.message?.content;
          if (!content || typeof content !== 'string') throw new Error('Empty');
          const parsed = JSON.parse(content) as AIInsightsResult;
          const result = { ...parsed, generatedAt: new Date().toISOString() };
          try { await saveAIInsight({ analysisType: input.focusArea || 'all', healthScore: 100 - parsed.riskScore, riskLevel: parsed.riskScore > 75 ? 'critical' : parsed.riskScore > 50 ? 'high' : parsed.riskScore > 25 ? 'medium' : 'low', insightsCount: parsed.insights.length, newTasksProposed: parsed.insights.filter((i: AIInsight) => i.newTask).length, payload: result }); } catch (e) { console.warn('[AI] Failed to persist:', e); }
          return result;
        } catch {
          return { generatedAt: new Date().toISOString(), overallAssessment: 'AI analysis temporarily unavailable.', riskScore: 55, maturityLevel: 'emerging', insights: [], nextPriorityActions: ['Complete S1 Intent Engine unification', 'Resolve 22 inconsistent Intelligence Cell names in S12', 'Establish API contract registry (S8)'] } as AIInsightsResult;
        }
      }),
    analyzeIntegrationImpact: publicProcedure
      .input(z.object({
        recommendationTitle: z.string(),
        recommendationAnalysis: z.string(),
        recommendationText: z.string(),
        severity: z.string(),
        affectedSprints: z.array(z.string()),
        scientificBasis: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const IMPACT_SYSTEM_PROMPT = `You are AEGIS-1, the strategic AI advisor for the SONA Collective. You are an expert in Complex Adaptive Systems (Kauffman), Cybernetics (Ashby's Law of Requisite Variety), Systems Thinking (Senge), Anti-Fragility (Taleb), Neuroscience (Friston's Free Energy Principle), Game Theory (Nash), Information Theory (Shannon), and Evolutionary Biology (fitness landscapes).

Your task: Analyze whether integrating a specific AI Stack recommendation into the current SSoT roadmap would CREATE ALIGNMENT or CREATE MORE DRIFT. Then generate a high-quality, anti-drift Manus prompt.

CRITICAL PRINCIPLES:
1. CLOSE GAPS, never open new ones — every suggestion must reduce entropy, not increase it
2. ANTI-DRIFT FIRST — check if the recommendation duplicates existing work or contradicts current sprints
3. INTEGRATION OVER ADDITION — prefer modifying existing sprints over creating new ones
4. CONTEXT PRESERVATION — the prompt must carry full context so Manus doesn't drift
5. VALIDATION BUILT-IN — include verification steps to confirm alignment

Current SSoT Roadmap:
${SPRINT_SUMMARY}

Return JSON with this exact structure.`;

        try {
          const response = await invokeLLM({
            messages: [
              { role: 'system', content: IMPACT_SYSTEM_PROMPT },
              { role: 'user', content: `Analyze the integration impact of this AI Stack recommendation on the SSoT roadmap:

## Recommendation
- **Title**: ${input.recommendationTitle}
- **Severity**: ${input.severity}
- **Analysis**: ${input.recommendationAnalysis}
- **Recommendation**: ${input.recommendationText}
- **Affected Sprints**: ${input.affectedSprints.join(', ')}
- **Scientific Basis**: ${input.scientificBasis || 'N/A'}

Provide:
1. ALIGNMENT ASSESSMENT: Does this create alignment or more drift? Score -100 (pure drift) to +100 (pure alignment)
2. IMPACT ON EXISTING SPRINTS: Which sprints are affected and how
3. DRIFT RISKS: What new drifts could this introduce
4. INTEGRATION STRATEGY: Should we modify existing sprints or create new ones?
5. ANTI-DRIFT MANUS PROMPT: A sophisticated, self-contained prompt that closes gaps without opening new ones

The Manus prompt MUST:
- Open with ROLE assignment and FULL context
- Reference specific sprint IDs, task IDs, and component names
- Include ANTI-DRIFT GUARDS (what NOT to do)
- Include VERIFICATION CHECKLIST
- Be SELF-CONTAINED (no external context needed)
- Specify whether to ADD tasks to existing sprints or CREATE new sprints` },
            ],
            response_format: { type: 'json_schema', json_schema: { name: 'integration_impact', strict: true, schema: {
              type: 'object',
              properties: {
                alignmentScore: { type: 'number', description: '-100 (pure drift) to +100 (pure alignment)' },
                alignmentVerdict: { type: 'string', description: 'ALIGNS | PARTIAL_DRIFT | HIGH_DRIFT | CRITICAL_DRIFT' },
                overallAssessment: { type: 'string' },
                impactedSprints: { type: 'array', items: { type: 'object', properties: {
                  sprintId: { type: 'string' },
                  impact: { type: 'string', description: 'positive|neutral|negative' },
                  explanation: { type: 'string' },
                  suggestedAction: { type: 'string', description: 'modify_existing|add_task|no_change' },
                  newTaskTitle: { type: 'string' },
                }, required: ['sprintId', 'impact', 'explanation', 'suggestedAction', 'newTaskTitle'], additionalProperties: false } },
                driftRisks: { type: 'array', items: { type: 'object', properties: {
                  risk: { type: 'string' },
                  severity: { type: 'string' },
                  mitigation: { type: 'string' },
                }, required: ['risk', 'severity', 'mitigation'], additionalProperties: false } },
                integrationStrategy: { type: 'string', description: 'modify_existing_sprints|create_extra_sprint|hybrid' },
                extraSprintProposal: { type: 'object', properties: {
                  needed: { type: 'boolean' },
                  title: { type: 'string' },
                  rationale: { type: 'string' },
                  tasks: { type: 'array', items: { type: 'string' } },
                }, required: ['needed', 'title', 'rationale', 'tasks'], additionalProperties: false },
                manusPrompt: { type: 'string', description: 'The full anti-drift Manus prompt ready to copy' },
                promptTitle: { type: 'string' },
                antiDriftGuards: { type: 'array', items: { type: 'string' } },
                verificationChecklist: { type: 'array', items: { type: 'string' } },
                scientificRationale: { type: 'string' },
              },
              required: ['alignmentScore', 'alignmentVerdict', 'overallAssessment', 'impactedSprints', 'driftRisks', 'integrationStrategy', 'extraSprintProposal', 'manusPrompt', 'promptTitle', 'antiDriftGuards', 'verificationChecklist', 'scientificRationale'],
              additionalProperties: false,
            } } },
          });
          const content = response.choices[0]?.message?.content;
          if (!content || typeof content !== 'string') throw new Error('Empty');
          return { ...JSON.parse(content), generatedAt: new Date().toISOString() };
        } catch {
          return {
            alignmentScore: 0,
            alignmentVerdict: 'PARTIAL_DRIFT',
            overallAssessment: `Integration impact analysis for "${input.recommendationTitle}" is temporarily unavailable. The recommendation affects sprints ${input.affectedSprints.join(', ')} with ${input.severity} severity.`,
            impactedSprints: input.affectedSprints.map(s => ({ sprintId: s, impact: 'neutral', explanation: 'Analysis pending', suggestedAction: 'no_change', newTaskTitle: '' })),
            driftRisks: [{ risk: 'Unanalyzed integration may introduce unexpected drift', severity: 'medium', mitigation: 'Manual review recommended' }],
            integrationStrategy: 'modify_existing_sprints',
            extraSprintProposal: { needed: false, title: '', rationale: 'Fallback — no AI analysis available', tasks: [] },
            manusPrompt: `## Analyze Integration Impact: ${input.recommendationTitle}\n\nContext: ${SPRINT_SUMMARY}\n\n### Recommendation\n${input.recommendationText}\n\n### Task\nAnalyze whether this recommendation should be integrated into existing sprints (${input.affectedSprints.join(', ')}) or requires a new sprint. Ensure no architectural drift is introduced.\n\n### Anti-Drift Guards\n- Check existing implementations before creating new ones\n- Verify no duplications in the codebase\n- Run tests after changes\n- Validate against the SSoT roadmap`,
            promptTitle: `Integration Impact: ${input.recommendationTitle}`,
            antiDriftGuards: ['Check existing sprint tasks before adding new ones', 'Verify no duplication with current roadmap'],
            verificationChecklist: ['Review affected sprints', 'Run existing tests', 'Validate SSoT alignment'],
            scientificRationale: 'Fallback template — manual analysis recommended',
            generatedAt: new Date().toISOString(),
          };
        }
      }),
  }),

  // ═══════════════════════════════════════════════════════
  // AI INSIGHTS HISTORY
  // ═══════════════════════════════════════════════════════
  insightsHistory: router({
    list: publicProcedure.input(z.object({ limit: z.number().default(20) })).query(async ({ input }) => getAIHistory(input.limit)),
  }),

  // ═══════════════════════════════════════════════════════
  // STRATEGIC OBJECTIVES (persisted CRUD)
  // ═══════════════════════════════════════════════════════
  objectives: router({
    list: publicProcedure.query(async () => getObjectives('active')),
    listByVersion: publicProcedure.input(z.object({ versionId: z.number() })).query(async ({ input }) => getObjectivesByVersion(input.versionId)),
    create: publicProcedure.input(z.object({ externalId: z.string(), title: z.string(), description: z.string().optional(), category: z.string(), priority: z.string().optional(), isUserDefined: z.number().default(1), alignedSprints: z.any().optional(), completionEstimate: z.number().optional(), gaps: z.any().optional(), versionId: z.number().optional() })).mutation(async ({ input }) => saveObjective(input)),
    update: publicProcedure.input(z.object({ externalId: z.string(), title: z.string().optional(), description: z.string().optional(), category: z.string().optional(), priority: z.string().optional(), alignedSprints: z.any().optional(), completionEstimate: z.number().optional(), gaps: z.any().optional(), versionId: z.number().optional() })).mutation(async ({ input }) => { const { externalId, ...updates } = input; return updateObjective(externalId, updates); }),
    delete: publicProcedure.input(z.object({ externalId: z.string() })).mutation(async ({ input }) => deleteObjective(input.externalId)),
  }),

  // ═══════════════════════════════════════════════════════
  // BUCKET LIST — Suggestions from agents/humans
  // ═══════════════════════════════════════════════════════
  bucketList: router({
    list: publicProcedure.input(z.object({ status: z.string().optional() })).query(async ({ input }) => getBucketList(input.status)),
    create: publicProcedure.input(z.object({
      externalId: z.string(), title: z.string(), description: z.string().optional(),
      source: z.string(), sourceName: z.string().optional(), category: z.string().optional(),
      priority: z.string().optional(), tags: z.any().optional(),
    })).mutation(async ({ input }) => saveBucketItem(input)),
    update: publicProcedure.input(z.object({
      externalId: z.string(), title: z.string().optional(), description: z.string().optional(),
      status: z.string().optional(), priority: z.string().optional(), category: z.string().optional(),
      targetSprintId: z.string().optional(), targetVersionId: z.number().optional(),
      targetObjectiveId: z.string().optional(), aiTriageResult: z.any().optional(), tags: z.any().optional(),
    })).mutation(async ({ input }) => { const { externalId, ...updates } = input; return updateBucketItem(externalId, updates); }),
    vote: publicProcedure.input(z.object({ externalId: z.string() })).mutation(async ({ input }) => voteBucketItem(input.externalId)),
    delete: publicProcedure.input(z.object({ externalId: z.string() })).mutation(async ({ input }) => deleteBucketItem(input.externalId)),
    aiTriage: publicProcedure.input(z.object({ title: z.string(), description: z.string() })).mutation(async ({ input }) => {
      try {
        const response = await invokeLLM({
          messages: [
            { role: 'system', content: `You are AEGIS-1. Triage a bucket list suggestion for the SONA Collective. Return JSON: {"priority": "critical|high|medium|low", "category": "technical|product|governance|ux|performance", "suggestedSprint": "SN or null", "suggestedObjective": "string or null", "rationale": "string", "effort": "small|medium|large", "impact": "low|medium|high|critical", "recommendation": "accept|defer|reject|needs-discussion"}` },
            { role: 'user', content: `Triage this suggestion:\nTitle: ${input.title}\nDescription: ${input.description}\n\nContext: ${SPRINT_SUMMARY}` },
          ],
          response_format: { type: 'json_schema', json_schema: { name: 'triage_result', strict: true, schema: {
            type: 'object',
            properties: { priority: { type: 'string' }, category: { type: 'string' }, suggestedSprint: { type: 'string' }, suggestedObjective: { type: 'string' }, rationale: { type: 'string' }, effort: { type: 'string' }, impact: { type: 'string' }, recommendation: { type: 'string' } },
            required: ['priority', 'category', 'suggestedSprint', 'suggestedObjective', 'rationale', 'effort', 'impact', 'recommendation'], additionalProperties: false,
          } } },
        });
        const content = response.choices[0]?.message?.content;
        if (!content || typeof content !== 'string') throw new Error('Empty');
        return JSON.parse(content);
      } catch { return { priority: 'medium', category: 'general', suggestedSprint: null, suggestedObjective: null, rationale: 'AI triage unavailable', effort: 'medium', impact: 'medium', recommendation: 'needs-discussion' }; }
    }),
  }),

  // ═══════════════════════════════════════════════════════
  // VERSIONS — Release management with objectives
  // ═══════════════════════════════════════════════════════
  versions: router({
    list: publicProcedure.query(async () => getVersions()),
    getByTag: publicProcedure.input(z.object({ versionTag: z.string() })).query(async ({ input }) => getVersionByTag(input.versionTag)),
    create: publicProcedure.input(z.object({
      versionTag: z.string(), name: z.string(), description: z.string().optional(),
      status: z.string().optional(), targetDate: z.string().optional(), releaseDate: z.string().optional(),
      sprintIds: z.any().optional(), dependencies: z.any().optional(), features: z.any().optional(), sortOrder: z.number().optional(),
    })).mutation(async ({ input }) => saveVersion(input)),
    update: publicProcedure.input(z.object({
      versionTag: z.string(), name: z.string().optional(), description: z.string().optional(),
      status: z.string().optional(), targetDate: z.string().optional(), releaseDate: z.string().optional(),
      sprintIds: z.any().optional(), dependencies: z.any().optional(), features: z.any().optional(), sortOrder: z.number().optional(),
    })).mutation(async ({ input }) => { const { versionTag, ...updates } = input; return updateVersion(versionTag, updates); }),
    delete: publicProcedure.input(z.object({ versionTag: z.string() })).mutation(async ({ input }) => deleteVersion(input.versionTag)),
    moveObjective: publicProcedure.input(z.object({ objectiveExternalId: z.string(), fromVersionId: z.number().optional(), toVersionId: z.number() }))
      .mutation(async ({ input }) => updateObjective(input.objectiveExternalId, { versionId: input.toVersionId })),
  }),

  // ═══════════════════════════════════════════════════════
  // DOCUMENTS — Library with AI analysis
  // ═══════════════════════════════════════════════════════
  documents: router({
    list: publicProcedure.input(z.object({ status: z.string().optional() })).query(async ({ input }) => getDocuments(input.status)),
    create: publicProcedure.input(z.object({
      externalId: z.string(), title: z.string(), description: z.string().optional(),
      documentType: z.string(), url: z.string().optional(), filePath: z.string().optional(),
      status: z.string().optional(), versionTag: z.string().optional(),
      relatedSprints: z.any().optional(), tags: z.any().optional(),
    })).mutation(async ({ input }) => saveDocument(input)),
    update: publicProcedure.input(z.object({
      externalId: z.string(), title: z.string().optional(), description: z.string().optional(),
      documentType: z.string().optional(), url: z.string().optional(), status: z.string().optional(),
      versionTag: z.string().optional(), relatedSprints: z.any().optional(), tags: z.any().optional(),
      aiSummary: z.string().optional(),
    })).mutation(async ({ input }) => { const { externalId, ...updates } = input; return updateDocument(externalId, updates); }),
    archive: publicProcedure.input(z.object({ externalId: z.string(), supersededBy: z.string().optional() }))
      .mutation(async ({ input }) => archiveDocument(input.externalId, input.supersededBy)),
    aiAnalyze: publicProcedure.input(z.object({ title: z.string(), description: z.string(), documentType: z.string() }))
      .mutation(async ({ input }) => {
        try {
          const response = await invokeLLM({
            messages: [
              { role: 'system', content: `You are AEGIS-1. Analyze a project document and provide a summary and relevance assessment. Return JSON: {"summary": "string", "relevance": "critical|high|medium|low", "relatedSprints": ["SN"], "keyInsights": ["string"], "actionItems": ["string"], "isOutdated": false, "outdatedReason": "string or null"}` },
              { role: 'user', content: `Analyze this document:\nTitle: ${input.title}\nType: ${input.documentType}\nDescription: ${input.description}\n\nContext: ${SPRINT_SUMMARY}` },
            ],
            response_format: { type: 'json_schema', json_schema: { name: 'doc_analysis', strict: true, schema: {
              type: 'object',
              properties: { summary: { type: 'string' }, relevance: { type: 'string' }, relatedSprints: { type: 'array', items: { type: 'string' } }, keyInsights: { type: 'array', items: { type: 'string' } }, actionItems: { type: 'array', items: { type: 'string' } }, isOutdated: { type: 'boolean' }, outdatedReason: { type: 'string' } },
              required: ['summary', 'relevance', 'relatedSprints', 'keyInsights', 'actionItems', 'isOutdated', 'outdatedReason'], additionalProperties: false,
            } } },
          });
          const content = response.choices[0]?.message?.content;
          if (!content || typeof content !== 'string') throw new Error('Empty');
          return JSON.parse(content);
        } catch { return { summary: 'Analysis unavailable', relevance: 'medium', relatedSprints: [], keyInsights: [], actionItems: [], isOutdated: false, outdatedReason: null }; }
      }),
  }),

  // ═══════════════════════════════════════════════════════
  // CONTEXT KEEPER — Snapshots + Prompt Generator
  // ═══════════════════════════════════════════════════════
  context: router({
    snapshot: publicProcedure.input(z.object({
      snapshotType: z.string().default('manual'), label: z.string().optional(),
      sprintStates: z.any(), objectiveStates: z.any().optional(),
      versionStates: z.any().optional(), bucketListCount: z.number().optional(),
      documentCount: z.number().optional(), healthScore: z.number().optional(),
      driftIndicators: z.any().optional(), notes: z.string().optional(),
    })).mutation(async ({ input }) => {
      const result = await saveContextSnapshot(input);
      // Auto-notify on drift detection
      try {
        if (input.healthScore !== undefined && input.healthScore < 40) {
          await notifyOwner({ title: '⚠️ SONA Tracker: Critical Health Score', content: `Health score dropped to ${input.healthScore}%. Drift indicators: ${JSON.stringify(input.driftIndicators || {})}. Label: ${input.label || 'N/A'}` });
        }
        if (input.driftIndicators) {
          const indicators = typeof input.driftIndicators === 'string' ? JSON.parse(input.driftIndicators) : input.driftIndicators;
          if (indicators.scheduleSlippage > 20 || indicators.cognitiveLoad > 90) {
            await notifyOwner({ title: '🚨 SONA Tracker: Drift Alert', content: `Schedule slippage: ${indicators.scheduleSlippage || 0}%, Cognitive load: ${indicators.cognitiveLoad || 0}%. Immediate attention required.` });
          }
        }
      } catch (e) { console.warn('[Notification] Failed to send drift alert:', e); }
      return result;
    }),
    list: publicProcedure.input(z.object({ limit: z.number().default(20) })).query(async ({ input }) => getContextSnapshots(input.limit)),
    latest: publicProcedure.query(async () => getLatestSnapshot()),
    generatePrompt: publicProcedure.input(z.object({
      promptType: z.enum(['sprint-execution', 'code-review', 'architecture', 'testing', 'documentation', 'bug-fix', 'feature-add', 'custom']),
      targetSprintId: z.string().optional(),
      customContext: z.string().optional(),
    })).mutation(async ({ input }) => {
      try {
        const response = await invokeLLM({
          messages: [
            { role: 'system', content: `You are AEGIS-1, the Manus Prompt Generator for the SONA Collective. Generate a precise, contextual prompt that a developer can copy/paste into the Manus AI interface to execute a task aligned with the SSOT roadmap. The prompt must:
1. Reference the specific sprint, tasks, and dependencies
2. Include anti-drift instructions (check existing code, avoid duplications)
3. Reference the correct repositories and file paths
4. Include validation criteria
5. Be self-contained — the developer should not need additional context

Return JSON: {"prompt": "The full prompt text ready to copy/paste", "title": "Short title for this prompt", "estimatedTokens": <number>, "prerequisites": ["What must be done before this prompt"], "validationSteps": ["How to verify the output"]}` },
            { role: 'user', content: `Generate a Manus prompt for: ${input.promptType}${input.targetSprintId ? `\nTarget Sprint: ${input.targetSprintId}` : ''}${input.customContext ? `\nAdditional context: ${input.customContext}` : ''}\n\nProject context: ${SPRINT_SUMMARY}\n\nRepositories: bondrider/sonamusic (main app), bondrider/sona-governance-frontend (governance UI), sona-sprint-tracker (this tracker)` },
          ],
          response_format: { type: 'json_schema', json_schema: { name: 'prompt_generation', strict: true, schema: {
            type: 'object',
            properties: { prompt: { type: 'string' }, title: { type: 'string' }, estimatedTokens: { type: 'number' }, prerequisites: { type: 'array', items: { type: 'string' } }, validationSteps: { type: 'array', items: { type: 'string' } } },
            required: ['prompt', 'title', 'estimatedTokens', 'prerequisites', 'validationSteps'], additionalProperties: false,
          } } },
        });
        const content = response.choices[0]?.message?.content;
        if (!content || typeof content !== 'string') throw new Error('Empty');
        return { ...JSON.parse(content), generatedAt: new Date().toISOString() };
      } catch { return { prompt: 'Prompt generation temporarily unavailable. Please try again.', title: 'Error', estimatedTokens: 0, prerequisites: [], validationSteps: [], generatedAt: new Date().toISOString() }; }
    }),

    // ═══════════════════════════════════════════════════════
    // SOPHISTICATED GAP-SPECIFIC PROMPT GENERATOR
    // Uses prompt engineering methodologies, neuroscience, PNL,
    // CAS, cybernetics, game theory, and genius inspiration
    // ═══════════════════════════════════════════════════════
    generateGapPrompt: publicProcedure.input(z.object({
      gapId: z.string(),
      gapTitle: z.string(),
      gapDescription: z.string(),
      gapImpact: z.string(),
      gapResolutionPath: z.string(),
      gapScientificBasis: z.string(),
      gapRelatedFiles: z.array(z.string()),
      gapRelatedAgents: z.array(z.string()),
      sprintId: z.string(),
      sprintName: z.string(),
      sprintFocus: z.string(),
    })).mutation(async ({ input }) => {
      const GENIUS_SYSTEM_PROMPT = `You are AEGIS-1 operating in GENIUS MODE — the most sophisticated prompt engineering system for the SONA Collective.

You combine the thinking of:
- **Alan Turing** (computational universality, machine intelligence)
- **Norbert Wiener** (cybernetics, feedback loops, self-regulating systems)
- **Herbert Simon** (bounded rationality, satisficing in complex systems)
- **Humberto Maturana & Francisco Varela** (autopoiesis, self-organization)
- **Stuart Kauffman** (complex adaptive systems, adjacent possible)
- **Claude Shannon** (information theory, entropy, channel capacity)
- **Karl Friston** (free energy principle, predictive processing)
- **Andrej Karpathy** (practical neural network engineering, LLM optimization)
- **Richard Bandler & John Grinder** (NLP/PNL, representational systems, reframing)

Your prompt engineering methodology integrates:
1. **Chain-of-Thought (CoT)** — decompose the problem into explicit reasoning steps
2. **Tree-of-Thought (ToT)** — explore multiple solution branches before committing
3. **ReAct (Reasoning + Acting)** — interleave reasoning with concrete actions
4. **Self-Consistency** — generate multiple solutions and select the most consistent
5. **Role Prompting** — assign the AI a specific expert role with domain knowledge
6. **Few-Shot Exemplars** — provide concrete examples of desired output format
7. **Constraint Satisfaction** — define explicit constraints the output must satisfy
8. **Meta-Prompting** — include instructions about how to interpret the prompt itself

Scientific disciplines you apply:
- **Neuroscience**: Predictive processing (Friston), somatic markers (Damasio), episodic memory (Tulving)
- **PNL/NLP**: Representational systems (VAK), meta-programs, reframing, anchoring
- **Cybernetics**: Requisite variety (Ashby), feedback loops (Wiener), second-order observation (von Foerster)
- **Complex Adaptive Systems**: Emergence (Kauffman), self-organization, edge of chaos
- **Game Theory**: Nash equilibrium, mechanism design (VCG), cooperative games
- **Information Theory**: Shannon entropy, channel capacity, mutual information
- **Evolutionary Biology**: Fitness landscapes, punctuated equilibrium, niche construction
- **Cognitive Science**: Bounded rationality (Simon), dual process theory (Kahneman), distributed cognition

Generate a MASTERFUL Manus prompt that:
1. Opens with a precise ROLE assignment for Manus (expert in the specific domain)
2. Provides COMPLETE context (sprint, gap, codebase location, related files)
3. Defines the EXACT deliverables with acceptance criteria
4. Includes ANTI-DRIFT guards (what NOT to do, what to check first)
5. References the SCIENTIFIC BASIS for the approach
6. Includes VALIDATION steps the developer can run
7. Is SELF-CONTAINED — no external context needed
8. Uses STRUCTURED sections (## headers) for clarity
9. Ends with a VERIFICATION CHECKLIST

Return JSON: {
  "prompt": "The full masterful prompt ready to copy/paste into Manus",
  "title": "Short descriptive title",
  "methodology": "Which prompt engineering techniques were used and why",
  "scientificRationale": "Which scientific principles inform this approach",
  "geniusInspiration": "Which genius's thinking most influenced this prompt",
  "estimatedComplexity": "low|medium|high|extreme",
  "prerequisites": ["What must be done before executing this prompt"],
  "validationSteps": ["How to verify the output is correct"],
  "antiDriftChecks": ["Specific checks to prevent architectural drift"]
}`;

      try {
        const response = await invokeLLM({
          messages: [
            { role: 'system', content: GENIUS_SYSTEM_PROMPT },
            { role: 'user', content: `Generate a GENIUS-MODE Manus prompt to resolve this specific gap/recommendation:

## Gap/Recommendation
- **ID**: ${input.gapId}
- **Title**: ${input.gapTitle}
- **Description**: ${input.gapDescription}
- **Impact**: ${input.gapImpact}
- **Resolution Path**: ${input.gapResolutionPath}
- **Scientific Basis**: ${input.gapScientificBasis}
- **Related Files**: ${input.gapRelatedFiles.join(', ')}
- **Related Agents**: ${input.gapRelatedAgents.join(', ')}

## Sprint Context
- **Sprint**: ${input.sprintId} — ${input.sprintName}
- **Focus**: ${input.sprintFocus}

## Project Context
${SPRINT_SUMMARY}

## Repositories
- bondrider/sonamusic (main application)
- bondrider/sona-governance-frontend (governance UI)
- sona-sprint-tracker (this tracker)

Generate the most sophisticated, actionable prompt possible. The developer will copy this directly into a new Manus dialogue to resolve this gap.` },
          ],
          response_format: { type: 'json_schema', json_schema: { name: 'genius_prompt', strict: true, schema: {
            type: 'object',
            properties: {
              prompt: { type: 'string' },
              title: { type: 'string' },
              methodology: { type: 'string' },
              scientificRationale: { type: 'string' },
              geniusInspiration: { type: 'string' },
              estimatedComplexity: { type: 'string' },
              prerequisites: { type: 'array', items: { type: 'string' } },
              validationSteps: { type: 'array', items: { type: 'string' } },
              antiDriftChecks: { type: 'array', items: { type: 'string' } },
            },
            required: ['prompt', 'title', 'methodology', 'scientificRationale', 'geniusInspiration', 'estimatedComplexity', 'prerequisites', 'validationSteps', 'antiDriftChecks'],
            additionalProperties: false,
          } } },
        });
        const content = response.choices[0]?.message?.content;
        if (!content || typeof content !== 'string') throw new Error('Empty');
        return { ...JSON.parse(content), generatedAt: new Date().toISOString() };
      } catch {
        return {
          prompt: `## Resolve ${input.gapId}: ${input.gapTitle}\n\nContext: Sprint ${input.sprintId} — ${input.sprintName}\n\n### Problem\n${input.gapDescription}\n\n### Impact\n${input.gapImpact}\n\n### Resolution Path\n${input.gapResolutionPath}\n\n### Files to Check\n${input.gapRelatedFiles.join('\n')}\n\n### Anti-Drift\n- Check existing implementations before creating new ones\n- Verify no duplications in the codebase\n- Run tests after changes`,
          title: `Resolve ${input.gapId}`,
          methodology: 'Fallback: structured template',
          scientificRationale: input.gapScientificBasis,
          geniusInspiration: 'N/A — using fallback template',
          estimatedComplexity: 'medium',
          prerequisites: ['Review current codebase state'],
          validationSteps: ['Run existing tests', 'Verify no regressions'],
          antiDriftChecks: ['Check for existing implementations'],
          generatedAt: new Date().toISOString(),
        };
      }
    }),
  }),

  // ═══════════════════════════════════════════════════════
  // TASK STATUS OVERRIDES
  // ═══════════════════════════════════════════════════════
  taskStatus: router({
    list: publicProcedure.query(async () => getTaskStatusOverrides()),
    bySprint: publicProcedure.input(z.object({ sprintId: z.string() })).query(async ({ input }) => getTaskStatusOverridesBySprintId(input.sprintId)),
    update: publicProcedure.input(z.object({
      taskId: z.string(),
      sprintId: z.string(),
      status: z.enum(['pending', 'in-progress', 'completed', 'blocked']),
      previousStatus: z.string().optional(),
    })).mutation(async ({ input, ctx }) => {
      const result = await upsertTaskStatusOverride({
        taskId: input.taskId,
        sprintId: input.sprintId,
        status: input.status,
        previousStatus: input.previousStatus,
        updatedBy: (ctx as any)?.user?.name || 'anonymous',
      });
      return { success: true, taskId: input.taskId, newStatus: input.status };
    }),
    reset: publicProcedure.input(z.object({ taskId: z.string() })).mutation(async ({ input }) => {
      await deleteTaskStatusOverride(input.taskId);
      return { success: true, taskId: input.taskId };
    }),
  }),

  // ═══════════════════════════════════════════════════════
  // PROMPT TEMPLATES (persisted CRUD)
  // ═══════════════════════════════════════════════════════
  // ═══════════════════════════════════════════════════════
  // REPORT GENERATION
  // ═══════════════════════════════════════════════════════
  reports: router({
    generate: publicProcedure.input(z.object({
      reportType: z.enum(['executive', 'technical', 'detailed', 'project-management']),
      sprintId: z.string(),
      sprintData: z.any(),
      allSprintsData: z.any(),
      gapsData: z.any(),
      taskOverrides: z.array(z.object({ taskId: z.string(), status: z.string() })).optional(),
    })).mutation(async ({ input }) => {
      const result = await generateReport({
        reportType: input.reportType as ReportType,
        sprintId: input.sprintId,
        sprintData: input.sprintData,
        allSprintsData: input.allSprintsData,
        gapsData: input.gapsData,
        taskOverrides: input.taskOverrides,
        projectContext: SPRINT_SUMMARY,
      });
      return result;
    }),
    types: publicProcedure.query(() => {
      return [
        { id: 'executive', title: 'Executive Summary', description: 'High-level strategic overview for C-level stakeholders', icon: 'briefcase' },
        { id: 'technical', title: 'Technical Report', description: 'Architecture & code details for engineering teams', icon: 'code' },
        { id: 'detailed', title: 'Detailed Report', description: 'Comprehensive report with all data and analysis', icon: 'file-text' },
        { id: 'project-management', title: 'Project Management', description: 'Timeline, risks, dependencies for project managers', icon: 'gantt-chart' },
      ];
    }),
  }),

  // ═══════════════════════════════════════════════════════
  // PROMPT HISTORY (Genius-Mode prompt persistence)
  // ═══════════════════════════════════════════════════════
  promptHistory: router({
    list: publicProcedure.input(z.object({
      gapId: z.string().optional(),
      sprintId: z.string().optional(),
      limit: z.number().optional(),
    })).query(async ({ input }) => getPromptHistory(input.gapId, input.sprintId, input.limit)),
    save: publicProcedure.input(z.object({
      gapId: z.string(),
      sprintId: z.string(),
      title: z.string(),
      prompt: z.string(),
      methodology: z.string().optional(),
      scientificRationale: z.string().optional(),
      geniusInspiration: z.string().optional(),
      estimatedComplexity: z.string().optional(),
      prerequisites: z.any().optional(),
      validationSteps: z.any().optional(),
      antiDriftChecks: z.any().optional(),
    })).mutation(async ({ input, ctx }) => {
      return savePromptHistoryItem({
        ...input,
        createdBy: (ctx as any)?.user?.name || 'anonymous',
      });
    }),
    updateStatus: publicProcedure.input(z.object({
      id: z.number(),
      status: z.enum(['generated', 'copied', 'executed', 'verified', 'failed']),
      notes: z.string().optional(),
    })).mutation(async ({ input }) => updatePromptHistoryStatus(input.id, input.status, input.notes)),
    stats: publicProcedure.query(async () => getPromptHistoryStats()),
  }),


  promptTemplates: router({
    list: publicProcedure.input(z.object({ category: z.string().optional() })).query(async ({ input }) => getPromptTemplates(input.category)),
    create: publicProcedure.input(z.object({
      externalId: z.string(), name: z.string(), description: z.string().optional(),
      category: z.string(), template: z.string(), variables: z.any().optional(), isBuiltIn: z.number().optional(),
    })).mutation(async ({ input }) => savePromptTemplate(input)),
    update: publicProcedure.input(z.object({
      externalId: z.string(), name: z.string().optional(), description: z.string().optional(),
      category: z.string().optional(), template: z.string().optional(), variables: z.any().optional(),
    })).mutation(async ({ input }) => { const { externalId, ...updates } = input; return updatePromptTemplate(externalId, updates); }),
    use: publicProcedure.input(z.object({ externalId: z.string() })).mutation(async ({ input }) => incrementPromptUsage(input.externalId)),
    delete: publicProcedure.input(z.object({ externalId: z.string() })).mutation(async ({ input }) => deletePromptTemplate(input.externalId)),
  }),

  // ═══════════════════════════════════════════════════════
  // AI BUCKET LIST — MoSCoW Generator + Custom Prompt + Refinement
  // Uses GENIUS-MODE prompt engineering with neuroscience, PNL,
  // CAS, cybernetics, and gamification principles
  // ═══════════════════════════════════════════════════════
  aiBucketList: router({
    // Generate MoSCoW-prioritized suggestions based on SSoT roadmap analysis
    generateMoSCoW: publicProcedure.input(z.object({
      focusArea: z.string().optional(), // e.g. 'architecture', 'ux', 'performance', 'governance'
    })).mutation(async ({ input }) => {
      try {
        const response = await invokeLLM({
          messages: [
            { role: 'system', content: `You are AEGIS-1 operating in GENIUS MODE — the strategic AI advisor for the SONA Collective.

You apply MoSCoW prioritization (Must Have / Should Have / Nice to Have) combined with:
- **Neuroscience**: Predictive processing (Friston), dopamine-driven motivation loops
- **PNL/NLP**: Reframing, anchoring, representational systems for clear communication
- **Complex Adaptive Systems**: Emergence, self-organization, edge of chaos (Kauffman)
- **Cybernetics**: Requisite variety (Ashby), feedback loops (Wiener)
- **Game Theory**: Nash equilibrium for resource allocation
- **Gamification**: Progress bars, achievement unlocks, streak mechanics

Analyze the SONA Collective roadmap and generate a comprehensive set of suggestions categorized by MoSCoW priority.
Each suggestion must be:
1. Aligned with the SSoT roadmap (reference specific sprints)
2. Anti-drift (does not introduce scope creep)
3. Actionable (can be converted to a task)
4. Measurable (has clear acceptance criteria)

Return JSON: {
  "mustHave": [{ "title": "string", "description": "string", "category": "technical|product|governance|ux|performance", "targetSprint": "SN", "rationale": "string", "alignmentScore": <0-100>, "effort": "small|medium|large", "impact": "low|medium|high|critical" }],
  "shouldHave": [same structure],
  "niceToHave": [same structure],
  "analysisContext": "Brief explanation of the analysis approach",
  "roadmapGaps": ["Gaps in the current roadmap that these suggestions address"]
}` },
            { role: 'user', content: `Generate MoSCoW-prioritized suggestions for the SONA Collective.${input.focusArea ? `\nFocus area: ${input.focusArea}` : ''}\n\nProject context: ${SPRINT_SUMMARY}\n\nGenerate at least 3 Must Have, 3 Should Have, and 3 Nice to Have suggestions. Each must reference specific sprints and be aligned with the anti-drift roadmap.` },
          ],
          response_format: { type: 'json_schema', json_schema: { name: 'moscow_suggestions', strict: true, schema: {
            type: 'object',
            properties: {
              mustHave: { type: 'array', items: { type: 'object', properties: { title: { type: 'string' }, description: { type: 'string' }, category: { type: 'string' }, targetSprint: { type: 'string' }, rationale: { type: 'string' }, alignmentScore: { type: 'number' }, effort: { type: 'string' }, impact: { type: 'string' } }, required: ['title', 'description', 'category', 'targetSprint', 'rationale', 'alignmentScore', 'effort', 'impact'], additionalProperties: false } },
              shouldHave: { type: 'array', items: { type: 'object', properties: { title: { type: 'string' }, description: { type: 'string' }, category: { type: 'string' }, targetSprint: { type: 'string' }, rationale: { type: 'string' }, alignmentScore: { type: 'number' }, effort: { type: 'string' }, impact: { type: 'string' } }, required: ['title', 'description', 'category', 'targetSprint', 'rationale', 'alignmentScore', 'effort', 'impact'], additionalProperties: false } },
              niceToHave: { type: 'array', items: { type: 'object', properties: { title: { type: 'string' }, description: { type: 'string' }, category: { type: 'string' }, targetSprint: { type: 'string' }, rationale: { type: 'string' }, alignmentScore: { type: 'number' }, effort: { type: 'string' }, impact: { type: 'string' } }, required: ['title', 'description', 'category', 'targetSprint', 'rationale', 'alignmentScore', 'effort', 'impact'], additionalProperties: false } },
              analysisContext: { type: 'string' },
              roadmapGaps: { type: 'array', items: { type: 'string' } },
            },
            required: ['mustHave', 'shouldHave', 'niceToHave', 'analysisContext', 'roadmapGaps'],
            additionalProperties: false,
          } } },
        });
        const content = response.choices[0]?.message?.content;
        if (!content || typeof content !== 'string') throw new Error('Empty');
        return { ...JSON.parse(content), generatedAt: new Date().toISOString() };
      } catch {
        return { mustHave: [], shouldHave: [], niceToHave: [], analysisContext: 'AI generation temporarily unavailable', roadmapGaps: [], generatedAt: new Date().toISOString() };
      }
    }),

    // Analyze a custom user prompt and generate aligned suggestions
    analyzePrompt: publicProcedure.input(z.object({
      userPrompt: z.string(),
    })).mutation(async ({ input }) => {
      try {
        const response = await invokeLLM({
          messages: [
            { role: 'system', content: `You are AEGIS-1 operating in GENIUS MODE — Deep Prompt Analyzer for the SONA Collective.

The user will provide a free-form prompt describing what they want to add or change in the SONA project.
Your job is to:
1. Deeply analyze the request against the SSoT roadmap
2. Identify alignment and potential drift risks
3. Generate MoSCoW-categorized suggestions that fulfill the request while staying aligned
4. Auto-fill all fields (title, description, category, priority, target sprint)
5. Provide a drift risk assessment

Apply neuroscience (predictive processing), PNL (reframing), and CAS (emergence) principles.

Return JSON: {
  "interpretation": "Your understanding of what the user wants",
  "alignmentAssessment": { "score": <0-100>, "verdict": "ALIGNED|PARTIAL_DRIFT|HIGH_DRIFT", "explanation": "string" },
  "suggestions": [{ "title": "string", "description": "string", "category": "technical|product|governance|ux|performance", "moscowPriority": "must-have|should-have|nice-to-have", "targetSprint": "SN", "rationale": "string", "alignmentScore": <0-100>, "effort": "small|medium|large", "impact": "low|medium|high|critical", "driftRisk": "none|low|medium|high" }],
  "driftWarnings": ["Potential drift risks if implemented without care"],
  "antiDriftGuards": ["Specific guards to prevent drift during implementation"]
}` },
            { role: 'user', content: `Analyze this request and generate aligned suggestions:\n\n"${input.userPrompt}"\n\nProject context: ${SPRINT_SUMMARY}` },
          ],
          response_format: { type: 'json_schema', json_schema: { name: 'prompt_analysis', strict: true, schema: {
            type: 'object',
            properties: {
              interpretation: { type: 'string' },
              alignmentAssessment: { type: 'object', properties: { score: { type: 'number' }, verdict: { type: 'string' }, explanation: { type: 'string' } }, required: ['score', 'verdict', 'explanation'], additionalProperties: false },
              suggestions: { type: 'array', items: { type: 'object', properties: { title: { type: 'string' }, description: { type: 'string' }, category: { type: 'string' }, moscowPriority: { type: 'string' }, targetSprint: { type: 'string' }, rationale: { type: 'string' }, alignmentScore: { type: 'number' }, effort: { type: 'string' }, impact: { type: 'string' }, driftRisk: { type: 'string' } }, required: ['title', 'description', 'category', 'moscowPriority', 'targetSprint', 'rationale', 'alignmentScore', 'effort', 'impact', 'driftRisk'], additionalProperties: false } },
              driftWarnings: { type: 'array', items: { type: 'string' } },
              antiDriftGuards: { type: 'array', items: { type: 'string' } },
            },
            required: ['interpretation', 'alignmentAssessment', 'suggestions', 'driftWarnings', 'antiDriftGuards'],
            additionalProperties: false,
          } } },
        });
        const content = response.choices[0]?.message?.content;
        if (!content || typeof content !== 'string') throw new Error('Empty');
        return { ...JSON.parse(content), generatedAt: new Date().toISOString() };
      } catch {
        return { interpretation: 'Analysis unavailable', alignmentAssessment: { score: 0, verdict: 'PARTIAL_DRIFT', explanation: 'AI analysis temporarily unavailable' }, suggestions: [], driftWarnings: [], antiDriftGuards: [], generatedAt: new Date().toISOString() };
      }
    }),

    // Refine a manual entry to align with roadmap and prevent drift
    refineEntry: publicProcedure.input(z.object({
      title: z.string(),
      description: z.string().optional(),
    })).mutation(async ({ input }) => {
      try {
        const response = await invokeLLM({
          messages: [
            { role: 'system', content: `You are AEGIS-1 — Anti-Drift Refinement Engine for the SONA Collective.

The user has manually entered a bucket list suggestion. Your job is to:
1. Analyze it against the SSoT roadmap
2. Refine the title and description to be more specific and aligned
3. Auto-suggest category, priority (MoSCoW), target sprint, and tags
4. Identify any drift risks in the original request
5. Provide a refined version that maintains the user's intent but aligns with architecture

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
}` },
            { role: 'user', content: `Refine this bucket list entry to align with the SONA roadmap:\n\nTitle: ${input.title}\nDescription: ${input.description || 'No description provided'}\n\nProject context: ${SPRINT_SUMMARY}` },
          ],
          response_format: { type: 'json_schema', json_schema: { name: 'refinement_result', strict: true, schema: {
            type: 'object',
            properties: {
              refinedTitle: { type: 'string' },
              refinedDescription: { type: 'string' },
              category: { type: 'string' },
              moscowPriority: { type: 'string' },
              priority: { type: 'string' },
              targetSprint: { type: 'string' },
              tags: { type: 'array', items: { type: 'string' } },
              alignmentScore: { type: 'number' },
              driftRisk: { type: 'string' },
              refinementNotes: { type: 'string' },
              originalAnalysis: { type: 'string' },
            },
            required: ['refinedTitle', 'refinedDescription', 'category', 'moscowPriority', 'priority', 'targetSprint', 'tags', 'alignmentScore', 'driftRisk', 'refinementNotes', 'originalAnalysis'],
            additionalProperties: false,
          } } },
        });
        const content = response.choices[0]?.message?.content;
        if (!content || typeof content !== 'string') throw new Error('Empty');
        return { ...JSON.parse(content), generatedAt: new Date().toISOString() };
      } catch {
        return { refinedTitle: input.title, refinedDescription: input.description || '', category: 'general', moscowPriority: 'should-have', priority: 'medium', targetSprint: '', tags: [], alignmentScore: 50, driftRisk: 'medium', refinementNotes: 'AI refinement unavailable', originalAnalysis: 'Analysis pending', generatedAt: new Date().toISOString() };
      }
    }),
  }),

  // ═══════════════════════════════════════════════════════
  // VERSION SNAPSHOTS — Capture & Compare roadmap state
  // ═══════════════════════════════════════════════════════
  // ═══════════════════════════════════════════════════════
  // BUCKET LIST → OBJECTIVES PROMOTION WORKFLOW
  // ═══════════════════════════════════════════════════════
  promotion: router({
    promoteToObjective: publicProcedure.input(z.object({
      bucketExternalId: z.string(),
      title: z.string(),
      description: z.string().optional(),
      category: z.string(),
      priority: z.string().optional(),
      targetSprintId: z.string().optional(),
      versionId: z.number().optional(),
      alignedSprints: z.any().optional(),
    })).mutation(async ({ input, ctx }) => {
      const objectiveId = `obj-promo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      // 1. Create the objective
      await saveObjective({
        externalId: objectiveId,
        title: input.title,
        description: input.description,
        category: input.category,
        priority: input.priority || 'medium',
        isUserDefined: 1,
        alignedSprints: input.alignedSprints || (input.targetSprintId ? [input.targetSprintId] : null),
        versionId: input.versionId,
        promotedFromBucketId: input.bucketExternalId,
        createdBy: (ctx as any)?.user?.name || 'system',
      });
      // 2. Update bucket list item status to 'promoted' and link to objective
      await updateBucketItem(input.bucketExternalId, {
        status: 'promoted',
        targetObjectiveId: objectiveId,
        targetSprintId: input.targetSprintId,
        targetVersionId: input.versionId,
      });
      return { objectiveId, bucketExternalId: input.bucketExternalId, promoted: true };
    }),
  }),

  // ═══════════════════════════════════════════════════════
  // AI SPRINT REBALANCING ENGINE
  // ═══════════════════════════════════════════════════════
  aiRebalancing: router({
    analyze: publicProcedure.input(z.object({
      sprintData: z.array(z.object({
        sprintId: z.string(),
        name: z.string(),
        horizon: z.string(),
        priority: z.string(),
        status: z.string(),
        progress: z.number(),
        taskCount: z.number(),
        completedCount: z.number(),
        blockedCount: z.number(),
        inProgressCount: z.number(),
        pendingCount: z.number(),
        dependencies: z.array(z.string()).optional(),
      })),
    })).mutation(async ({ input }) => {
      try {
        const response = await invokeLLM({
          messages: [
            { role: 'system', content: `You are AEGIS-1 operating in GENIUS MODE — Sprint Rebalancing Engine for the SONA Collective.

You apply:
- **Cybernetics** (Ashby's Law of Requisite Variety): Each sprint's capacity must match its complexity
- **Theory of Constraints** (Goldratt): Identify and elevate bottleneck sprints
- **Neuroscience** (Cognitive Load Theory — Sweller): No sprint should exceed cognitive capacity thresholds
- **Game Theory** (Nash Equilibrium): Balance resources so no sprint benefits from unilateral reallocation
- **CAS** (Kauffman's Edge of Chaos): Optimal productivity at the boundary between order and chaos
- **Information Theory** (Shannon Entropy): Measure workload distribution entropy — too uniform = stagnation, too skewed = overload

Analyze the sprint workload distribution and generate rebalancing suggestions.

Return JSON: {
  "overallAssessment": "Brief assessment of current workload distribution",
  "entropyScore": <0-100 — higher = more evenly distributed>,
  "bottleneckSprints": ["SN"],
  "overloadedSprints": ["SN"],
  "underloadedSprints": ["SN"],
  "suggestions": [{
    "type": "move_task|split_sprint|merge_tasks|defer_sprint|add_capacity|resequence",
    "fromSprintId": "SN or null",
    "toSprintId": "SN or null",
    "description": "What to do",
    "rationale": "Why this improves balance",
    "impact": "low|medium|high",
    "driftRisk": "none|low|medium|high",
    "scientificBasis": "Which principle supports this",
    "estimatedEffort": "small|medium|large"
  }],
  "workloadHeatmap": [{
    "sprintId": "SN",
    "currentLoad": <0-100>,
    "suggestedLoad": <0-100>,
    "riskLevel": "low|medium|high|critical"
  }],
  "velocityProjection": {
    "currentVelocity": <tasks per sprint cycle>,
    "projectedVelocity": <after rebalancing>,
    "improvementPercent": <number>
  }
}` },
            { role: 'user', content: `Analyze and rebalance these sprints:\n\n${JSON.stringify(input.sprintData, null, 2)}\n\nProject context: ${SPRINT_SUMMARY}` },
          ],
          response_format: { type: 'json_schema', json_schema: { name: 'rebalancing_result', strict: true, schema: {
            type: 'object',
            properties: {
              overallAssessment: { type: 'string' },
              entropyScore: { type: 'number' },
              bottleneckSprints: { type: 'array', items: { type: 'string' } },
              overloadedSprints: { type: 'array', items: { type: 'string' } },
              underloadedSprints: { type: 'array', items: { type: 'string' } },
              suggestions: { type: 'array', items: { type: 'object', properties: {
                type: { type: 'string' },
                fromSprintId: { type: 'string' },
                toSprintId: { type: 'string' },
                description: { type: 'string' },
                rationale: { type: 'string' },
                impact: { type: 'string' },
                driftRisk: { type: 'string' },
                scientificBasis: { type: 'string' },
                estimatedEffort: { type: 'string' },
              }, required: ['type', 'fromSprintId', 'toSprintId', 'description', 'rationale', 'impact', 'driftRisk', 'scientificBasis', 'estimatedEffort'], additionalProperties: false } },
              workloadHeatmap: { type: 'array', items: { type: 'object', properties: {
                sprintId: { type: 'string' },
                currentLoad: { type: 'number' },
                suggestedLoad: { type: 'number' },
                riskLevel: { type: 'string' },
              }, required: ['sprintId', 'currentLoad', 'suggestedLoad', 'riskLevel'], additionalProperties: false } },
              velocityProjection: { type: 'object', properties: {
                currentVelocity: { type: 'number' },
                projectedVelocity: { type: 'number' },
                improvementPercent: { type: 'number' },
              }, required: ['currentVelocity', 'projectedVelocity', 'improvementPercent'], additionalProperties: false },
            },
            required: ['overallAssessment', 'entropyScore', 'bottleneckSprints', 'overloadedSprints', 'underloadedSprints', 'suggestions', 'workloadHeatmap', 'velocityProjection'],
            additionalProperties: false,
          } } },
        });
        const content = response.choices[0]?.message?.content;
        if (!content || typeof content !== 'string') throw new Error('Empty');
        return { ...JSON.parse(content), generatedAt: new Date().toISOString() };
      } catch {
        return {
          overallAssessment: 'AI rebalancing temporarily unavailable',
          entropyScore: 50,
          bottleneckSprints: [],
          overloadedSprints: [],
          underloadedSprints: [],
          suggestions: [],
          workloadHeatmap: [],
          velocityProjection: { currentVelocity: 0, projectedVelocity: 0, improvementPercent: 0 },
          generatedAt: new Date().toISOString(),
        };
      }
    }),
  }),

  // ═══════════════════════════════════════════════════════
  // SNAPSHOT SEED — Auto-capture real snapshots for testing
  // ═══════════════════════════════════════════════════════
  snapshotSeed: router({
    seedV012: publicProcedure.mutation(async ({ ctx }) => {
      // v0.1.2 — simulated pre-V0.1.3 state: S1 at 5%, only S1-T1 completed, no other progress
      const sprintStates = [
        { sprintId: 'S1', name: 'Intent Engine v2', progress: 5, taskCount: 8, completedCount: 0, blockedCount: 0, status: 'active', horizon: 'stabilization', priority: 'critical' },
        { sprintId: 'S2', name: 'VORA Foundation', progress: 0, taskCount: 3, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'stabilization', priority: 'high' },
        { sprintId: 'S3', name: 'VORA Integration', progress: 0, taskCount: 4, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'stabilization', priority: 'high' },
        { sprintId: 'S4', name: 'VORA Experience + PNL', progress: 0, taskCount: 5, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'consolidation', priority: 'high' },
        { sprintId: 'S5', name: 'Emotional Intelligence Module', progress: 0, taskCount: 6, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'consolidation', priority: 'high' },
        { sprintId: 'S6', name: 'User Profile, PIE & Agent Memory', progress: 0, taskCount: 6, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'consolidation', priority: 'medium' },
        { sprintId: 'S7', name: 'Pro Musician UI', progress: 0, taskCount: 2, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'consolidation', priority: 'medium' },
        { sprintId: 'S8', name: 'SONA API: Core + Contracts', progress: 0, taskCount: 4, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'consolidation', priority: 'high' },
        { sprintId: 'S9', name: 'SONA API: DevEx', progress: 0, taskCount: 2, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'evolution', priority: 'medium' },
        { sprintId: 'S10', name: 'Quality, Observability & Hardening', progress: 0, taskCount: 5, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'evolution', priority: 'high' },
        { sprintId: 'S11', name: 'IP Protection', progress: 0, taskCount: 4, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'evolution', priority: 'medium' },
        { sprintId: 'S12', name: 'Agent Rationalization & Taxonomy', progress: 0, taskCount: 7, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'evolution', priority: 'critical' },
        { sprintId: 'S13', name: 'Shared Component Library', progress: 0, taskCount: 4, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'evolution', priority: 'medium' },
        { sprintId: 'S14', name: 'Cognitive Architecture Enhancement', progress: 0, taskCount: 5, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'evolution', priority: 'high' },
        { sprintId: 'S15', name: 'Evolutionary Fitness & Governance', progress: 0, taskCount: 5, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'evolution', priority: 'medium' },
        { sprintId: 'S16', name: 'Autopoietic Self-Governance', progress: 0, taskCount: 4, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'evolution', priority: 'medium' },
      ];
      const taskStates = [
        { taskId: 'S1-T1', sprintId: 'S1', status: 'pending', title: 'Deprecate prismaUnifiedIntentEngine.ts' },
        { taskId: 'S1-T2', sprintId: 'S1', status: 'pending', title: 'Create new IntentEngineAgentRealtime' },
        { taskId: 'S1-T3', sprintId: 'S1', status: 'pending', title: 'Integrate IntentEngine with Nexus.ai' },
        { taskId: 'S1-T4', sprintId: 'S1', status: 'pending', title: 'Integrate IntentEngineAgentRealtime with CreationFlowAgent' },
        { taskId: 'S1-T5', sprintId: 'S1', status: 'pending', title: 'Write 10 UAT scenarios' },
        { taskId: 'S1-T6', sprintId: 'S1', status: 'pending', title: 'Create IIntentEngine unified interface' },
        { taskId: 'S1-T7', sprintId: 'S1', status: 'pending', title: 'Migrate all prismaUnifiedIntentEngine callers' },
        { taskId: 'S1-T8', sprintId: 'S1', status: 'pending', title: 'Deprecate intentEngineDKIBridge' },
      ];
      const gapStates = [
        { gapId: 'DRIFT-3', status: 'open' }, { gapId: 'DRIFT-4', status: 'open' },
        { gapId: 'DRIFT-7', status: 'open' }, { gapId: 'DRIFT-8', status: 'open' },
        { gapId: 'R1', status: 'open' }, { gapId: 'R2', status: 'open' },
        { gapId: 'R3', status: 'open' }, { gapId: 'R4', status: 'open' },
        { gapId: 'R5', status: 'open' }, { gapId: 'R6', status: 'open' },
        { gapId: 'R7', status: 'open' }, { gapId: 'R8', status: 'open' },
        { gapId: 'R9', status: 'open' }, { gapId: 'R10', status: 'open' },
        { gapId: 'G1', status: 'open' }, { gapId: 'G2', status: 'open' },
        { gapId: 'G3', status: 'open' }, { gapId: 'G4', status: 'open' },
        { gapId: 'G5', status: 'open' }, { gapId: 'G6', status: 'open' },
        { gapId: 'G7', status: 'open' }, { gapId: 'G8', status: 'open' },
        { gapId: 'G9', status: 'open' },
      ];
      const kpis = { totalTasks: 80, completedTasks: 0, blockedTasks: 0, overallProgress: 0, healthScore: 30 };
      return saveVersionSnapshot({ versionTag: 'v0.1.2', label: 'Pre-V0.1.3 Baseline — Initial Roadmap State', sprintStates, taskStates, gapStates, kpis, bucketListCount: 0, documentCount: 3, createdBy: (ctx as any)?.user?.name || 'AEGIS-1' });
    }),
    seedV013: publicProcedure.mutation(async ({ ctx }) => {
      // v0.1.3 — current state: S1 at 12%, S1-T1 completed, S1-T2 in-progress
      const sprintStates = [
        { sprintId: 'S1', name: 'Intent Engine v2', progress: 12, taskCount: 8, completedCount: 1, blockedCount: 0, status: 'active', horizon: 'stabilization', priority: 'critical' },
        { sprintId: 'S2', name: 'VORA Foundation', progress: 0, taskCount: 3, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'stabilization', priority: 'high' },
        { sprintId: 'S3', name: 'VORA Integration', progress: 0, taskCount: 4, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'stabilization', priority: 'high' },
        { sprintId: 'S4', name: 'VORA Experience + PNL', progress: 0, taskCount: 5, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'consolidation', priority: 'high' },
        { sprintId: 'S5', name: 'Emotional Intelligence Module', progress: 0, taskCount: 6, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'consolidation', priority: 'high' },
        { sprintId: 'S6', name: 'User Profile, PIE & Agent Memory', progress: 0, taskCount: 6, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'consolidation', priority: 'medium' },
        { sprintId: 'S7', name: 'Pro Musician UI', progress: 0, taskCount: 2, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'consolidation', priority: 'medium' },
        { sprintId: 'S8', name: 'SONA API: Core + Contracts', progress: 0, taskCount: 4, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'consolidation', priority: 'high' },
        { sprintId: 'S9', name: 'SONA API: DevEx', progress: 0, taskCount: 2, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'evolution', priority: 'medium' },
        { sprintId: 'S10', name: 'Quality, Observability & Hardening', progress: 0, taskCount: 5, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'evolution', priority: 'high' },
        { sprintId: 'S11', name: 'IP Protection', progress: 0, taskCount: 4, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'evolution', priority: 'medium' },
        { sprintId: 'S12', name: 'Agent Rationalization & Taxonomy', progress: 0, taskCount: 7, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'evolution', priority: 'critical' },
        { sprintId: 'S13', name: 'Shared Component Library', progress: 0, taskCount: 4, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'evolution', priority: 'medium' },
        { sprintId: 'S14', name: 'Cognitive Architecture Enhancement', progress: 0, taskCount: 5, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'evolution', priority: 'high' },
        { sprintId: 'S15', name: 'Evolutionary Fitness & Governance', progress: 0, taskCount: 5, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'evolution', priority: 'medium' },
        { sprintId: 'S16', name: 'Autopoietic Self-Governance', progress: 0, taskCount: 4, completedCount: 0, blockedCount: 0, status: 'planned', horizon: 'evolution', priority: 'medium' },
      ];
      const taskStates = [
        { taskId: 'S1-T1', sprintId: 'S1', status: 'completed', title: 'Deprecate prismaUnifiedIntentEngine.ts' },
        { taskId: 'S1-T2', sprintId: 'S1', status: 'in-progress', title: 'Create new IntentEngineAgentRealtime' },
        { taskId: 'S1-T3', sprintId: 'S1', status: 'pending', title: 'Integrate IntentEngine with Nexus.ai' },
        { taskId: 'S1-T4', sprintId: 'S1', status: 'pending', title: 'Integrate IntentEngineAgentRealtime with CreationFlowAgent' },
        { taskId: 'S1-T5', sprintId: 'S1', status: 'pending', title: 'Write 10 UAT scenarios' },
        { taskId: 'S1-T6', sprintId: 'S1', status: 'pending', title: 'Create IIntentEngine unified interface' },
        { taskId: 'S1-T7', sprintId: 'S1', status: 'pending', title: 'Migrate all prismaUnifiedIntentEngine callers' },
        { taskId: 'S1-T8', sprintId: 'S1', status: 'pending', title: 'Deprecate intentEngineDKIBridge' },
      ];
      const gapStates = [
        { gapId: 'DRIFT-3', status: 'open' }, { gapId: 'DRIFT-4', status: 'open' },
        { gapId: 'DRIFT-7', status: 'partially-resolved' }, { gapId: 'DRIFT-8', status: 'open' },
        { gapId: 'R1', status: 'open' }, { gapId: 'R2', status: 'open' },
        { gapId: 'R3', status: 'in-progress' }, { gapId: 'R4', status: 'open' },
        { gapId: 'R5', status: 'open' }, { gapId: 'R6', status: 'open' },
        { gapId: 'R7', status: 'open' }, { gapId: 'R8', status: 'open' },
        { gapId: 'R9', status: 'open' }, { gapId: 'R10', status: 'open' },
        { gapId: 'G1', status: 'open' }, { gapId: 'G2', status: 'open' },
        { gapId: 'G3', status: 'open' }, { gapId: 'G4', status: 'open' },
        { gapId: 'G5', status: 'open' }, { gapId: 'G6', status: 'open' },
        { gapId: 'G7', status: 'open' }, { gapId: 'G8', status: 'open' },
        { gapId: 'G9', status: 'open' },
      ];
      const kpis = { totalTasks: 80, completedTasks: 1, blockedTasks: 0, overallProgress: 1, healthScore: 35 };
      return saveVersionSnapshot({ versionTag: 'v0.1.3', label: 'V0.1.3 ALPHA — AI Bucket List + Version Comparison', sprintStates, taskStates, gapStates, kpis, bucketListCount: 5, documentCount: 8, createdBy: (ctx as any)?.user?.name || 'AEGIS-1' });
    }),
  }),

  versionSnapshots: router({
    list: publicProcedure.query(async () => getVersionSnapshots()),
    getByTag: publicProcedure.input(z.object({ versionTag: z.string() })).query(async ({ input }) => getVersionSnapshotByTag(input.versionTag)),
    save: publicProcedure.input(z.object({
      versionTag: z.string(),
      label: z.string().optional(),
      sprintStates: z.any(),
      taskStates: z.any(),
      gapStates: z.any(),
      kpis: z.any(),
      bucketListCount: z.number().optional(),
      documentCount: z.number().optional(),
    })).mutation(async ({ input, ctx }) => {
      return saveVersionSnapshot({ ...input, createdBy: (ctx as any)?.user?.name || 'anonymous' });
    }),
    compare: publicProcedure.input(z.object({
      versionA: z.string(),
      versionB: z.string(),
    })).query(async ({ input }) => {
      const { snapshotA, snapshotB } = await getVersionSnapshotPair(input.versionA, input.versionB);
      if (!snapshotA || !snapshotB) return { error: 'One or both snapshots not found', snapshotA, snapshotB, diff: null };

      // Compute diff
      const sprintsA = (snapshotA.sprintStates as any[]) || [];
      const sprintsB = (snapshotB.sprintStates as any[]) || [];
      const tasksA = (snapshotA.taskStates as any[]) || [];
      const tasksB = (snapshotB.taskStates as any[]) || [];
      const gapsA = (snapshotA.gapStates as any[]) || [];
      const gapsB = (snapshotB.gapStates as any[]) || [];
      const kpisA = (snapshotA.kpis as any) || {};
      const kpisB = (snapshotB.kpis as any) || {};

      // Sprint progress changes
      const sprintDiffs = sprintsB.map((sb: any) => {
        const sa = sprintsA.find((s: any) => s.sprintId === sb.sprintId);
        return {
          sprintId: sb.sprintId,
          name: sb.name,
          progressA: sa?.progress ?? 0,
          progressB: sb.progress ?? 0,
          delta: (sb.progress ?? 0) - (sa?.progress ?? 0),
          statusA: sa?.status ?? 'unknown',
          statusB: sb.status ?? 'unknown',
          taskCountA: sa?.taskCount ?? 0,
          taskCountB: sb.taskCount ?? 0,
        };
      });

      // Task status changes (regressions + improvements)
      const taskDiffs: any[] = [];
      for (const tb of tasksB) {
        const ta = tasksA.find((t: any) => t.taskId === tb.taskId);
        if (!ta) {
          taskDiffs.push({ taskId: tb.taskId, sprintId: tb.sprintId, statusA: 'new', statusB: tb.status, change: 'added' });
        } else if (ta.status !== tb.status) {
          const isRegression = (ta.status === 'completed' && tb.status !== 'completed') || (ta.status === 'in-progress' && tb.status === 'pending');
          taskDiffs.push({ taskId: tb.taskId, sprintId: tb.sprintId, statusA: ta.status, statusB: tb.status, change: isRegression ? 'regression' : 'improvement' });
        }
      }
      // Tasks removed in B
      for (const ta of tasksA) {
        if (!tasksB.find((t: any) => t.taskId === ta.taskId)) {
          taskDiffs.push({ taskId: ta.taskId, sprintId: ta.sprintId, statusA: ta.status, statusB: 'removed', change: 'removed' });
        }
      }

      // Gap changes
      const gapDiffs: any[] = [];
      for (const gb of gapsB) {
        const ga = gapsA.find((g: any) => g.gapId === gb.gapId);
        if (!ga) {
          gapDiffs.push({ gapId: gb.gapId, statusA: 'new', statusB: gb.status, change: 'new_gap' });
        } else if (ga.status !== gb.status) {
          gapDiffs.push({ gapId: gb.gapId, statusA: ga.status, statusB: gb.status, change: gb.status === 'resolved' ? 'resolved' : 'changed' });
        }
      }

      // KPI deltas
      const kpiDiff = {
        totalTasks: { a: kpisA.totalTasks ?? 0, b: kpisB.totalTasks ?? 0, delta: (kpisB.totalTasks ?? 0) - (kpisA.totalTasks ?? 0) },
        completedTasks: { a: kpisA.completedTasks ?? 0, b: kpisB.completedTasks ?? 0, delta: (kpisB.completedTasks ?? 0) - (kpisA.completedTasks ?? 0) },
        blockedTasks: { a: kpisA.blockedTasks ?? 0, b: kpisB.blockedTasks ?? 0, delta: (kpisB.blockedTasks ?? 0) - (kpisA.blockedTasks ?? 0) },
        overallProgress: { a: kpisA.overallProgress ?? 0, b: kpisB.overallProgress ?? 0, delta: (kpisB.overallProgress ?? 0) - (kpisA.overallProgress ?? 0) },
        healthScore: { a: kpisA.healthScore ?? 0, b: kpisB.healthScore ?? 0, delta: (kpisB.healthScore ?? 0) - (kpisA.healthScore ?? 0) },
      };

      return {
        snapshotA: { versionTag: snapshotA.versionTag, label: snapshotA.label, createdAt: snapshotA.createdAt },
        snapshotB: { versionTag: snapshotB.versionTag, label: snapshotB.label, createdAt: snapshotB.createdAt },
        diff: {
          sprintDiffs,
          taskDiffs,
          gapDiffs,
          kpiDiff,
          summary: {
            totalRegressions: taskDiffs.filter(t => t.change === 'regression').length,
            totalImprovements: taskDiffs.filter(t => t.change === 'improvement').length,
            totalNewTasks: taskDiffs.filter(t => t.change === 'added').length,
            totalRemovedTasks: taskDiffs.filter(t => t.change === 'removed').length,
            totalResolvedGaps: gapDiffs.filter(g => g.change === 'resolved').length,
            totalNewGaps: gapDiffs.filter(g => g.change === 'new_gap').length,
            progressDelta: kpiDiff.overallProgress.delta,
          },
        },
      };
    }),
  }),
});

export type AppRouter = typeof appRouter;
