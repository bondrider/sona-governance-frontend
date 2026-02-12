import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { invokeLLM } from "./_core/llm";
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
  // Use GitHub REST API via public endpoint (no auth needed for public repos)
  // For private repos, we'd need a token — for now, return mock data structure
  try {
    const response = await fetch(
      `https://api.github.com/repos/${repo}/issues?state=all&per_page=100&sort=updated`,
      {
        headers: {
          'Accept': 'application/vnd.github.v3+json',
          'User-Agent': 'SONA-Sprint-Tracker/1.0',
        },
      }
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
          return {
            ...parsed,
            generatedAt: new Date().toISOString(),
          };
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
});

export type AppRouter = typeof appRouter;
