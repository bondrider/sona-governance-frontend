import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { invokeLLM } from "./_core/llm";
import { saveAIInsight, getAIInsightsHistory as getAIHistory, saveObjective, getObjectives, updateObjective, deleteObjective } from "./db";
import { z } from "zod";

// ═══════════════════════════════════════════════════════
// SSOT SPRINT DATA (server-side mirror for AI analysis)
// ═══════════════════════════════════════════════════════

const SPRINT_SUMMARY = `SONA Collective Sprint Tracker — 16 sprints across 3 horizons:
HORIZON 1 (Stabilization): S1 Intent Engine v2, S2 Socratic Engine Consolidation, S3 Shared Ontology Freeze
HORIZON 2 (Consolidation): S4 VORA v3 Architecture, S5 Emotional Processing Pipeline, S6 Agent Memory Architecture, S7 Agent Lifecycle Manager, S8 API Contract Registry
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
  // Use GitHub REST API — supports both public and private repos with token
  try {
    const headers: Record<string, string> = {
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'SONA-Sprint-Tracker/1.0',
    };
    // Use GitHub token from environment for private repos and higher rate limits
    const ghToken = process.env.GITHUB_TOKEN;
    if (ghToken) {
      headers['Authorization'] = `Bearer ${ghToken}`;
    }
    const response = await fetch(
      `https://api.github.com/repos/${repo}/issues?state=all&per_page=100&sort=updated`,
      { headers }
    );

    if (!response.ok) {
      console.warn(`[GitHub] Failed to fetch issues from ${repo}: ${response.status}`);
      return [];
    }

    const data = await response.json();
    return data as GitHubIssue[];
  } catch (error) {
    console.warn(`[GitHub] Error fetching issues from ${repo}:`, error);
    return [];
  }
}

function matchIssuesToSprints(issues: GitHubIssue[]): GitHubSyncResult['sprintMatches'] {
  const sprintPatterns = [
    { id: 'S1', patterns: ['intent engine', 'intent-engine', 'nexus', 'function calling', 'llm extraction'] },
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

  const matches: GitHubSyncResult['sprintMatches'] = [];

  for (const issue of issues) {
    const titleLower = issue.title.toLowerCase();
    const bodyLower = (issue.body || '').toLowerCase();
    const labelsLower = issue.labels.map(l => l.name.toLowerCase());

    for (const sprint of sprintPatterns) {
      const matched = sprint.patterns.some(
        p => titleLower.includes(p) || bodyLower.includes(p) || labelsLower.some(l => l.includes(p))
      );
      if (matched) {
        matches.push({
          sprintId: sprint.id,
          issueNumber: issue.number,
          title: issue.title,
          state: issue.state,
        });
        break; // One issue per sprint match
      }
    }
  }

  return matches;
}

// ═══════════════════════════════════════════════════════
// AI INSIGHTS ENGINE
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
  newTask?: {
    sprintId: string;
    taskTitle: string;
    rationale: string;
  };
}

interface AIInsightsResult {
  generatedAt: string;
  insights: AIInsight[];
  overallAssessment: string;
  riskScore: number; // 0-100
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
      return {
        success: true,
      } as const;
    }),
  }),

  // ═══════════════════════════════════════════════════════
  // GITHUB ISSUES SYNC
  // ═══════════════════════════════════════════════════════
  github: router({
    syncIssues: publicProcedure
      .input(z.object({
        repos: z.array(z.string()).default(['bondrider/sonamusic', 'bondrider/sona-governance-frontend']),
      }))
      .query(async ({ input }) => {
        const results: GitHubSyncResult[] = [];

        for (const repo of input.repos) {
          const issues = await fetchGitHubIssues(repo);
          const openIssues = issues.filter(i => i.state === 'open');
          const closedIssues = issues.filter(i => i.state === 'closed');
          const sprintMatches = matchIssuesToSprints(issues);

          results.push({
            repo,
            issues: issues.slice(0, 50), // Limit to 50 most recent
            totalOpen: openIssues.length,
            totalClosed: closedIssues.length,
            sprintMatches,
          });
        }

        return {
          syncedAt: new Date().toISOString(),
          repos: results,
          totalMatches: results.reduce((acc, r) => acc + r.sprintMatches.length, 0),
        };
      }),
  }),

  // ═══════════════════════════════════════════════════════
  // AI INSIGHTS ENGINE
  // ═══════════════════════════════════════════════════════
  aiInsights: router({
    // Sprint-level quick analysis for pop-up cards
    analyzeSprint: publicProcedure
      .input(z.object({
        sprintId: z.string(),
        sprintName: z.string(),
        sprintFocus: z.string(),
        sprintProgress: z.number(),
        sprintHorizon: z.string(),
        taskCount: z.number(),
        completedCount: z.number(),
        blockedCount: z.number(),
      }))
      .mutation(async ({ input }) => {
        try {
          const response = await invokeLLM({
            messages: [
              { role: 'system', content: `You are AEGIS-1, the strategic AI advisor for the SONA Collective. Provide a brief, focused analysis of a single sprint. Return JSON with this exact schema:
{"healthScore": <0-100>, "riskLevel": "low|medium|high|critical", "summary": "2-3 sentence analysis", "strengths": ["str1", "str2"], "concerns": ["concern1", "concern2"], "recommendation": "One key actionable recommendation", "scientificInsight": "One relevant insight from neuroscience, CAS, cybernetics, or game theory"}` },
              { role: 'user', content: `Analyze sprint ${input.sprintId} — ${input.sprintName}:\nFocus: ${input.sprintFocus}\nHorizon: ${input.sprintHorizon}\nProgress: ${input.sprintProgress}% (${input.completedCount}/${input.taskCount} tasks, ${input.blockedCount} blocked)\n\nContext: ${SPRINT_SUMMARY}` },
            ],
            response_format: {
              type: 'json_schema',
              json_schema: {
                name: 'sprint_analysis',
                strict: true,
                schema: {
                  type: 'object',
                  properties: {
                    healthScore: { type: 'number' },
                    riskLevel: { type: 'string' },
                    summary: { type: 'string' },
                    strengths: { type: 'array', items: { type: 'string' } },
                    concerns: { type: 'array', items: { type: 'string' } },
                    recommendation: { type: 'string' },
                    scientificInsight: { type: 'string' },
                  },
                  required: ['healthScore', 'riskLevel', 'summary', 'strengths', 'concerns', 'recommendation', 'scientificInsight'],
                  additionalProperties: false,
                },
              },
            },
          });
          const content = response.choices[0]?.message?.content;
          if (!content || typeof content !== 'string') throw new Error('Empty response');
          return JSON.parse(content);
        } catch (error) {
          console.error('[AI] Sprint analysis failed:', error);
          return {
            healthScore: 50,
            riskLevel: 'medium',
            summary: `Sprint ${input.sprintId} analysis temporarily unavailable.`,
            strengths: ['Sprint is defined in the SSOT'],
            concerns: ['AI analysis service temporarily unavailable'],
            recommendation: 'Retry analysis when the AI service is available.',
            scientificInsight: 'Complex systems require continuous monitoring (Cybernetics — Ashby\'s Law of Requisite Variety).',
          };
        }
      }),

    // Project evolution analysis
    analyzeEvolution: publicProcedure
      .mutation(async () => {
        try {
          const response = await invokeLLM({
            messages: [
              { role: 'system', content: `You are AEGIS-1, the strategic AI advisor for the SONA Collective. Analyze the overall project evolution trajectory. Return JSON with this exact schema:
{"evolutionPhase": "string describing current phase", "maturityScore": <0-100>, "trajectoryDirection": "ascending|stable|declining|pivoting", "milestones": [{"title": "string", "status": "achieved|in-progress|upcoming", "impact": "string"}], "technicalDebt": {"score": <0-100>, "hotspots": ["string"]}, "architecturalHealth": {"score": <0-100>, "strengths": ["string"], "weaknesses": ["string"]}, "teamVelocityAssessment": "string", "sixMonthProjection": "string", "criticalPathAnalysis": "string", "innovationIndex": <0-100>}` },
              { role: 'user', content: `Analyze the evolution of the SONA Collective project:\n\n${SPRINT_SUMMARY}\n\nProvide a comprehensive evolution analysis covering maturity, trajectory, technical debt, and 6-month projection.` },
            ],
            response_format: {
              type: 'json_schema',
              json_schema: {
                name: 'evolution_analysis',
                strict: true,
                schema: {
                  type: 'object',
                  properties: {
                    evolutionPhase: { type: 'string' },
                    maturityScore: { type: 'number' },
                    trajectoryDirection: { type: 'string' },
                    milestones: { type: 'array', items: { type: 'object', properties: { title: { type: 'string' }, status: { type: 'string' }, impact: { type: 'string' } }, required: ['title', 'status', 'impact'], additionalProperties: false } },
                    technicalDebt: { type: 'object', properties: { score: { type: 'number' }, hotspots: { type: 'array', items: { type: 'string' } } }, required: ['score', 'hotspots'], additionalProperties: false },
                    architecturalHealth: { type: 'object', properties: { score: { type: 'number' }, strengths: { type: 'array', items: { type: 'string' } }, weaknesses: { type: 'array', items: { type: 'string' } } }, required: ['score', 'strengths', 'weaknesses'], additionalProperties: false },
                    teamVelocityAssessment: { type: 'string' },
                    sixMonthProjection: { type: 'string' },
                    criticalPathAnalysis: { type: 'string' },
                    innovationIndex: { type: 'number' },
                  },
                  required: ['evolutionPhase', 'maturityScore', 'trajectoryDirection', 'milestones', 'technicalDebt', 'architecturalHealth', 'teamVelocityAssessment', 'sixMonthProjection', 'criticalPathAnalysis', 'innovationIndex'],
                  additionalProperties: false,
                },
              },
            },
          });
          const content = response.choices[0]?.message?.content;
          if (!content || typeof content !== 'string') throw new Error('Empty response');
          return { ...JSON.parse(content), generatedAt: new Date().toISOString() };
        } catch (error) {
          console.error('[AI] Evolution analysis failed:', error);
          return {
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
            generatedAt: new Date().toISOString(),
          };
        }
      }),

    // Objectives inference and gap analysis
    inferObjectives: publicProcedure
      .input(z.object({
        existingObjectives: z.array(z.object({
          id: z.string(),
          title: z.string(),
          description: z.string(),
          category: z.string(),
        })).optional(),
      }))
      .mutation(async ({ input }) => {
        const existingCtx = input.existingObjectives?.length
          ? `\n\nExisting user-defined objectives:\n${input.existingObjectives.map(o => `- [${o.category}] ${o.title}: ${o.description}`).join('\n')}`
          : '';
        try {
          const response = await invokeLLM({
            messages: [
              { role: 'system', content: `You are AEGIS-1, the strategic AI advisor for the SONA Collective. Infer project objectives from the sprint data and perform gap analysis. Return JSON with this exact schema:
{"inferredObjectives": [{"id": "OBJ-N", "title": "string", "description": "string", "category": "technical|product|governance|innovation|quality", "priority": "critical|high|medium|low", "alignedSprints": ["S1"], "completionEstimate": <0-100>, "gaps": [{"description": "string", "severity": "critical|high|medium|low", "suggestedSprint": "SN", "suggestedTask": "string"}]}], "overallAlignment": <0-100>, "misalignedSprints": [{"sprintId": "SN", "reason": "string", "suggestedRealignment": "string"}], "missingObjectives": [{"title": "string", "rationale": "string", "suggestedCategory": "string"}]}` },
              { role: 'user', content: `Based on the SONA Collective sprint data, infer the project's strategic objectives and perform a gap analysis:\n\n${SPRINT_SUMMARY}${existingCtx}\n\nInfer 5-8 strategic objectives, identify gaps between objectives and sprints, and flag any misaligned sprints.` },
            ],
            response_format: {
              type: 'json_schema',
              json_schema: {
                name: 'objectives_analysis',
                strict: true,
                schema: {
                  type: 'object',
                  properties: {
                    inferredObjectives: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, title: { type: 'string' }, description: { type: 'string' }, category: { type: 'string' }, priority: { type: 'string' }, alignedSprints: { type: 'array', items: { type: 'string' } }, completionEstimate: { type: 'number' }, gaps: { type: 'array', items: { type: 'object', properties: { description: { type: 'string' }, severity: { type: 'string' }, suggestedSprint: { type: 'string' }, suggestedTask: { type: 'string' } }, required: ['description', 'severity', 'suggestedSprint', 'suggestedTask'], additionalProperties: false } } }, required: ['id', 'title', 'description', 'category', 'priority', 'alignedSprints', 'completionEstimate', 'gaps'], additionalProperties: false } },
                    overallAlignment: { type: 'number' },
                    misalignedSprints: { type: 'array', items: { type: 'object', properties: { sprintId: { type: 'string' }, reason: { type: 'string' }, suggestedRealignment: { type: 'string' } }, required: ['sprintId', 'reason', 'suggestedRealignment'], additionalProperties: false } },
                    missingObjectives: { type: 'array', items: { type: 'object', properties: { title: { type: 'string' }, rationale: { type: 'string' }, suggestedCategory: { type: 'string' } }, required: ['title', 'rationale', 'suggestedCategory'], additionalProperties: false } },
                  },
                  required: ['inferredObjectives', 'overallAlignment', 'misalignedSprints', 'missingObjectives'],
                  additionalProperties: false,
                },
              },
            },
          });
          const content = response.choices[0]?.message?.content;
          if (!content || typeof content !== 'string') throw new Error('Empty response');
          return { ...JSON.parse(content), generatedAt: new Date().toISOString() };
        } catch (error) {
          console.error('[AI] Objectives analysis failed:', error);
          return {
            inferredObjectives: [],
            overallAlignment: 0,
            misalignedSprints: [],
            missingObjectives: [],
            generatedAt: new Date().toISOString(),
          };
        }
      }),

    // Full project analysis (existing)
    analyze: publicProcedure
      .input(z.object({
        sprintContext: z.string().optional(),
        focusArea: z.enum(['all', 'architecture', 'process', 'risk', 'governance']).default('all'),
      }))
      .mutation(async ({ input }) => {
        const systemPrompt = `You are AEGIS-1, the strategic AI advisor for the SONA Collective — a multi-agent music creation ecosystem. You are an expert in:
1. **Neuroscience & NLP**: Brain-inspired architectures, cognitive load theory, neural plasticity applied to agent design
2. **Complex Adaptive Systems (CAS)**: Emergence, self-organization, fitness landscapes, autopoiesis
3. **Cybernetics**: Feedback loops, requisite variety (Ashby), homeostasis in distributed systems
4. **Evolutionary Biology**: Selection pressure, genetic drift, speciation applied to agent evolution
5. **Game Theory**: Nash equilibria, mechanism design for multi-agent coordination
6. **Information Theory**: Shannon entropy for measuring system complexity and communication efficiency
7. **Prompt Engineering**: Chain-of-thought, tree-of-thought, meta-cognitive prompting for LLM-based agents
8. **Agentic AI**: Agent orchestration frameworks, hierarchical planning, tool use, self-reflection loops

Your task is to analyze the current state of the SONA Collective project and provide constructive, actionable insights. Each insight must:
- Be grounded in one of the scientific disciplines above
- Reference specific components or agents in the SONA architecture
- Propose a concrete new task that can be added to the SSOT roadmap
- Be honest and critical — identify real risks, not just praise

Return your analysis as a JSON object matching this exact schema:
{
  "overallAssessment": "2-3 sentence assessment of project health",
  "riskScore": <number 0-100, where 100 is highest risk>,
  "maturityLevel": "one of: embryonic, emerging, developing, maturing, mature",
  "insights": [
    {
      "id": "AI-<number>",
      "category": "architecture|process|risk|opportunity|governance",
      "severity": "critical|high|medium|info",
      "title": "Short title",
      "analysis": "Detailed analysis paragraph",
      "recommendation": "Specific actionable recommendation",
      "affectedSprints": ["S1", "S2"],
      "scientificBasis": "Which scientific discipline and principle supports this insight",
      "newTask": {
        "sprintId": "S<number>",
        "taskTitle": "Concrete task title",
        "rationale": "Why this task matters"
      }
    }
  ],
  "nextPriorityActions": ["action1", "action2", "action3"]
}

Generate exactly 5-7 insights. Be specific, not generic.`;

        const userPrompt = `${SPRINT_SUMMARY}

${input.sprintContext ? `Additional context: ${input.sprintContext}` : ''}

Focus area: ${input.focusArea}

Analyze the current state of the SONA Collective and provide your strategic insights. Be critical and constructive. Each insight must propose a new task for the SSOT roadmap.`;

        try {
          const response = await invokeLLM({
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            response_format: {
              type: 'json_schema',
              json_schema: {
                name: 'ai_insights_response',
                strict: true,
                schema: {
                  type: 'object',
                  properties: {
                    overallAssessment: { type: 'string' },
                    riskScore: { type: 'number' },
                    maturityLevel: { type: 'string' },
                    insights: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          id: { type: 'string' },
                          category: { type: 'string' },
                          severity: { type: 'string' },
                          title: { type: 'string' },
                          analysis: { type: 'string' },
                          recommendation: { type: 'string' },
                          affectedSprints: { type: 'array', items: { type: 'string' } },
                          scientificBasis: { type: 'string' },
                          newTask: {
                            type: 'object',
                            properties: {
                              sprintId: { type: 'string' },
                              taskTitle: { type: 'string' },
                              rationale: { type: 'string' },
                            },
                            required: ['sprintId', 'taskTitle', 'rationale'],
                            additionalProperties: false,
                          },
                        },
                        required: ['id', 'category', 'severity', 'title', 'analysis', 'recommendation', 'affectedSprints', 'scientificBasis', 'newTask'],
                        additionalProperties: false,
                      },
                    },
                    nextPriorityActions: { type: 'array', items: { type: 'string' } },
                  },
                  required: ['overallAssessment', 'riskScore', 'maturityLevel', 'insights', 'nextPriorityActions'],
                  additionalProperties: false,
                },
              },
            },
          });

          const content = response.choices[0]?.message?.content;
          if (!content || typeof content !== 'string') {
            throw new Error('Empty LLM response');
          }

          const parsed = JSON.parse(content) as AIInsightsResult;
          const result = {
            ...parsed,
            generatedAt: new Date().toISOString(),
          };

          // Persist to database
          try {
            await saveAIInsight({
              analysisType: input.focusArea || 'all',
              healthScore: 100 - parsed.riskScore,
              riskLevel: parsed.riskScore > 75 ? 'critical' : parsed.riskScore > 50 ? 'high' : parsed.riskScore > 25 ? 'medium' : 'low',
              insightsCount: parsed.insights.length,
              newTasksProposed: parsed.insights.filter((i: AIInsight) => i.newTask).length,
              payload: result,
            });
          } catch (e) {
            console.warn('[AI] Failed to persist insight:', e);
          }

          return result;
        } catch (error) {
          console.error('[AI Insights] LLM analysis failed:', error);
          // Return a fallback response
          return {
            generatedAt: new Date().toISOString(),
            overallAssessment: 'AI analysis temporarily unavailable. The SONA Collective has 16 sprints across 3 horizons with 38 autonomous agents requiring coordination.',
            riskScore: 55,
            maturityLevel: 'emerging',
            insights: [],
            nextPriorityActions: [
              'Complete S1 Intent Engine unification as critical path item',
              'Resolve the 22 inconsistent Intelligence Cell names in S12',
              'Establish API contract registry (S8) before adding more agents',
            ],
          } as AIInsightsResult;
        }
      }),
  }),

  // ═══════════════════════════════════════════════════════
  // AI INSIGHTS HISTORY (persisted)
  // ═══════════════════════════════════════════════════════
  insightsHistory: router({
    list: publicProcedure
      .input(z.object({ limit: z.number().default(20) }))
      .query(async ({ input }) => {
        return getAIHistory(input.limit);
      }),
  }),

  // ═══════════════════════════════════════════════════════
  // STRATEGIC OBJECTIVES (persisted CRUD)
  // ═══════════════════════════════════════════════════════
  objectives: router({
    list: publicProcedure.query(async () => {
      return getObjectives('active');
    }),
    create: publicProcedure
      .input(z.object({
        externalId: z.string(),
        title: z.string(),
        description: z.string().optional(),
        category: z.string(),
        priority: z.string().optional(),
        isUserDefined: z.number().default(1),
        alignedSprints: z.any().optional(),
        completionEstimate: z.number().optional(),
        gaps: z.any().optional(),
      }))
      .mutation(async ({ input }) => {
        return saveObjective(input);
      }),
    update: publicProcedure
      .input(z.object({
        externalId: z.string(),
        title: z.string().optional(),
        description: z.string().optional(),
        category: z.string().optional(),
        priority: z.string().optional(),
        alignedSprints: z.any().optional(),
        completionEstimate: z.number().optional(),
        gaps: z.any().optional(),
      }))
      .mutation(async ({ input }) => {
        const { externalId, ...updates } = input;
        return updateObjective(externalId, updates);
      }),
    delete: publicProcedure
      .input(z.object({ externalId: z.string() }))
      .mutation(async ({ input }) => {
        return deleteObjective(input.externalId);
      }),
  }),
});

export type AppRouter = typeof appRouter;
