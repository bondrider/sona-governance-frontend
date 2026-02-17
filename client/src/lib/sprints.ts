export type TaskStatus = 'pending' | 'new' | 'in-progress' | 'completed' | 'blocked';

export type SprintHorizon = 'stabilization' | 'consolidation' | 'evolution';

export type ProductLine = 'sona-music' | 'sona-tracker';

export interface Task {
  id: string;
  title: string;
  status: TaskStatus;
  assignee?: string; // Agent or Human
  source?: string;   // Strategic recommendation reference (e.g., 'R3', 'Insight-1')
}

export interface Sprint {
  id: string;
  name: string;
  focus: string;
  gapsResolved: string[];
  status: 'planned' | 'active' | 'completed';
  startDate?: string;
  endDate?: string;
  tasks: Task[];
  progress: number; // 0-100
  horizon: SprintHorizon;
  priority: 'critical' | 'high' | 'medium' | 'low';
  dependencies?: string[]; // Sprint IDs this sprint depends on
  productLine: ProductLine;
}

export const sprints: Sprint[] = [
  // ═══════════════════════════════════════════════════════
  // HORIZON 1: IMMEDIATE STABILIZATION (S1–S3)
  // ═══════════════════════════════════════════════════════
  {
    id: 'S1',
    name: 'Intent Engine v2',
    productLine: 'sona-music',
    focus: 'Unify the 3 parallel Intent Engines into a single canonical implementation with model-agnostic extraction via Nexus.ai',
    gapsResolved: ['DRIFT-3', 'DRIFT-7', 'R3'],
    status: 'completed',
    startDate: '2026-02-12',
    endDate: '2026-02-15',
    progress: 100,
    horizon: 'stabilization',
    priority: 'critical',
    tasks: [
      { id: 'S1-T1', title: 'Deprecate prismaUnifiedIntentEngine.ts', status: 'completed', assignee: 'Manus' },
      { id: 'S1-T2', title: 'Create IntentEngineAgentRealtime (850+ lines, IIntentEngine impl)', status: 'completed', assignee: 'Manus' },
      { id: 'S1-T3', title: 'Integrate IntentEngine with Nexus.ai for model-agnostic extraction', status: 'completed', assignee: 'Manus' },
      { id: 'S1-T4', title: 'Integrate IntentEngineAgentRealtime with CreationFlowAgent', status: 'completed', assignee: 'Manus' },
      { id: 'S1-T5', title: 'Write 10 UAT scenarios (30 assertions, PT/EN/ES)', status: 'completed', assignee: 'Manus' },
      { id: 'S1-T6', title: 'Create IIntentEngine unified interface (603-line TypeScript contract)', status: 'completed', assignee: 'Manus', source: 'R3' },
      { id: 'S1-T7', title: 'Migrate all prismaUnifiedIntentEngine callers to unified interface', status: 'completed', assignee: 'Manus', source: 'R3' },
      { id: 'S1-T8', title: 'Deprecate intentEngineDKIBridge — merge logic into unified engine', status: 'completed', assignee: 'Manus', source: 'R3' },
      { id: 'S1-T9', title: 'Easy Create UX — remove duplicate bottom pills, add OK confirm button with summary sentence composer, accumulate selections instead of immediate send', status: 'completed', assignee: 'Manus', source: 'V0.2.32' },
      { id: 'S1-T10', title: 'AdvancedStylePicker modal — full-screen genre browser with search, regional filters (African, Latin, Caribbean, Asian, Middle East, etc.), randomize, harmonize for categories with 7+ options (replaces HoverCard for 80+ genre styles)', status: 'completed', assignee: 'Manus', source: 'DKI-v2.1' },
      { id: 'S1-T11', title: 'browseAllKeywords tRPC endpoint — returns all keywords for a category without limit, used by AdvancedStylePicker', status: 'completed', assignee: 'Manus', source: 'DKI-v2.1' },
      { id: 'S1-T12', title: 'GlobalConfirmBar — floating summary bar with natural-language phrase composition from all category selections, removable chips, and OK send button', status: 'completed', assignee: 'Manus', source: 'DKI-v2.1' },
      { id: 'S1-APPROVAL', title: 'Sprint Approval Gate — User review and sign-off', status: 'completed', assignee: 'User (José Moura)' },
      { id: 'S1-T14', title: 'PrismaChat HiC Music — Socratic conversation with Intent Engine + AI + Qdrant for lyric/music style generation (post-approval addendum)', status: 'in-progress', assignee: 'Manus', source: 'V0.2.49' },
    ]
  },
  {
    id: 'S2',
    name: 'VORA Foundation',
    productLine: 'sona-music',
    focus: 'Integrate VORA into the SONA Collective as a first-class agent with dedicated EventBus topics',
    gapsResolved: ['DRIFT-4', 'G1', 'G3', 'G9'],
    status: 'completed',
    progress: 100,
    horizon: 'stabilization',
    priority: 'high',
    dependencies: ['S1'],
    tasks: [
      { id: 'S2-T1', title: 'Create VoraAgentRealtime', status: 'completed' },
      { id: 'S2-T2', title: 'Create UnifiedVoraService', status: 'completed' },
      { id: 'S2-T3', title: 'Define 5 VORA-specific AgentEventBus topics', status: 'completed' },
      { id: 'S2-APPROVAL', title: 'Sprint Approval Gate \u2014 User review and sign-off', status: 'completed', assignee: 'User (Jos\u00e9 Moura)' },
    ]
  },
  {
    id: 'S3',
    name: 'VORA Integration',
    productLine: 'sona-music',
    focus: 'Integrate VORA with squads, emotional arc, and persistence layer',
    gapsResolved: ['G2', 'G4', 'G6', 'G7'],
    status: 'completed',
    progress: 100,
    horizon: 'stabilization',
    priority: 'high',
    dependencies: ['S2'],
    tasks: [
      { id: 'S3-T1', title: 'Add VoraAgentRealtime to PRISMA_HIC_CREATION squad', status: 'completed' },
      { id: 'S3-T2', title: 'Bridge EmotionArchitectAgent output to VoraAgentRealtime', status: 'completed' },
      { id: 'S3-T3', title: 'Implement voraCompatibility logic (8-dimension scoring)', status: 'completed' },
      { id: 'S3-T4', title: 'Implement VORA customization persistence (VoraPresetStore)', status: 'completed' },
      { id: 'S3-T5', title: 'GenreResolutionAgent: normalize, disambiguate, enrich genres in Socratic pipeline', status: 'completed', source: 'Tech Debt (ADR-004)' },
      { id: 'S3-APPROVAL', title: 'Sprint Approval Gate — Automated UAT validation (305/305 tests, 0 drift, 0 regression)', status: 'completed', assignee: 'AEGIS-1 (Auto-Approved)' },
    ]
  },

  // ═══════════════════════════════════════════════════════
  // HORIZON 2: ARCHITECTURAL CONSOLIDATION (S4–S8)
  // ═══════════════════════════════════════════════════════
  {
    id: 'S4',
    name: 'VORA Experience + PNL',
    productLine: 'sona-music',
    focus: 'VoraPlugin for prismaCHAT, User Voras, and PNL Modality Detection integration into prompt assembly',
    gapsResolved: ['G5', 'G8', 'R6'],
    status: 'planned',
    progress: 0,
    horizon: 'consolidation',
    priority: 'high',
    dependencies: ['S3'],
    tasks: [
      { id: 'S4-T1', title: 'Create VoraPlugin for prismaCHAT', status: 'pending' },
      { id: 'S4-T2', title: 'Integrate VORA into Socratic flow (depends on S3-T5 GenreResolutionAgent)', status: 'pending' },
      { id: 'S4-T3', title: 'Implement User Vora\'s (custom voice personas)', status: 'pending' },
      { id: 'S4-T4', title: 'Integrate pnlModalityDetector output into dynamicPromptAssembler', status: 'pending', source: 'R6' },
      { id: 'S4-T5', title: 'Adapt Socratic prompts per user modality (visual/auditory/kinesthetic)', status: 'pending', source: 'R6' },
      { id: 'S4-APPROVAL', title: 'Sprint Approval Gate — User review and sign-off', status: 'pending', assignee: 'User (José Moura)' },
    ]
  },
  {
    id: 'S5',
    name: 'Emotional Intelligence Module',
    productLine: 'sona-music',
    focus: 'Consolidate 5 fragmented emotional processing files into unified EmotionalIntelligenceModule, then build EmotionalArcPlugin for prismaCHAT',
    gapsResolved: ['DRIFT-3', 'R7'],
    status: 'planned',
    progress: 0,
    horizon: 'consolidation',
    priority: 'high',
    dependencies: ['S3'],
    tasks: [
      { id: 'S5-T1', title: 'Consolidate emotionalStateDetection + emotionalArcEngine + Parser + Integration into EmotionalIntelligenceModule', status: 'pending', source: 'R7' },
      { id: 'S5-T2', title: 'Create unified EmotionalIntelligenceModule public API', status: 'pending', source: 'R7' },
      { id: 'S5-T3', title: 'Migrate all callers to EmotionalIntelligenceModule', status: 'pending', source: 'R7' },
      { id: 'S5-T4', title: 'Create EmotionalArcPlugin for prismaCHAT', status: 'pending' },
      { id: 'S5-T5', title: 'Enhance EmotionArchitectAgentRealtime to publish arc updates', status: 'pending' },
      { id: 'S5-T6', title: 'Integrate with Socratic flow as a non-linear principle', status: 'pending' },
      { id: 'S5-APPROVAL', title: 'Sprint Approval Gate — User review and sign-off', status: 'pending', assignee: 'User (José Moura)' },
    ]
  },
  {
    id: 'S6',
    name: 'User Profile, PIE & Agent Memory',
    productLine: 'sona-music',
    focus: 'Proactive Intent Engine, User Profile Agent, and vector-based episodic memory for agent learning',
    gapsResolved: ['DRIFT-3', 'Insight-1'],
    status: 'planned',
    progress: 0,
    horizon: 'consolidation',
    priority: 'medium',
    dependencies: ['S1', 'S5'],
    tasks: [
      { id: 'S6-T1', title: 'Create UserProfileAgentRealtime', status: 'pending' },
      { id: 'S6-T2', title: 'Create ProactiveIntentAgentRealtime', status: 'pending' },
      { id: 'S6-T3', title: 'Implement cold-start and warm-start recommendation logic', status: 'pending' },
      { id: 'S6-T4', title: 'Create ProactiveCreativeSquad template', status: 'pending' },
      { id: 'S6-T5', title: 'Implement vector-based episodic memory store using QdrantService', status: 'pending', source: 'Insight-1' },
      { id: 'S6-T6', title: 'RAG Migration: Upgrade Qdrant collection from 384-dim to 3072-dim (text-embedding-3-large)', status: 'in-progress', source: 'RAG-MIG-001' },
      { id: 'S6-T7', title: 'RAG Migration: Vectorize keyword_ontology (760+ terms) and musical_genres (52 genres) into Qdrant', status: 'pending', source: 'RAG-MIG-001' },
      { id: 'S6-T8', title: 'RAG Migration: Migrate SocraticEngine and BaseAutonomousAgent from Python subprocess to OpenAI API embeddings', status: 'completed', source: 'RAG-MIG-001' },
      { id: 'S6-T9', title: 'Archive 22 superseded/duplicate documents to docs/archive/', status: 'completed', source: 'DOC-CONS-001' },
      { id: 'S6-T10', title: 'Connect UserProfileAgent to episodic memory for warm-start personalization', status: 'pending', source: 'Insight-1' },
      { id: 'S6-TD1', title: 'Create subscriptionsDb.ts data access layer — migrate inline DB queries from subscriptions.test.ts mock to real implementation', status: 'pending', assignee: 'Manus', source: 'AUDIT-MOCK-001' },
      { id: 'S6-TD2', title: 'Create ipManagementDb.ts data access layer — migrate inline DB queries from ipManagement.test.ts mock to real implementation', status: 'pending', assignee: 'Manus', source: 'AUDIT-MOCK-001' },
      { id: 'S6-APPROVAL', title: 'Sprint Approval Gate — User review and sign-off', status: 'pending', assignee: 'User (José Moura)' },
    ]
  },
  {
    id: 'S7',
    name: 'Pro Musician UI',
    productLine: 'sona-music',
    focus: 'Stakeholder-specific interface for professional musicians with advanced controls',
    gapsResolved: [],
    status: 'planned',
    progress: 0,
    horizon: 'consolidation',
    priority: 'medium',
    dependencies: ['S4', 'S5'],
    tasks: [
      { id: 'S7-T1', title: 'Design Pro Musician Dashboard', status: 'pending' },
      { id: 'S7-T2', title: 'Implement BPM, Key, and Chord controls', status: 'pending' },
      { id: 'S7-APPROVAL', title: 'Sprint Approval Gate — User review and sign-off', status: 'pending', assignee: 'User (José Moura)' },
    ]
  },
  {
    id: 'S8',
    name: 'SONA API: Core + Contracts',
    productLine: 'sona-music',
    focus: 'API Gateway, Authentication, Core Endpoints, and shared type contracts to prevent cross-repository drift',
    gapsResolved: ['Insight-2'],
    status: 'planned',
    progress: 0,
    horizon: 'consolidation',
    priority: 'high',
    dependencies: ['S1'],
    tasks: [
      { id: 'S8-T1', title: 'Setup API Gateway', status: 'pending' },
      { id: 'S8-T2', title: 'Implement Authentication', status: 'pending' },
      { id: 'S8-T3', title: 'Create @sona/types shared Zod schema package', status: 'pending', source: 'Insight-2' },
      { id: 'S8-T4', title: 'Implement compile-time + runtime API contract validation', status: 'pending', source: 'Insight-2' },
      { id: 'S8-TD1', title: 'Create integration test suite with test database — replace 16 DB mocks with real DB integration tests', status: 'pending', assignee: 'Manus', source: 'AUDIT-MOCK-001' },
      { id: 'S8-TD2', title: 'Add contract tests for VORAEngine, metaPrompt, and stripe modules — prevent mock drift', status: 'pending', assignee: 'Manus', source: 'AUDIT-MOCK-001' },
      { id: 'S8-APPROVAL', title: 'Sprint Approval Gate — User review and sign-off', status: 'pending', assignee: 'User (José Moura)' },
    ]
  },

  // ═══════════════════════════════════════════════════════
  // HORIZON 3: EVOLUTIONARY ADVANCEMENT (S9–S16)
  // ═══════════════════════════════════════════════════════
  {
    id: 'S9',
    name: 'SONA API: DevEx',
    productLine: 'sona-music',
    focus: 'Developer Portal, SDK, and comprehensive Documentation',
    gapsResolved: [],
    status: 'planned',
    progress: 0,
    horizon: 'evolution',
    priority: 'medium',
    dependencies: ['S8'],
    tasks: [
      { id: 'S9-T1', title: 'Build Developer Portal', status: 'pending' },
      { id: 'S9-T2', title: 'Release SDK v1', status: 'pending' },
      { id: 'S9-APPROVAL', title: 'Sprint Approval Gate — User review and sign-off', status: 'pending', assignee: 'User (José Moura)' },
    ]
  },
  {
    id: 'S10',
    name: 'Quality, Observability & Hardening',
    productLine: 'sona-music',
    focus: 'Full UAT, OpenTelemetry distributed tracing, security audit, and governance quorum rules',
    gapsResolved: ['Insight-3', 'Insight-4'],
    status: 'planned',
    progress: 65,
    horizon: 'evolution',
    priority: 'high',
    dependencies: ['S8'],
    tasks: [
      { id: 'S10-T1', title: 'Execute Full UAT Suite', status: 'pending' },
      { id: 'S10-T2', title: 'Perform Security Audit', status: 'pending' },
      { id: 'S10-T3', title: 'Implement OpenTelemetry distributed tracing across agent collective', status: 'pending', source: 'Insight-3' },
      { id: 'S10-T4', title: 'Create agent decision chain trace viewer in governance dashboard', status: 'pending', source: 'Insight-3' },
      { id: 'S10-T5', title: 'Implement quorum rules for governance voting (min 50% cell participation)', status: 'pending', source: 'Insight-4' },
      { id: 'S10-T6', title: 'Memory health monitoring fixed — V8 heap limit 512MB, absolute thresholds (not percentage), Railway Pro Plan 32GB available. False-positive degraded status resolved (74MB/512MB = 14.5% healthy)', status: 'completed', assignee: 'Manus', source: 'Railway-Log-Analysis' },
      { id: 'S10-T7', title: 'Reduce memory monitor log verbosity — interval 60s→300s, CRITICAL cooldown 15min, WARNING suppression after 3 (commit da496bc, deployed)', status: 'completed', assignee: 'Manus', source: 'Railway-Log-Analysis' },
      { id: 'S10-T8', title: 'Fix HTTP 405 on checkPendingTasks — AgentWorkLoop POST→GET for tRPC query (commit 14b8c5d)', status: 'completed', assignee: 'Manus', source: 'Agent-Audit-v2' },
      { id: 'S10-T9', title: 'Fix event bus topic mismatch — AGENT_TOPIC_ALIASES + resolveAgentTopic() for 5 agents (commit a26e2dc)', status: 'completed', assignee: 'Manus', source: 'Agent-Audit-v2' },
      { id: 'S10-T10', title: 'Fix delegation payload format — delegateToAgents now sends {taskId, title, objective, priority} (commit a26e2dc)', status: 'completed', assignee: 'Manus', source: 'Agent-Audit-v2' },
      { id: 'S10-T11', title: 'UAT: Multi-agent delegation via Maestro — LLM decomposes tasks into 5-phase plans, delegates to EmotionArchitect + StyleArchitect (confirmed via Railway logs)', status: 'completed', assignee: 'Manus', source: 'UAT-Delegation' },
      { id: 'S10-T12', title: 'UAT: Lyricist generates complete Portuguese lyrics — Saudade Digital (2 verses, pre-chorus, chorus, bridge, outro with Kriolu elements)', status: 'completed', assignee: 'Manus', source: 'UAT-Delegation' },
      { id: 'S10-T13', title: 'UAT: StyleArchitect genre analysis functional — output generic (pop/electronic), needs prompt engineering for fusion genres', status: 'completed', assignee: 'Manus', source: 'UAT-Delegation' },
      { id: 'S10-T14', title: 'Known limitation: Maestro only delegates Phase 1 tasks, sequential phase execution not yet implemented', status: 'pending', source: 'UAT-Delegation' },
      { id: 'S10-T15', title: 'Known limitation: DB schema lacks inputData column — task metadata lost between createTask and agent processing', status: 'pending', source: 'UAT-Delegation' },
      { id: 'S10-T16', title: 'Error Log Viewer (/errors) — submit, AI analysis (AEGIS-1), copy buttons, sprint traceability', status: 'completed', assignee: 'Manus', source: 'V0.2.6' },
      { id: 'S10-T17', title: 'Global auto-capture: useErrorCapture hook (window.onerror, unhandledrejection, tRPC errors)', status: 'completed', assignee: 'Manus', source: 'V0.2.6' },
      { id: 'S10-T18', title: 'ErrorBoundary auto-submits React crashes with component stack to error_logs', status: 'completed', assignee: 'Manus', source: 'V0.2.6' },
      { id: 'S10-T19', title: 'Server-side tRPC error capture middleware — logs all procedure errors with path, input, user context', status: 'completed', assignee: 'Manus', source: 'V0.2.6' },
      { id: 'S10-T20', title: 'Fix WebSocket production disconnect — changed path from /ws to /api/ws (Cloudflare proxy only forwards /api/*)', status: 'completed', assignee: 'Manus', source: 'V0.2.6' },
      { id: 'S10-T21', title: 'Error Log Viewer: source type filter (8 types) + date range filter (from/to) + share button per error', status: 'completed', assignee: 'Manus', source: 'V0.2.7' },
      { id: 'S10-T22', title: 'Vitest tests for errorLogs + gapAnalysis endpoints (32 tests, real LLM calls, no mocks)', status: 'completed', assignee: 'Manus', source: 'V0.2.7' },
      { id: 'S10-T23', title: 'tRPC client resilient fetch with exponential backoff retry (502/503/504) — eliminates "Service Unavailable" JSON parse errors', status: 'completed', assignee: 'Manus', source: 'V0.2.8' },
      { id: 'S10-T24', title: 'WS reconnect backoff increased (5s→60s ceiling) — reduces server load when proxy unavailable', status: 'completed', assignee: 'Manus', source: 'V0.2.8' },
      { id: 'S10-T25', title: 'Notification queries: retry:2 + staleTime + reduced polling frequency for production stability', status: 'completed', assignee: 'Manus', source: 'V0.2.8' },
      { id: 'S10-T26', title: 'Replace WebSocket with SSE (Server-Sent Events) for production proxy compatibility — /api/sse endpoint, EventSource client, heartbeat keepalive', status: 'completed', assignee: 'Manus', source: 'V0.2.10' },
      { id: 'S10-T27', title: 'Fix CSP directives for Tone.js — worker-src/child-src blob:, font-src data:/blob:, script-src blob: (eliminates 4 console CSP violations)', status: 'completed', assignee: 'Manus', source: 'V0.2.32' },
      { id: 'S10-TD1', title: 'Mock consistency audit CI tool — verify mock shapes match real module exports on every PR', status: 'pending', assignee: 'Manus', source: 'AUDIT-MOCK-001' },
      { id: 'S10-TD2', title: 'Replace MaestroSquadCoordinator mock in SupervisorPattern.test.ts with real implementation', status: 'pending', assignee: 'Manus', source: 'AUDIT-MOCK-001' },
      { id: 'S10-TD3', title: 'LLM smoke test suite — real API calls with budget cap ($0.50/run) for regression detection', status: 'pending', assignee: 'Manus', source: 'AUDIT-MOCK-001' },
      { id: 'S10-APPROVAL', title: 'Sprint Approval Gate — User review and sign-off', status: 'pending', assignee: 'User (José Moura)' },
    ]
  },
  {
    id: 'S11',
    name: 'IP Protection',
    productLine: 'sona-music',
    focus: 'Provisional Patent Filing with prior art documentation for VORA and NexusAgent innovations',
    gapsResolved: [],
    status: 'planned',
    progress: 0,
    horizon: 'evolution',
    priority: 'medium',
    dependencies: [],
    tasks: [
      { id: 'S11-T1', title: 'Draft Provisional Patent', status: 'pending' },
      { id: 'S11-T2', title: 'File Patent', status: 'pending' },
      { id: 'S11-T3', title: 'Document VORA 8-Dimensional Profiling as prior art', status: 'pending', source: 'Patent-§6.2' },
      { id: 'S11-T4', title: 'Document Multi-Paradigm LLM Routing (NexusAgent) as prior art', status: 'pending', source: 'Patent-§6.2' },
      { id: 'S11-APPROVAL', title: 'Sprint Approval Gate — User review and sign-off', status: 'pending', assignee: 'User (José Moura)' },
    ]
  },
  {
    id: 'S12',
    name: 'Agent Rationalization & Taxonomy',
    productLine: 'sona-music',
    focus: 'Audit 38 agents, enforce canonical 5-cell taxonomy (22→5 migration), deprecate legacy engines, and implement capability changelog',
    gapsResolved: ['DRIFT-8', 'R1', 'R2', 'Insight-5'],
    status: 'planned',
    progress: 0,
    horizon: 'evolution',
    priority: 'critical',
    dependencies: ['S1'],
    tasks: [
      { id: 'S12-T1', title: 'Audit all 38 Realtime Agents for capability overlap', status: 'pending' },
      { id: 'S12-T2', title: 'Consolidate redundant agents (merge duplicates)', status: 'pending' },
      { id: 'S12-T3', title: 'Create IntelligenceCell enum (5 canonical cells) in shared/ package', status: 'pending', source: 'R1' },
      { id: 'S12-T4', title: 'Create migration script: map 22 cell names → 5 canonical cells', status: 'pending', source: 'R1' },
      { id: 'S12-T5', title: 'Modify BaseAutonomousAgent to accept only IntelligenceCell enum', status: 'pending', source: 'R1' },
      { id: 'S12-T6', title: 'Deprecate socraticDialog.ts legacy engine with migration path', status: 'pending', source: 'R2' },
      { id: 'S12-T7', title: 'Implement capability changelog (time-series evolution tracking)', status: 'pending', source: 'Insight-5' },
      { id: 'S12-T8', title: 'Fix heartbeat bridge disconnect — connect agentMailbox.agentHeartbeat tRPC endpoint to HealthCheckManager.recordHeartbeat() + port mismatch fix (localhost:5000→PORT) + agent name normalization (resolveAgentName)', status: 'completed', assignee: 'Manus', source: 'Railway-Log-Analysis' },
      { id: 'S12-TD1', title: 'Standardize agent mock patterns — create shared mock factory for BaseRealtimeAgent, ReasoningMixin, etc. (reduce 18 duplicate mocks)', status: 'pending', assignee: 'Manus', source: 'AUDIT-MOCK-001' },
      { id: 'S12-APPROVAL', title: 'Sprint Approval Gate — User review and sign-off', status: 'pending', assignee: 'User (José Moura)' },
    ]
  },
  {
    id: 'S13',
    name: 'Shared Component Library',
    productLine: 'sona-music',
    focus: 'Extract duplicated UI components into @sona/ui-governance package and establish monorepo structure',
    gapsResolved: ['R4'],
    status: 'planned',
    progress: 0,
    horizon: 'evolution',
    priority: 'medium',
    dependencies: ['S12'],
    tasks: [
      { id: 'S13-T1', title: 'Extract ControlPanel, EvolutionaryLineage, AuditLog into @sona/ui-governance', status: 'pending', source: 'R4' },
      { id: 'S13-T2', title: 'Setup monorepo structure (Turborepo/Nx) for cross-repo dependencies', status: 'pending', source: 'R4' },
      { id: 'S13-T3', title: 'Migrate sona-governance-frontend to consume shared package', status: 'pending', source: 'R4' },
      { id: 'S13-T4', title: 'Migrate sona-sprint-tracker to consume shared package', status: 'pending', source: 'R4' },
      { id: 'S13-APPROVAL', title: 'Sprint Approval Gate — User review and sign-off', status: 'pending', assignee: 'User (José Moura)' },
    ]
  },
  {
    id: 'S14',
    name: 'Cognitive Architecture Enhancement',
    productLine: 'sona-music',
    focus: 'State Prediction/Evaluation modules, PatternDetector for emergent squad detection, and entropy-weighted event routing',
    gapsResolved: ['R5', 'R8', 'R10'],
    status: 'planned',
    progress: 0,
    horizon: 'evolution',
    priority: 'high',
    dependencies: ['S12'],
    tasks: [
      { id: 'S14-T1', title: 'Implement StatePredictor module in AgentOrchestrator (MAP architecture)', status: 'pending', source: 'R5' },
      { id: 'S14-T2', title: 'Implement StateEvaluator module in AgentOrchestrator', status: 'pending', source: 'R5' },
      { id: 'S14-T3', title: 'Create PatternDetector service for emergent squad detection', status: 'pending', source: 'R8' },
      { id: 'S14-T4', title: 'Implement entropy-weighted event routing in AgentEventBus', status: 'pending', source: 'R10' },
      { id: 'S14-T5', title: 'Add topic-based filtering with Shannon relevance scoring', status: 'pending', source: 'R10' },
      { id: 'S14-APPROVAL', title: 'Sprint Approval Gate — User review and sign-off', status: 'pending', assignee: 'User (José Moura)' },
    ]
  },
  {
    id: 'S15',
    name: 'Evolutionary Fitness & Governance',
    productLine: 'sona-music',
    focus: 'Explicit fitness functions for EvolutionChamber, VCG mechanism for truthful agent reporting, and governance quorum enforcement',
    gapsResolved: ['R9', 'Insight-4', '§4.8'],
    status: 'planned',
    progress: 0,
    horizon: 'evolution',
    priority: 'medium',
    dependencies: ['S12', 'S14'],
    tasks: [
      { id: 'S15-T1', title: 'Define FitnessFunction interface (5 metrics: completion, satisfaction, latency, collaboration, error rate)', status: 'pending', source: 'R9' },
      { id: 'S15-T2', title: 'Wire FitnessFunction into EvolutionChamberAgent', status: 'pending', source: 'R9' },
      { id: 'S15-T3', title: 'Implement VCG mechanism for truthful agent confidence reporting', status: 'pending', source: '§4.8' },
      { id: 'S15-T4', title: 'Add quorum rules to ConflictResolution schema (min 50% cell participation)', status: 'pending', source: 'Insight-4' },
      { id: 'S15-T5', title: 'Create fitness dashboard in governance frontend', status: 'pending', source: 'R9' },
      { id: 'S15-APPROVAL', title: 'Sprint Approval Gate — User review and sign-off', status: 'pending', assignee: 'User (José Moura)' },
    ]
  },
  {
    id: 'S16',
    name: 'Autopoietic Self-Governance',
    productLine: 'sona-music',
    focus: 'Close the autopoietic loop: health-triggered organizational restructuring, SharedOntology update protocol, and second-order observation',
    gapsResolved: ['§4.3', '§4.6'],
    status: 'planned',
    progress: 0,
    horizon: 'evolution',
    priority: 'medium',
    dependencies: ['S14', 'S15'],
    tasks: [
      { id: 'S16-T1', title: 'Implement autonomous organizational restructuring proposals (cell merge/split/create)', status: 'pending', source: '§4.3' },
      { id: 'S16-T2', title: 'Create SharedOntology update protocol (formal CRUD for collective vocabulary)', status: 'pending', source: '§4.6' },
      { id: 'S16-T3', title: 'Implement health-triggered governance proposals (degradation → restructure)', status: 'pending', source: '§4.3' },
      { id: 'S16-T4', title: 'Build second-order observation dashboard (health metrics → autonomous action loop)', status: 'pending', source: '§4.3' },
      { id: 'S16-APPROVAL', title: 'Sprint Approval Gate — User review and sign-off', status: 'pending', assignee: 'User (José Moura)' },
    ]
  },

  // ═══════════════════════════════════════════════════════
  // SONA TRACKER PRODUCT LINE (ST1–ST4)
  // ═══════════════════════════════════════════════════════
  {
    id: 'ST1',
    name: 'Tracker Core & AI Engine',
    productLine: 'sona-tracker',
    focus: 'Enhance the SONA Sprint Tracker with smarter AI analysis, improved prompt engineering for MoSCoW generation, and real-time SSoT synchronization',
    gapsResolved: ['TRACKER-1'],
    status: 'active',
    startDate: '2026-02-13',
    progress: 84,
    horizon: 'stabilization',
    priority: 'critical',
    tasks: [
      { id: 'ST1-T1', title: 'AI MoSCoW Generator with roadmap-aware context injection', status: 'completed', assignee: 'Manus' },
      { id: 'ST1-T2', title: 'Custom Prompt Analyzer with deep architecture analysis', status: 'completed', assignee: 'Manus' },
      { id: 'ST1-T3', title: 'AI Refinement Engine for anti-drift alignment', status: 'completed', assignee: 'Manus' },
      { id: 'ST1-T4', title: 'Approval workflow for AI-generated bucket list items', status: 'completed', assignee: 'Manus' },
      { id: 'ST1-T5', title: 'Version snapshot system with immutable state capture', status: 'completed', assignee: 'Manus' },
      { id: 'ST1-T6', title: 'Side-by-side version comparison with diff visualization', status: 'completed', assignee: 'Manus' },
      { id: 'ST1-T7', title: 'AI Sprint Rebalancing Engine with workload heatmap', status: 'completed', assignee: 'Manus' },
      { id: 'ST1-T8', title: 'Apply Rebalancing Suggestions — auto-move tasks between sprints', status: 'pending', assignee: 'Manus' },
      { id: 'ST1-T9', title: 'Cross-action Dependency Resolver with conflict detection', status: 'pending', assignee: 'Manus' },
      { id: 'ST1-T10', title: 'Product Line Separation — dual-track filtering and navigation', status: 'in-progress', assignee: 'Manus' },
      { id: 'ST1-T11', title: 'Hamburger menu as default navigation (all screen sizes)', status: 'completed', assignee: 'Manus', source: 'V0.2.3' },
      { id: 'ST1-T12', title: 'AI Insights error state with retry button', status: 'completed', assignee: 'Manus', source: 'V0.2.3' },
      { id: 'ST1-T13', title: 'Persistent AppLayout with header (branding, WS, notifications, user) across all routes', status: 'completed', assignee: 'Manus', source: 'V0.2.5' },
      { id: 'ST1-T14', title: 'PageHeader component — reusable sub-header with back arrow, title, badge', status: 'completed', assignee: 'Manus', source: 'V0.2.5' },
      { id: 'ST1-T15', title: 'Remove duplicate headers from 17 pages + duplicate footers from 7 pages', status: 'completed', assignee: 'Manus', source: 'V0.2.5' },
      { id: 'ST1-T16', title: 'Fallback system: getFullSprintData() returns isFallback when DB empty + amber banner + Seed DB button', status: 'completed', assignee: 'Manus', source: 'V0.2.5' },
      { id: 'ST1-T17', title: 'Fix Rebalancing page: useMemo dependency, task counts, Analyze & Rebalance button', status: 'completed', assignee: 'Manus', source: 'V0.2.6' },
      { id: 'ST1-T18', title: 'AI Engine proxy timeout fix — resilientFetch with retry + exponential backoff for 502/503/504', status: 'completed', assignee: 'Manus', source: 'V0.2.12' },
      { id: 'ST1-T19', title: 'DB-backed async job queue for LLM operations — persistent MySQL jobs table, survives server restarts', status: 'completed', assignee: 'Manus', source: 'V0.2.14' },
      { id: 'ST1-T20', title: 'Version badge and changelog auto-update system — VersionChangelog component with release history', status: 'completed', assignee: 'Manus', source: 'V0.2.13' },
      { id: 'ST1-T21', title: 'Unified SSE connection — SseProvider context replaces 2 competing EventSource instances', status: 'completed', assignee: 'Manus', source: 'V0.2.18' },
      { id: 'ST1-T22', title: 'SSE heartbeat 10s + retry:5000 directive + progressive reconnection with exponential backoff', status: 'completed', assignee: 'Manus', source: 'V0.2.18' },
      { id: 'ST1-T23', title: 'DB Job Queue: 120s hard timeout + stale job recovery + SSE broadcast on completion', status: 'completed', assignee: 'Manus', source: 'V0.2.18' },
      { id: 'ST1-T24', title: 'Error capture filter: skip transient proxy errors (503, network) to prevent log flooding', status: 'completed', assignee: 'Manus', source: 'V0.2.18' },
      { id: 'ST1-T25', title: 'useAsyncJob: SSE event listener for instant results + 150s max poll + elapsed time display', status: 'completed', assignee: 'Manus', source: 'V0.2.18' },
      { id: 'ST1-T26', title: 'Brain/Wand button z-index overlap fix — buttons repositioned above percentage indicator with spacer', status: 'completed', assignee: 'Manus', source: 'V0.2.28' },
      { id: 'ST1-T27', title: 'Mermaid diagram rendering in Sprint Prompt Generator (Wand) — MermaidDiagram component + LLM instructions', status: 'completed', assignee: 'Manus', source: 'V0.2.28' },
      { id: 'ST1-T28', title: 'KPI macro panels layout fix — Sprint Overview, Velocity, Drift Alert moved to dedicated analytics row', status: 'completed', assignee: 'Manus', source: 'V0.2.28' },
      { id: 'ST1-T29', title: 'Version badge auto-update V0.2.29 + changelog entries for V0.2.27/28/29', status: 'completed', assignee: 'Manus', source: 'V0.2.29' },
      { id: 'ST1-T30', title: 'Responsive grid layout — auto-fit eliminates white space gaps between sprint cards', status: 'completed', assignee: 'Manus', source: 'V0.2.29' },
      { id: 'ST1-APPROVAL', title: 'Sprint Approval Gate — User review and sign-off', status: 'pending', assignee: 'User (José Moura)' },
    ]
  },
  {
    id: 'ST2',
    name: 'Governance RFC & Document Intelligence',
    productLine: 'sona-tracker',
    focus: 'Auto-generate formal RFC documents from AI analysis, intelligent document linking, and version-aware document management',
    gapsResolved: ['TRACKER-2'],
    status: 'planned',
    progress: 0,
    horizon: 'consolidation',
    priority: 'high',
    dependencies: ['ST1'],
    tasks: [
      { id: 'ST2-T1', title: 'RFC template engine with structured sections (Abstract, Motivation, Spec, Rationale)', status: 'pending', assignee: 'Manus' },
      { id: 'ST2-T2', title: 'Auto-generate RFCs from Priority Action analysis results', status: 'pending', assignee: 'Manus' },
      { id: 'ST2-T3', title: 'RFC versioning — update existing RFC when re-analyzed', status: 'pending', assignee: 'Manus' },
      { id: 'ST2-T4', title: 'Document-to-Sprint linking with bidirectional references', status: 'pending', assignee: 'Manus' },
      { id: 'ST2-T5', title: 'AI-powered document summarization for quick review', status: 'pending', assignee: 'Manus' },
      { id: 'ST2-T6', title: 'Export to RFC button on action items — generate formal documents from bucket list and objectives', status: 'in-progress', assignee: 'Manus', source: 'Follow-up V0.1.6' },
      { id: 'ST2-T7', title: 'Version Gap Analysis (/gap-analysis) — 5-dimension AI analysis with score rings and Manus prompts', status: 'completed', assignee: 'Manus', source: 'V0.2.6' },
      { id: 'ST2-T8', title: 'Share/Copy buttons per prompt in Gap Analysis — Web Share API + clipboard fallback', status: 'completed', assignee: 'Manus', source: 'V0.2.7' },
      { id: 'ST2-T9', title: 'Rich Document Content Generation — LLM-powered full markdown with Mermaid diagrams, tables, and multi-section analysis (fixes empty document bug)', status: 'in-progress', assignee: 'Manus', source: 'V0.2.49' },
      { id: 'ST2-APPROVAL', title: 'Sprint Approval Gate — User review and sign-off', status: 'pending', assignee: 'User (José Moura)' },
    ]
  },
  {
    id: 'ST3',
    name: 'Analytics & Predictive Intelligence',
    productLine: 'sona-tracker',
    focus: 'Sprint velocity analytics, burndown projections, drift prediction model, and team performance dashboards',
    gapsResolved: ['TRACKER-3'],
    status: 'planned',
    progress: 0,
    horizon: 'consolidation',
    priority: 'medium',
    dependencies: ['ST1'],
    tasks: [
      { id: 'ST3-T1', title: 'Sprint velocity calculator with historical trend analysis', status: 'pending', assignee: 'Manus' },
      { id: 'ST3-T2', title: 'Burndown chart with AI-powered completion date prediction', status: 'pending', assignee: 'Manus' },
      { id: 'ST3-T3', title: 'Drift prediction model — early warning system for scope creep', status: 'pending', assignee: 'Manus' },
      { id: 'ST3-T4', title: 'Cross-sprint dependency impact analysis visualization', status: 'pending', assignee: 'Manus' },
      { id: 'ST3-T5', title: 'AI-generated weekly progress report with insights', status: 'pending', assignee: 'Manus' },
      { id: 'ST3-T6', title: 'Enhanced Dependency Analysis module — identify conflicts between planned objectives', status: 'in-progress', assignee: 'Manus', source: 'Follow-up V0.1.6' },
      { id: 'ST3-APPROVAL', title: 'Sprint Approval Gate — User review and sign-off', status: 'pending', assignee: 'User (José Moura)' },
    ]
  },
  {
    id: 'ST4',
    name: 'Collaboration & Notifications',
    productLine: 'sona-tracker',
    focus: 'Real-time notifications for drift detection, stale items, and sprint events. GitHub commit sync with detailed changelog per version',
    gapsResolved: ['TRACKER-4'],
    status: 'completed',
    startDate: '2026-02-14',
    endDate: '2026-02-16',
    progress: 100,
    horizon: 'evolution',
    priority: 'medium',
    dependencies: ['ST2', 'ST3'],
    tasks: [
      { id: 'ST4-T1', title: 'WebSocket broadcastNotification() for comment & task events', status: 'completed', assignee: 'Manus', source: 'V0.2.2' },
      { id: 'ST4-T2', title: 'useRealtimeNotifications hook with toast + tRPC invalidation', status: 'completed', assignee: 'Manus', source: 'V0.2.2' },
      { id: 'ST4-T3', title: 'NotificationBell component with unread badge and dropdown', status: 'completed', assignee: 'Manus', source: 'V0.2.2' },
      { id: 'ST4-T4', title: 'Activity dashboard (/activity) with unified timeline', status: 'completed', assignee: 'Manus', source: 'V0.2.2' },
      { id: 'ST4-T5', title: 'WebSocket connection status indicator (WsStatusIndicator)', status: 'completed', assignee: 'Manus', source: 'V0.2.3' },
      { id: 'ST4-T6', title: 'Stale bucket list item alerts with auto-escalation', status: 'completed', assignee: 'Manus', source: 'V0.2.46' },
      { id: 'ST4-T7', title: 'GitHub commit sync with version-linked changelog', status: 'completed', assignee: 'Manus', source: 'V0.2.4' },
      { id: 'ST4-T8', title: 'Notification persistence in DB (survive page reloads)', status: 'completed', assignee: 'Manus', source: 'V0.2.4' },
      { id: 'ST4-T9', title: 'Export roadmap state to Markdown/PDF for stakeholder sharing', status: 'completed', assignee: 'Manus', source: 'V0.2.46' },
      { id: 'ST4-T10', title: 'Deployment History section — Railway commits, build status, and deploy timeline via API', status: 'completed', assignee: 'Manus', source: 'V0.2.46' },
      { id: 'ST4-T11', title: 'GitHub Sprint Sync — export 20 sprints as milestones + 136 tasks as issues to bondrider/sonamusic and sona-governance-frontend', status: 'completed', assignee: 'Manus', source: 'V0.2.15' },
      { id: 'ST4-T12', title: 'GitHub Webhook — auto-update task status from issue close/reopen events with HMAC SHA-256 verification', status: 'completed', assignee: 'Manus', source: 'V0.2.16' },
      { id: 'ST4-T14', title: 'GitHub Push-to-Task — parse commit messages for Closes/Fixes/Resolves [S1-T1] patterns to auto-complete tasks', status: 'completed', assignee: 'Manus', source: 'V0.2.28' },
      { id: 'ST4-T13', title: 'SSE connection resilience — progressive backoff (3s→30s), job-completed event dispatch', status: 'completed', assignee: 'Manus', source: 'V0.2.12' },
      { id: 'ST4-APPROVAL', title: 'Sprint Approval Gate — User review and sign-off', status: 'completed', assignee: 'Manus', source: 'V0.2.46' },
    ]
  },
];

// ═══════════════════════════════════════════════════════
// SSOT METRICS & UTILITIES
// ═══════════════════════════════════════════════════════

export function getSprintsByHorizon(horizon: SprintHorizon, productLine?: ProductLine): Sprint[] {
  return sprints.filter(s => s.horizon === horizon && (!productLine || s.productLine === productLine));
}

export function getSprintsByProductLine(productLine: ProductLine): Sprint[] {
  return sprints.filter(s => s.productLine === productLine);
}

export function getSprintDependencies(sprintId: string): Sprint[] {
  const sprint = sprints.find(s => s.id === sprintId);
  if (!sprint?.dependencies) return [];
  return sprints.filter(s => sprint.dependencies!.includes(s.id));
}

export function getCriticalPath(): Sprint[] {
  return sprints.filter(s => s.priority === 'critical');
}

export function getTotalMetrics(productLine?: ProductLine) {
  const filtered = productLine ? sprints.filter(s => s.productLine === productLine) : sprints;
  const totalTasks = filtered.reduce((acc, s) => acc + s.tasks.length, 0);
  const completedTasks = filtered.reduce((acc, s) => acc + s.tasks.filter(t => t.status === 'completed').length, 0);
  const newTasks = filtered.reduce((acc, s) => acc + s.tasks.filter(t => t.source).length, 0);
  const blockedTasks = filtered.reduce((acc, s) => acc + s.tasks.filter(t => t.status === 'blocked').length, 0);

  return {
    totalSprints: filtered.length,
    totalTasks,
    completedTasks,
    newTasks,
    blockedTasks,
    overallProgress: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
    horizonBreakdown: {
      stabilization: getSprintsByHorizon('stabilization', productLine).length,
      consolidation: getSprintsByHorizon('consolidation', productLine).length,
      evolution: getSprintsByHorizon('evolution', productLine).length,
    },
    productLineBreakdown: {
      'sona-music': sprints.filter(s => s.productLine === 'sona-music').length,
      'sona-tracker': sprints.filter(s => s.productLine === 'sona-tracker').length,
    }
  };
}
