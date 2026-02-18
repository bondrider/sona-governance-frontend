/**
 * Warning Descriptions — Rich explanations for every tech stack warning sign
 * 
 * Each warning includes:
 * - nonTechExplanation: Plain language explanation for non-technical stakeholders
 * - techExplanation: Technical details for engineers
 * - manusPrompt: A copiable instruction prompt for Manus to resolve the issue
 * - severity: critical | high | medium
 * - relatedDrifts: DRIFT IDs from the audit
 * - relatedSprints: Sprint IDs that address this issue
 */

export interface WarningDescription {
  id: string;
  title: string;
  severity: 'critical' | 'high' | 'medium';
  nonTechExplanation: string;
  techExplanation: string;
  manusPrompt: string;
  relatedDrifts: string[];
  relatedSprints: string[];
  estimatedEffort: string;
}

export const warningDescriptions: Record<string, WarningDescription> = {
  'intent-engine': {
    id: 'intent-engine',
    title: 'Intent Engine — 3 Parallel Implementations',
    severity: 'critical',
    nonTechExplanation: 'The system that understands what users want to do has been built three separate times by different teams. This means the same feature exists in three different versions, which creates confusion, wastes resources, and makes it harder to fix bugs — because a fix in one version doesn\'t automatically apply to the others. Think of it like having three different reception desks in a hotel, each with different rules.',
    techExplanation: 'DRIFT-3 identified 3 parallel Intent Engine implementations across the sonamusic codebase: (1) IntentEngine.ts in /core, (2) IntentParser.ts in /agents, (3) NLPIntentExtractor.ts in /services. Each has divergent intent taxonomies, different confidence thresholds, and incompatible output schemas. The canonical implementation should be IntentEngine.ts with a unified IntentResult interface. The other two should be refactored to delegate to the canonical engine via the Nexus.ai Agent gateway.',
    manusPrompt: `QUANTUM COLLECTIVE — CRITICAL FIX: Intent Engine Unification (DRIFT-3)

CONTEXT: The Quantum Collective codebase has 3 parallel Intent Engine implementations that need to be consolidated into a single canonical engine. This is Sprint S1's primary objective.

TASK: Analyse the bondrider/sonamusic repository and execute the following:

1. AUDIT: Locate all 3 Intent Engine implementations:
   - IntentEngine.ts (canonical — keep and enhance)
   - IntentParser.ts (duplicate — refactor to delegate)
   - NLPIntentExtractor.ts (duplicate — refactor to delegate)

2. UNIFY: Create a single IntentResult interface that covers all intent types from all 3 implementations. Map the divergent taxonomies to a canonical set.

3. REFACTOR: Make IntentParser.ts and NLPIntentExtractor.ts thin wrappers that delegate to IntentEngine.ts. Preserve backward compatibility for existing callers.

4. ROUTE: Ensure all intent extraction goes through the Nexus.ai Agent gateway for model-agnostic LLM routing.

5. TEST: Write integration tests that verify all 3 entry points produce identical results for the same input.

CONSTRAINTS:
- Do NOT delete the wrapper files — other modules import from them
- Maintain the existing IntentResult shape as a superset
- Add deprecation notices to the wrapper files
- Update the Shared Ontology with canonical intent names

RELATED: DRIFT-3, Sprint S1, Gap G1 (Naming Inconsistency)`,
    relatedDrifts: ['DRIFT-3'],
    relatedSprints: ['S1'],
    estimatedEffort: '3-5 days',
  },

  'socratic-engine': {
    id: 'socratic-engine',
    title: 'Socratic Engine — 4 Implementations (1 Legacy PT)',
    severity: 'high',
    nonTechExplanation: 'The dialogue system that asks users thoughtful questions to understand their creative intent has been built four times. One of these versions is in Portuguese and was never properly retired. This means the system might sometimes use outdated Portuguese logic instead of the current English version, leading to inconsistent user experiences.',
    techExplanation: 'DRIFT-5 identified 4 Socratic Engine variants: (1) SocraticEngine.ts (primary), (2) SocraticDialogManager.ts (v2), (3) SocraticFlowController.ts (v3), (4) SocraticEngine_PT.ts (legacy Portuguese, no deprecation path). The PT variant uses hardcoded Portuguese prompts and a different question taxonomy. All 4 share similar logic but with divergent state machines. Consolidation target: SocraticFlowController.ts (most recent) with i18n support replacing the PT variant.',
    manusPrompt: `QUANTUM COLLECTIVE — HIGH PRIORITY: Socratic Engine Consolidation (DRIFT-5)

CONTEXT: The Quantum Collective has 4 Socratic Engine implementations, including 1 legacy Portuguese version without a deprecation path. Sprint S4 addresses this consolidation.

TASK: Analyse the bondrider/sonamusic repository and execute:

1. AUDIT: Map all 4 Socratic Engine implementations and their state machines:
   - SocraticEngine.ts (v1)
   - SocraticDialogManager.ts (v2)
   - SocraticFlowController.ts (v3 — target canonical)
   - SocraticEngine_PT.ts (legacy PT — needs deprecation)

2. CONSOLIDATE: Merge the best features from all 4 into SocraticFlowController.ts:
   - Unified state machine covering all question flows
   - i18n support (replacing hardcoded PT strings)
   - Consistent question taxonomy across all languages

3. DEPRECATE: Add formal deprecation notices to v1, v2, and PT variants. Create migration guide.

4. i18n: Extract all Portuguese strings from SocraticEngine_PT.ts into a proper i18n resource file.

5. TEST: Ensure the consolidated engine passes all existing test cases from all 4 variants.

RELATED: DRIFT-5, Sprint S4, PRISMA HiC governance framework`,
    relatedDrifts: ['DRIFT-5'],
    relatedSprints: ['S4'],
    estimatedEffort: '5-8 days',
  },

  'nexus-agent': {
    id: 'nexus-agent',
    title: 'Nexus.ai Agent — LLM Gateway Centralisation Risk',
    severity: 'medium',
    nonTechExplanation: 'The Nexus agent is the central "translator" that connects the system to different AI models (like GPT, Claude, etc.). While it works well, some parts of the codebase still call AI models directly instead of going through Nexus. This is like having employees who bypass the company switchboard to make calls — it works, but you lose control and visibility over what\'s happening.',
    techExplanation: 'Nexus.ai Agent serves as the model-agnostic LLM gateway, but audit found 5 direct LLM API calls that bypass Nexus in the sonamusic codebase. These direct calls use hardcoded model names and API keys, creating vendor lock-in risk. All LLM invocations should route through Nexus for: (1) unified rate limiting, (2) model fallback chains, (3) cost tracking, (4) prompt caching. Current bypass locations need to be identified and refactored.',
    manusPrompt: `QUANTUM COLLECTIVE — MEDIUM PRIORITY: Nexus.ai Gateway Enforcement

CONTEXT: The Nexus.ai Agent is the model-agnostic LLM gateway, but some code bypasses it with direct API calls. This creates vendor lock-in and loses observability.

TASK: Analyse the bondrider/sonamusic repository and execute:

1. FIND: Search for all direct LLM API calls that bypass Nexus.ai:
   - Direct OpenAI SDK calls
   - Direct Anthropic SDK calls
   - Direct fetch/axios calls to LLM endpoints
   - Hardcoded API keys or model names

2. REFACTOR: Route all found calls through the Nexus.ai Agent gateway:
   - Use the NexusAgent.invoke() method
   - Replace hardcoded model names with Nexus model aliases
   - Remove direct API key references

3. ENFORCE: Add an ESLint rule or pre-commit hook that flags direct LLM API imports.

4. DOCUMENT: Update the architecture docs to clarify that ALL LLM calls must go through Nexus.

RELATED: Sprint S1, Nexus.ai centralisation`,
    relatedDrifts: [],
    relatedSprints: ['S1'],
    estimatedEffort: '2-3 days',
  },

  'vora-engine': {
    id: 'vora-engine',
    title: 'VORA Engine — Emotional Analysis Calibration',
    severity: 'medium',
    nonTechExplanation: 'VORA is the engine that understands the emotional qualities of music across 8 dimensions (like energy, tension, novelty). The risk is that some of these dimensions haven\'t been fully calibrated with real user data yet, so the emotional readings might not always match what listeners actually feel. It\'s like a thermometer that hasn\'t been tested against a known temperature.',
    techExplanation: 'The VORA Engine implements 8-dimensional emotional analysis (Valence, Arousal, Dominance, Tension, Novelty, Complexity, Familiarity, Engagement) but calibration data is limited. Dimensions 5-8 (Novelty, Complexity, Familiarity, Engagement) rely on heuristic weights rather than ML-trained models. The confidence intervals for these dimensions are wider than acceptable (>0.3 variance). Sprints S2-S4 address progressive calibration with real user feedback loops.',
    manusPrompt: `QUANTUM COLLECTIVE — MEDIUM PRIORITY: VORA Engine Calibration Enhancement

CONTEXT: The VORA Engine's 8-dimensional emotional analysis has calibration gaps in dimensions 5-8 (Novelty, Complexity, Familiarity, Engagement).

TASK: Analyse the VORA Engine implementation and execute:

1. AUDIT: Review the current calibration weights for all 8 dimensions:
   - Dimensions 1-4 (Valence, Arousal, Dominance, Tension): Verify ML model accuracy
   - Dimensions 5-8 (Novelty, Complexity, Familiarity, Engagement): Document heuristic weights

2. IMPROVE: For dimensions 5-8, implement a feedback-driven calibration system:
   - Add user feedback collection points after emotional analysis
   - Implement A/B testing framework for weight adjustments
   - Create confidence interval tracking per dimension

3. VALIDATE: Add unit tests that verify emotional analysis outputs fall within expected ranges for known test inputs.

4. DOCUMENT: Create a calibration report showing current accuracy per dimension.

RELATED: Sprints S2, S3, S4, VORA 8-Dimension Specification`,
    relatedDrifts: [],
    relatedSprints: ['S2', 'S3', 'S4'],
    estimatedEffort: '5-7 days',
  },

  'agent-orchestrator': {
    id: 'agent-orchestrator',
    title: 'Agent Orchestrator — 38 Agent Coordination Complexity',
    severity: 'medium',
    nonTechExplanation: 'The Agent Orchestrator is like a conductor leading an orchestra of 38 AI musicians. The risk is that as more agents are added, the conductor might struggle to keep everyone in sync. If one agent takes too long or fails, it could create a chain reaction affecting other agents. The system needs better "sheet music" (protocols) for handling these situations.',
    techExplanation: 'The Agent Orchestrator manages 38 autonomous agents but lacks formal circuit breaker patterns and backpressure mechanisms. Current failure mode: if an agent times out, the orchestrator retries indefinitely without degrading gracefully. Missing: (1) circuit breaker per agent, (2) bulkhead isolation between agent groups, (3) priority queue for critical vs. non-critical agent tasks, (4) health check aggregation dashboard. Sprint S7 addresses orchestration hardening.',
    manusPrompt: `QUANTUM COLLECTIVE — MEDIUM PRIORITY: Agent Orchestrator Resilience

CONTEXT: The Agent Orchestrator manages 38 agents but lacks circuit breakers and backpressure mechanisms.

TASK: Analyse the Agent Orchestrator and implement resilience patterns:

1. CIRCUIT BREAKERS: Add per-agent circuit breakers with configurable thresholds:
   - Open after 3 consecutive failures
   - Half-open after 30 seconds
   - Close after 2 successful calls

2. BULKHEAD ISOLATION: Group agents by criticality and isolate failures:
   - Critical: IntentEngine, VORA, Socratic (dedicated thread pool)
   - Standard: All other agents (shared pool with limits)

3. BACKPRESSURE: Implement priority queue for agent tasks:
   - P0: User-facing real-time (Intent, Socratic)
   - P1: Creative pipeline (VORA, Music generation)
   - P2: Background (Analytics, Monitoring)

4. HEALTH DASHBOARD: Expose agent health metrics via tRPC endpoint.

RELATED: Sprint S7, S14, Agent Infrastructure`,
    relatedDrifts: [],
    relatedSprints: ['S7', 'S14'],
    estimatedEffort: '4-6 days',
  },

  'swarm-healing': {
    id: 'swarm-healing',
    title: 'Swarm Healing Manager — Recovery Protocol Gaps',
    severity: 'medium',
    nonTechExplanation: 'The Swarm Healing Manager is the system\'s "doctor" — it detects when AI agents get sick (fail) and tries to heal them. The risk is that the healing protocols don\'t cover all types of failures yet. Some failures might go undetected, and the system doesn\'t yet learn from past failures to prevent them from happening again.',
    techExplanation: 'The Swarm Healing Manager handles agent recovery but has gaps: (1) no persistent failure log for post-mortem analysis, (2) recovery strategies are hardcoded rather than configurable per agent type, (3) no escalation path when self-healing fails (should notify human operator via PRISMA HiC), (4) missing correlation between failures across agents (cascade detection). Sprint S14 addresses swarm intelligence improvements.',
    manusPrompt: `QUANTUM COLLECTIVE — MEDIUM PRIORITY: Swarm Healing Enhancement

CONTEXT: The Swarm Healing Manager needs persistent failure logging, configurable recovery strategies, and PRISMA HiC escalation.

TASK: Enhance the Swarm Healing Manager:

1. FAILURE LOG: Add persistent failure logging with:
   - Agent ID, failure type, timestamp, stack trace
   - Recovery action taken and outcome
   - Correlation ID for cascade detection

2. CONFIGURABLE RECOVERY: Replace hardcoded strategies with per-agent configuration:
   - Restart, Rollback, Delegate, Quarantine, Escalate
   - Configurable retry limits and backoff strategies

3. PRISMA ESCALATION: When self-healing fails after max retries:
   - Trigger PRISMA HiC notification
   - Provide human operator with context and recommended actions
   - Log escalation in audit trail

4. CASCADE DETECTION: Implement failure correlation to detect cascading failures across agents.

RELATED: Sprint S14, PRISMA HiC Framework`,
    relatedDrifts: [],
    relatedSprints: ['S14'],
    estimatedEffort: '3-5 days',
  },

  'shared-ontology': {
    id: 'shared-ontology',
    title: 'Shared Ontology — 22 Naming Inconsistencies',
    severity: 'medium',
    nonTechExplanation: 'The Shared Ontology is like the project\'s dictionary — it defines what every term means so all AI agents speak the same language. The problem is that 22 terms (like the names of "Intelligence Cells") are spelled or named differently in different parts of the system. It\'s like having some documents call it "HR Department" and others call it "People Team" — technically the same thing, but confusing.',
    techExplanation: 'DRIFT-1 identified 22 inconsistent Intelligence Cell naming conventions across the codebase. The Shared Ontology should provide canonical names, but the mapping is incomplete. Examples: "EmotionAnalyzer" vs "EmotionalAnalysisCell" vs "VORA_EmotionCell" all refer to the same component. Sprint S12 addresses ontology standardisation with a canonical name registry and automated linting.',
    manusPrompt: `QUANTUM COLLECTIVE — MEDIUM PRIORITY: Shared Ontology Standardisation (DRIFT-1)

CONTEXT: 22 Intelligence Cell names are inconsistent across the codebase. The Shared Ontology needs a canonical mapping.

TASK: Standardise the Shared Ontology:

1. AUDIT: Find all 22 inconsistent Intelligence Cell names across the sonamusic codebase:
   - Search for all class/module names containing "Cell", "Engine", "Analyzer", "Manager"
   - Map each variant to its canonical name

2. CANONICAL REGISTRY: Create a canonical-names.ts file with:
   - Official name for each Intelligence Cell
   - All known aliases/variants
   - Description and category

3. REFACTOR: Update all references to use canonical names:
   - Update imports and class names
   - Update configuration files
   - Update documentation

4. LINT RULE: Add a custom ESLint rule that flags non-canonical Intelligence Cell names.

RELATED: DRIFT-1, Sprint S12, Shared Ontology`,
    relatedDrifts: ['DRIFT-1'],
    relatedSprints: ['S12'],
    estimatedEffort: '3-4 days',
  },

  'episodic-memory': {
    id: 'episodic-memory',
    title: 'Episodic Memory Store — Not Yet Implemented',
    severity: 'medium',
    nonTechExplanation: 'Currently, the AI agents have no long-term memory. Each time a user starts a new session, the agents forget everything from before. The Episodic Memory Store will give agents the ability to remember past interactions, user preferences, and creative decisions — like a personal assistant who remembers your favourite coffee order.',
    techExplanation: 'Insight-1 identified that agents lack persistent episodic memory. Current state: agents use only session-scoped context (lost on restart). Planned implementation: vector-based episodic memory store with temporal decay, allowing agents to recall past interactions weighted by recency and relevance. Integration points: Socratic Engine (remember user preferences), VORA (remember emotional patterns), CreationFlowAgent (remember creative decisions). Sprint S6 addresses this.',
    manusPrompt: `QUANTUM COLLECTIVE — PLANNED: Episodic Memory Store Implementation

CONTEXT: Agents currently lack persistent memory across sessions. Sprint S6 plans the Episodic Memory Store.

TASK: Design and implement the Episodic Memory Store:

1. ARCHITECTURE: Design a vector-based episodic memory system:
   - Memory entries: { agentId, userId, content, embedding, timestamp, decayWeight }
   - Temporal decay: memories lose relevance over time
   - Relevance scoring: cosine similarity on embeddings

2. INTEGRATION POINTS:
   - Socratic Engine: Remember user preferences and past answers
   - VORA: Remember emotional patterns and calibration feedback
   - CreationFlowAgent: Remember creative decisions and style preferences

3. STORAGE: Use TiDB for metadata + S3 for embedding vectors (or evaluate pgvector alternative)

4. API: Create tRPC endpoints for memory CRUD:
   - store(agentId, userId, content)
   - recall(agentId, userId, query, limit)
   - forget(agentId, userId, memoryId)

RELATED: Insight-1, Sprint S6`,
    relatedDrifts: [],
    relatedSprints: ['S6'],
    estimatedEffort: '8-12 days',
  },
};

/**
 * Get warning description for a tech stack item by its ID.
 * Returns undefined if no warning data exists for this item.
 */
export function getWarningForTechItem(techItemId: string): WarningDescription | undefined {
  return warningDescriptions[techItemId];
}

/**
 * Check if a tech stack item has a warning description available.
 */
export function hasWarning(techItemId: string): boolean {
  return techItemId in warningDescriptions;
}
