export type TaskStatus = 'pending' | 'in-progress' | 'completed' | 'blocked';

export interface Task {
  id: string;
  title: string;
  status: TaskStatus;
  assignee?: string; // Agent or Human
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
}

export const sprints: Sprint[] = [
  {
    id: 'S1',
    name: 'Intent Engine v2',
    focus: 'Fix the broken intent engine (Theme, Energy, Language)',
    gapsResolved: ['DRIFT-3', 'DRIFT-7'],
    status: 'active',
    startDate: '2026-02-12',
    endDate: '2026-02-26',
    progress: 15,
    tasks: [
      { id: 'S1-T1', title: 'Deprecate prismaUnifiedIntentEngine.ts', status: 'completed', assignee: 'Manus' },
      { id: 'S1-T2', title: 'Create new IntentEngineAgentRealtime', status: 'in-progress', assignee: 'Manus' },
      { id: 'S1-T3', title: 'Integrate IntentEngine with Nexus.ai for model-agnostic extraction', status: 'pending', assignee: 'Manus' },
      { id: 'S1-T4', title: 'Integrate IntentEngineAgentRealtime with CreationFlowAgent', status: 'pending', assignee: 'Manus' },
      { id: 'S1-T5', title: 'Write 10 UAT scenarios for extraction accuracy', status: 'pending', assignee: 'QA Bot' },
    ]
  },
  {
    id: 'S2',
    name: 'VORA Foundation',
    focus: 'Integrate VORA into the SONA Collective',
    gapsResolved: ['DRIFT-4', 'G1', 'G3', 'G9'],
    status: 'planned',
    progress: 0,
    tasks: [
      { id: 'S2-T1', title: 'Create VoraAgentRealtime', status: 'pending' },
      { id: 'S2-T2', title: 'Create UnifiedVoraService', status: 'pending' },
      { id: 'S2-T3', title: 'Define 5 VORA-specific AgentEventBus topics', status: 'pending' },
    ]
  },
  {
    id: 'S3',
    name: 'VORA Integration',
    focus: 'Integrate VORA with squads, emotional arc, and persistence',
    gapsResolved: ['G2', 'G4', 'G6', 'G7'],
    status: 'planned',
    progress: 0,
    tasks: [
      { id: 'S3-T1', title: 'Add VoraAgentRealtime to PRISMA_HIC_CREATION squad', status: 'pending' },
      { id: 'S3-T2', title: 'Bridge EmotionArchitectAgent output to VoraAgentRealtime', status: 'pending' },
      { id: 'S3-T3', title: 'Implement voraCompatibility logic', status: 'pending' },
      { id: 'S3-T4', title: 'Implement VORA customization persistence', status: 'pending' },
    ]
  },
  {
    id: 'S4',
    name: 'VORA Experience',
    focus: 'VoraPlugin for prismaCHAT and User Vora\'s',
    gapsResolved: ['G5', 'G8'],
    status: 'planned',
    progress: 0,
    tasks: [
      { id: 'S4-T1', title: 'Create VoraPlugin for prismaCHAT', status: 'pending' },
      { id: 'S4-T2', title: 'Integrate VORA into Socratic flow', status: 'pending' },
      { id: 'S4-T3', title: 'Implement User Vora\'s (custom voice personas)', status: 'pending' },
    ]
  },
  {
    id: 'S5',
    name: 'Emotional Arc UI',
    focus: 'EmotionalArcPlugin for prismaCHAT',
    gapsResolved: ['DRIFT-3'],
    status: 'planned',
    progress: 0,
    tasks: [
      { id: 'S5-T1', title: 'Create EmotionalArcPlugin for prismaCHAT', status: 'pending' },
      { id: 'S5-T2', title: 'Enhance EmotionArchitectAgentRealtime to publish arc updates', status: 'pending' },
      { id: 'S5-T3', title: 'Integrate with Socratic flow as a non-linear principle', status: 'pending' },
    ]
  },
  {
    id: 'S6',
    name: 'User Profile & PIE',
    focus: 'Proactive Intent Engine + User Profile Agent',
    gapsResolved: ['DRIFT-3'],
    status: 'planned',
    progress: 0,
    tasks: [
      { id: 'S6-T1', title: 'Create UserProfileAgentRealtime', status: 'pending' },
      { id: 'S6-T2', title: 'Create ProactiveIntentAgentRealtime', status: 'pending' },
      { id: 'S6-T3', title: 'Implement cold-start and warm-start recommendation logic', status: 'pending' },
      { id: 'S6-T4', title: 'Create ProactiveCreativeSquad template', status: 'pending' },
    ]
  },
  {
    id: 'S7',
    name: 'Pro Musician UI',
    focus: 'Stakeholder-specific interface for professional musicians',
    gapsResolved: [],
    status: 'planned',
    progress: 0,
    tasks: [
      { id: 'S7-T1', title: 'Design Pro Musician Dashboard', status: 'pending' },
      { id: 'S7-T2', title: 'Implement BPM, Key, and Chord controls', status: 'pending' },
    ]
  },
  {
    id: 'S8',
    name: 'SONA API: Core',
    focus: 'API Gateway + Authentication + Core Endpoints',
    gapsResolved: [],
    status: 'planned',
    progress: 0,
    tasks: [
      { id: 'S8-T1', title: 'Setup API Gateway', status: 'pending' },
      { id: 'S8-T2', title: 'Implement Authentication', status: 'pending' },
    ]
  },
  {
    id: 'S9',
    name: 'SONA API: DevEx',
    focus: 'Developer Portal, SDK, Documentation',
    gapsResolved: [],
    status: 'planned',
    progress: 0,
    tasks: [
      { id: 'S9-T1', title: 'Build Developer Portal', status: 'pending' },
      { id: 'S9-T2', title: 'Release SDK v1', status: 'pending' },
    ]
  },
  {
    id: 'S10',
    name: 'Quality & Hardening',
    focus: 'Full UAT, performance testing, security audit',
    gapsResolved: [],
    status: 'planned',
    progress: 0,
    tasks: [
      { id: 'S10-T1', title: 'Execute Full UAT Suite', status: 'pending' },
      { id: 'S10-T2', title: 'Perform Security Audit', status: 'pending' },
    ]
  },
  {
    id: 'S11',
    name: 'IP Protection',
    focus: 'Provisional Patent Filing',
    gapsResolved: [],
    status: 'planned',
    progress: 0,
    tasks: [
      { id: 'S11-T1', title: 'Draft Provisional Patent', status: 'pending' },
      { id: 'S11-T2', title: 'File Patent', status: 'pending' },
    ]
  },
  {
    id: 'S12',
    name: 'Agent Rationalization',
    focus: 'Audit and consolidate the 30+ Realtime agents',
    gapsResolved: ['DRIFT-8'],
    status: 'planned',
    progress: 0,
    tasks: [
      { id: 'S12-T1', title: 'Audit all Realtime Agents', status: 'pending' },
      { id: 'S12-T2', title: 'Consolidate redundant agents', status: 'pending' },
    ]
  }
];
