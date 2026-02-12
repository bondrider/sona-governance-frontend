export type TaskStatus = 'pending' | 'in-progress' | 'completed' | 'blocked';

export type SprintHorizon = 'stabilization' | 'consolidation' | 'evolution';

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
}

export const sprints: Sprint[] = [
  // ═══════════════════════════════════════════════════════
  // HORIZON 1: IMMEDIATE STABILIZATION (S1–S3)
  // ═══════════════════════════════════════════════════════
  {
    id: 'S1',
    name: 'Intent Engine v2',
    focus: 'Unify the 3 parallel Intent Engines into a single canonical implementation with model-agnostic extraction via Nexus.ai',
    gapsResolved: ['DRIFT-3', 'DRIFT-7', 'R3'],
    status: 'active',
    startDate: '2026-02-12',
    endDate: '2026-03-05',
    progress: 12,
    horizon: 'stabilization',
    priority: 'critical',
    tasks: [
      { id: 'S1-T1', title: 'Deprecate prismaUnifiedIntentEngine.ts', status: 'completed', assignee: 'Manus' },
      { id: 'S1-T2', title: 'Create new IntentEngineAgentRealtime', status: 'in-progress', assignee: 'Manus' },
      { id: 'S1-T3', title: 'Integrate IntentEngine with Nexus.ai for model-agnostic extraction', status: 'pending', assignee: 'Manus' },
      { id: 'S1-T4', title: 'Integrate IntentEngineAgentRealtime with CreationFlowAgent', status: 'pending', assignee: 'Manus' },
      { id: 'S1-T5', title: 'Write 10 UAT scenarios for extraction accuracy', status: 'pending', assignee: 'QA Bot' },
      { id: 'S1-T6', title: 'Create IIntentEngine unified interface (TypeScript contract)', status: 'pending', assignee: 'Manus', source: 'R3' },
      { id: 'S1-T7', title: 'Migrate all prismaUnifiedIntentEngine callers to unified interface', status: 'pending', assignee: 'Manus', source: 'R3' },
      { id: 'S1-T8', title: 'Deprecate intentEngineDKIBridge — merge logic into unified engine', status: 'pending', assignee: 'Manus', source: 'R3' },
    ]
  },
  {
    id: 'S2',
    name: 'VORA Foundation',
    focus: 'Integrate VORA into the SONA Collective as a first-class agent with dedicated EventBus topics',
    gapsResolved: ['DRIFT-4', 'G1', 'G3', 'G9'],
    status: 'planned',
    progress: 0,
    horizon: 'stabilization',
    priority: 'high',
    dependencies: ['S1'],
    tasks: [
      { id: 'S2-T1', title: 'Create VoraAgentRealtime', status: 'pending' },
      { id: 'S2-T2', title: 'Create UnifiedVoraService', status: 'pending' },
      { id: 'S2-T3', title: 'Define 5 VORA-specific AgentEventBus topics', status: 'pending' },
    ]
  },
  {
    id: 'S3',
    name: 'VORA Integration',
    focus: 'Integrate VORA with squads, emotional arc, and persistence layer',
    gapsResolved: ['G2', 'G4', 'G6', 'G7'],
    status: 'planned',
    progress: 0,
    horizon: 'stabilization',
    priority: 'high',
    dependencies: ['S2'],
    tasks: [
      { id: 'S3-T1', title: 'Add VoraAgentRealtime to PRISMA_HIC_CREATION squad', status: 'pending' },
      { id: 'S3-T2', title: 'Bridge EmotionArchitectAgent output to VoraAgentRealtime', status: 'pending' },
      { id: 'S3-T3', title: 'Implement voraCompatibility logic', status: 'pending' },
      { id: 'S3-T4', title: 'Implement VORA customization persistence', status: 'pending' },
    ]
  },

  // ═══════════════════════════════════════════════════════
  // HORIZON 2: ARCHITECTURAL CONSOLIDATION (S4–S8)
  // ═══════════════════════════════════════════════════════
  {
    id: 'S4',
    name: 'VORA Experience + PNL',
    focus: 'VoraPlugin for prismaCHAT, User Voras, and PNL Modality Detection integration into prompt assembly',
    gapsResolved: ['G5', 'G8', 'R6'],
    status: 'planned',
    progress: 0,
    horizon: 'consolidation',
    priority: 'high',
    dependencies: ['S3'],
    tasks: [
      { id: 'S4-T1', title: 'Create VoraPlugin for prismaCHAT', status: 'pending' },
      { id: 'S4-T2', title: 'Integrate VORA into Socratic flow', status: 'pending' },
      { id: 'S4-T3', title: 'Implement User Vora\'s (custom voice personas)', status: 'pending' },
      { id: 'S4-T4', title: 'Integrate pnlModalityDetector output into dynamicPromptAssembler', status: 'pending', source: 'R6' },
      { id: 'S4-T5', title: 'Adapt Socratic prompts per user modality (visual/auditory/kinesthetic)', status: 'pending', source: 'R6' },
    ]
  },
  {
    id: 'S5',
    name: 'Emotional Intelligence Module',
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
    ]
  },
  {
    id: 'S6',
    name: 'User Profile, PIE & Agent Memory',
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
      { id: 'S6-T6', title: 'Connect UserProfileAgent to episodic memory for warm-start personalization', status: 'pending', source: 'Insight-1' },
    ]
  },
  {
    id: 'S7',
    name: 'Pro Musician UI',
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
    ]
  },
  {
    id: 'S8',
    name: 'SONA API: Core + Contracts',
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
    ]
  },

  // ═══════════════════════════════════════════════════════
  // HORIZON 3: EVOLUTIONARY ADVANCEMENT (S9–S16)
  // ═══════════════════════════════════════════════════════
  {
    id: 'S9',
    name: 'SONA API: DevEx',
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
    ]
  },
  {
    id: 'S10',
    name: 'Quality, Observability & Hardening',
    focus: 'Full UAT, OpenTelemetry distributed tracing, security audit, and governance quorum rules',
    gapsResolved: ['Insight-3', 'Insight-4'],
    status: 'planned',
    progress: 0,
    horizon: 'evolution',
    priority: 'high',
    dependencies: ['S8'],
    tasks: [
      { id: 'S10-T1', title: 'Execute Full UAT Suite', status: 'pending' },
      { id: 'S10-T2', title: 'Perform Security Audit', status: 'pending' },
      { id: 'S10-T3', title: 'Implement OpenTelemetry distributed tracing across agent collective', status: 'pending', source: 'Insight-3' },
      { id: 'S10-T4', title: 'Create agent decision chain trace viewer in governance dashboard', status: 'pending', source: 'Insight-3' },
      { id: 'S10-T5', title: 'Implement quorum rules for governance voting (min 50% cell participation)', status: 'pending', source: 'Insight-4' },
    ]
  },
  {
    id: 'S11',
    name: 'IP Protection',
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
    ]
  },
  {
    id: 'S12',
    name: 'Agent Rationalization & Taxonomy',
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
    ]
  },
  {
    id: 'S13',
    name: 'Shared Component Library',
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
    ]
  },
  {
    id: 'S14',
    name: 'Cognitive Architecture Enhancement',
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
    ]
  },
  {
    id: 'S15',
    name: 'Evolutionary Fitness & Governance',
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
    ]
  },
  {
    id: 'S16',
    name: 'Autopoietic Self-Governance',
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
    ]
  },
];

// ═══════════════════════════════════════════════════════
// SSOT METRICS & UTILITIES
// ═══════════════════════════════════════════════════════

export function getSprintsByHorizon(horizon: SprintHorizon): Sprint[] {
  return sprints.filter(s => s.horizon === horizon);
}

export function getSprintDependencies(sprintId: string): Sprint[] {
  const sprint = sprints.find(s => s.id === sprintId);
  if (!sprint?.dependencies) return [];
  return sprints.filter(s => sprint.dependencies!.includes(s.id));
}

export function getCriticalPath(): Sprint[] {
  return sprints.filter(s => s.priority === 'critical');
}

export function getTotalMetrics() {
  const totalTasks = sprints.reduce((acc, s) => acc + s.tasks.length, 0);
  const completedTasks = sprints.reduce((acc, s) => acc + s.tasks.filter(t => t.status === 'completed').length, 0);
  const newTasks = sprints.reduce((acc, s) => acc + s.tasks.filter(t => t.source).length, 0);
  const blockedTasks = sprints.reduce((acc, s) => acc + s.tasks.filter(t => t.status === 'blocked').length, 0);

  return {
    totalSprints: sprints.length,
    totalTasks,
    completedTasks,
    newTasks,
    blockedTasks,
    overallProgress: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
    horizonBreakdown: {
      stabilization: getSprintsByHorizon('stabilization').length,
      consolidation: getSprintsByHorizon('consolidation').length,
      evolution: getSprintsByHorizon('evolution').length,
    }
  };
}
