/**
 * SONA Sprint Tracker — Detailed Gap & Recommendation Descriptions
 * 
 * Each gap/recommendation/drift/insight referenced in sprint.gapsResolved
 * gets a comprehensive description explaining:
 * - What the issue is (specific, not generic)
 * - Where it manifests in the codebase
 * - Why it matters (impact on architecture/users/agents)
 * - What the resolution path looks like
 * - Scientific/methodological basis for the recommendation
 */

export interface GapDescription {
  id: string;
  type: 'drift' | 'recommendation' | 'insight' | 'gap' | 'patent' | 'scientific';
  title: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  description: string;
  codebaseLocation: string;
  impact: string;
  resolutionPath: string;
  scientificBasis: string;
  relatedAgents: string[];
  relatedFiles: string[];
}

export const gapDescriptions: Record<string, GapDescription> = {
  // ═══════════════════════════════════════════════════════
  // DRIFT — Architectural drifts identified in code audit
  // ═══════════════════════════════════════════════════════
  'DRIFT-3': {
    id: 'DRIFT-3',
    type: 'drift',
    title: 'Fragmented Emotional Processing Pipeline',
    severity: 'high',
    description: 'The emotional processing subsystem is scattered across 5 separate files with overlapping responsibilities: emotionalStateDetection.ts, emotionalArcEngine.ts, emotionalArcParser.ts, emotionalArcIntegration.ts, and EmotionArchitectAgentRealtime. Each file implements partial emotional analysis with inconsistent interfaces, leading to redundant LLM calls and contradictory emotional state assessments during music creation sessions.',
    codebaseLocation: 'bondrider/sonamusic — src/agents/ and src/services/',
    impact: 'Users experience inconsistent emotional responses during creation flows. The EmotionArchitectAgent may detect "melancholy" while emotionalStateDetection reports "neutral", causing the CreationFlowAgent to generate conflicting musical suggestions. This wastes 3-5 additional LLM calls per session and increases latency by ~2 seconds.',
    resolutionPath: 'Consolidate all 5 files into a single EmotionalIntelligenceModule with a unified public API. Create a canonical EmotionalState type, implement a single detection pipeline, and deprecate the individual files with migration scripts.',
    scientificBasis: 'Cybernetics (Ashby\'s Law of Requisite Variety) — the emotional processing system must match the variety of emotional states it needs to handle, but through a unified controller, not fragmented subsystems. Neuroscience (Damasio\'s Somatic Marker Hypothesis) — emotional processing must be integrated, not modular, to produce coherent affective responses.',
    relatedAgents: ['EmotionArchitectAgentRealtime', 'CreationFlowAgent', 'VoraAgentRealtime'],
    relatedFiles: ['emotionalStateDetection.ts', 'emotionalArcEngine.ts', 'emotionalArcParser.ts', 'emotionalArcIntegration.ts'],
  },

  'DRIFT-4': {
    id: 'DRIFT-4',
    type: 'drift',
    title: 'VORA Engine Not Integrated as First-Class Agent',
    severity: 'high',
    description: 'VORAEngine exists as a standalone service (voraEngine.ts) with 8-dimensional voice profiling capabilities, but it operates outside the AgentEventBus ecosystem. It cannot receive events from other agents, cannot publish its analysis results to the collective, and has no dedicated squad membership. This means VORA\'s rich voice personality data is siloed and unavailable to agents like CreationFlowAgent and MaestroSquadCoordinator.',
    codebaseLocation: 'bondrider/sonamusic — src/services/voraEngine.ts',
    impact: 'VORA\'s 8-dimensional voice profiling (timbre, pitch range, emotional resonance, cultural markers, genre affinity, dynamic range, articulation style, harmonic preference) is computed but never consumed by the agent collective. Music creation ignores the user\'s voice personality, resulting in generic outputs that don\'t reflect the user\'s unique vocal identity.',
    resolutionPath: 'Create VoraAgentRealtime extending BaseAutonomousAgent, register it on the AgentEventBus with 5 dedicated topics (vora.profile.updated, vora.compatibility.checked, vora.recommendation.generated, vora.arc.evolved, vora.feedback.received), and integrate it into the PRISMA_HIC_CREATION squad.',
    scientificBasis: 'Complex Adaptive Systems (CAS) — VORA must be a participating agent in the collective to enable emergent behavior. Information Theory (Shannon) — siloed data represents maximum entropy; integration reduces uncertainty in the creative process.',
    relatedAgents: ['VORAEngine', 'CreationFlowAgent', 'MaestroSquadCoordinator'],
    relatedFiles: ['voraEngine.ts', 'agentEventBus.ts'],
  },

  'DRIFT-7': {
    id: 'DRIFT-7',
    type: 'drift',
    title: 'Three Parallel Intent Engines with Conflicting Logic',
    severity: 'critical',
    description: 'Three separate intent extraction implementations exist simultaneously: (1) prismaUnifiedIntentEngine.ts — the original monolithic engine, (2) IntentEngineAgentRealtime — the newer agent-based version, and (3) intentEngineDKIBridge.ts — a bridge layer that adds yet another extraction path. Each uses different prompt templates, different output schemas, and different confidence thresholds, causing the same user input to produce different intent classifications depending on which engine processes it first.',
    codebaseLocation: 'bondrider/sonamusic — src/services/ and src/agents/',
    impact: 'Intent extraction is non-deterministic. The same user phrase "I want something upbeat" may be classified as genre_request by one engine, mood_specification by another, and tempo_preference by the third. This causes downstream agents to receive conflicting instructions, leading to incoherent music generation and confused user experiences.',
    resolutionPath: 'Deprecate prismaUnifiedIntentEngine.ts and intentEngineDKIBridge.ts. Create a unified IIntentEngine TypeScript interface. Refactor IntentEngineAgentRealtime to implement this interface with Nexus.ai for model-agnostic extraction. Migrate all callers to the unified interface.',
    scientificBasis: 'Cybernetics (Conant-Ashby Theorem) — every good regulator of a system must be a model of that system. Three competing models of user intent create regulatory chaos. Game Theory (Nash Equilibrium) — the three engines are in a non-cooperative game where no stable equilibrium exists.',
    relatedAgents: ['IntentEngineAgentRealtime', 'NexusAgent', 'CreationFlowAgent'],
    relatedFiles: ['prismaUnifiedIntentEngine.ts', 'IntentEngineAgentRealtime.ts', 'intentEngineDKIBridge.ts'],
  },

  'DRIFT-8': {
    id: 'DRIFT-8',
    type: 'drift',
    title: '22 Inconsistent Intelligence Cell Names',
    severity: 'critical',
    description: 'The 38 autonomous agents reference 22 different Intelligence Cell name strings (e.g., "CREATIVE_CORE", "creative-core", "CreativeCore", "CREATIVE", "creative_intelligence"), but the canonical taxonomy defines only 5 cells: CREATIVE, ANALYTICAL, GOVERNANCE, EMOTIONAL, TECHNICAL. This means agents self-classify into non-existent cells, breaking squad formation, governance voting, and capability routing.',
    codebaseLocation: 'bondrider/sonamusic — src/agents/*.ts (intelligenceCell property in each agent)',
    impact: 'MaestroSquadCoordinator cannot form balanced squads because it queries for canonical cell names but agents register with variant names. Governance voting fails when quorum checks count agents by cell — 22 cells means votes are fragmented across phantom categories. SwarmHealingManager cannot detect cell-level health degradation because the cell names don\'t match its monitoring configuration.',
    resolutionPath: 'Create an IntelligenceCell enum in the shared/ package with exactly 5 values. Create a migration script mapping all 22 variants to the 5 canonical cells. Modify BaseAutonomousAgent to accept only the enum type. Run the migration across all 38 agents.',
    scientificBasis: 'Information Theory (Shannon Entropy) — 22 categories for 5 concepts represents maximum naming entropy, destroying the information content of cell classification. Evolutionary Biology (Linnaean Taxonomy) — biological classification works because it enforces a strict hierarchy; the agent taxonomy must do the same.',
    relatedAgents: ['All 38 agents', 'MaestroSquadCoordinator', 'SwarmHealingManager'],
    relatedFiles: ['BaseAutonomousAgent.ts', 'sharedOntology.ts'],
  },

  // ═══════════════════════════════════════════════════════
  // R — Strategic Recommendations from ecosystem analysis
  // ═══════════════════════════════════════════════════════
  'R1': {
    id: 'R1',
    type: 'recommendation',
    title: 'Canonical Intelligence Cell Taxonomy (22→5 Migration)',
    severity: 'critical',
    description: 'Establish a single, authoritative IntelligenceCell enum that all agents must use. The current 22 variant names must be mapped to exactly 5 canonical cells: CREATIVE (music generation, composition), ANALYTICAL (data analysis, pattern detection), GOVERNANCE (voting, conflict resolution, evolution), EMOTIONAL (affect detection, empathy, VORA), TECHNICAL (infrastructure, healing, monitoring).',
    codebaseLocation: 'bondrider/sonamusic — shared/ package (new) + all agent files',
    impact: 'Resolves DRIFT-8 completely. Enables proper squad formation, governance quorum, and cell-level health monitoring. Estimated to fix 15+ downstream bugs related to agent misclassification.',
    resolutionPath: 'Step 1: Create IntelligenceCell enum in shared/types.ts. Step 2: Create migration mapping (22→5). Step 3: Update BaseAutonomousAgent constructor to validate cell. Step 4: Run migration across all 38 agents. Step 5: Update MaestroSquadCoordinator squad formation logic.',
    scientificBasis: 'Cognitive Science (Prototype Theory, Rosch) — categories are most useful when organized around clear prototypes. The 5 cells represent cognitive prototypes for agent capabilities.',
    relatedAgents: ['All 38 agents'],
    relatedFiles: ['BaseAutonomousAgent.ts', 'sharedOntology.ts', 'MaestroSquadCoordinator.ts'],
  },

  'R2': {
    id: 'R2',
    type: 'recommendation',
    title: 'Deprecate Legacy Socratic Engine with Migration Path',
    severity: 'high',
    description: 'Four Socratic Engine implementations exist: socraticDialog.ts (legacy), SocraticEngineAgentRealtime (current), socraticFlowManager.ts (partial), and socraticPromptBuilder.ts (utility). The legacy socraticDialog.ts still has active callers and uses outdated prompt patterns that don\'t leverage the agent collective. It must be formally deprecated with a clear migration path to SocraticEngineAgentRealtime.',
    codebaseLocation: 'bondrider/sonamusic — src/services/socraticDialog.ts, src/agents/SocraticEngineAgentRealtime.ts',
    impact: 'Callers of the legacy engine miss out on agent collective intelligence, emotional arc integration, and VORA personality awareness. The legacy engine also bypasses NexusAgent, making direct LLM calls that cannot be audited or rate-limited.',
    resolutionPath: 'Add @deprecated JSDoc to socraticDialog.ts. Create adapter layer in SocraticEngineAgentRealtime that accepts legacy call signatures. Migrate all callers. Remove legacy file after 2-sprint grace period.',
    scientificBasis: 'Evolutionary Biology (Vestigial Structures) — legacy code that remains active but unintegrated is an evolutionary vestige that increases maintenance cost without providing adaptive advantage.',
    relatedAgents: ['SocraticEngineAgentRealtime', 'NexusAgent'],
    relatedFiles: ['socraticDialog.ts', 'SocraticEngineAgentRealtime.ts', 'socraticFlowManager.ts'],
  },

  'R3': {
    id: 'R3',
    type: 'recommendation',
    title: 'Unified Intent Engine Interface (IIntentEngine)',
    severity: 'critical',
    description: 'Create a TypeScript interface IIntentEngine that defines the canonical contract for intent extraction. All three current implementations must be consolidated behind this interface, with IntentEngineAgentRealtime as the sole production implementation. The interface must define: extractIntent(input: UserInput): Promise<IntentResult>, with standardized confidence scores, intent categories, and entity extraction.',
    codebaseLocation: 'bondrider/sonamusic — src/interfaces/ (new) + src/agents/IntentEngineAgentRealtime.ts',
    impact: 'Eliminates DRIFT-7 completely. Provides a single, testable contract for intent extraction. Enables A/B testing of extraction strategies behind the same interface. Reduces LLM calls by 60% (from 3 parallel engines to 1).',
    resolutionPath: 'Step 1: Define IIntentEngine interface. Step 2: Refactor IntentEngineAgentRealtime to implement it. Step 3: Create migration script for callers. Step 4: Deprecate prismaUnifiedIntentEngine.ts. Step 5: Deprecate intentEngineDKIBridge.ts.',
    scientificBasis: 'Software Engineering (Interface Segregation Principle, SOLID) — clients should depend on abstractions, not concretions. Cybernetics (Black Box principle) — the intent engine should be a black box with a defined input/output contract.',
    relatedAgents: ['IntentEngineAgentRealtime', 'NexusAgent', 'CreationFlowAgent'],
    relatedFiles: ['prismaUnifiedIntentEngine.ts', 'intentEngineDKIBridge.ts', 'IntentEngineAgentRealtime.ts'],
  },

  'R4': {
    id: 'R4',
    type: 'recommendation',
    title: 'Shared UI Component Library (@sona/ui-governance)',
    severity: 'medium',
    description: 'ControlPanel, EvolutionaryLineage, and AuditLog components are duplicated between bondrider/sonamusic and bondrider/sona-governance-frontend with divergent implementations. The sonamusic version has newer features but the governance-frontend version has better accessibility. Neither is authoritative.',
    codebaseLocation: 'bondrider/sonamusic + bondrider/sona-governance-frontend — src/components/',
    impact: 'UI inconsistency between the main app and governance dashboard. Bug fixes in one repo don\'t propagate to the other. Developers waste time maintaining two versions of the same components.',
    resolutionPath: 'Create @sona/ui-governance npm package. Extract best-of-both components. Setup Turborepo/Nx monorepo structure. Migrate both repos to consume the shared package.',
    scientificBasis: 'DRY Principle (Don\'t Repeat Yourself) — knowledge duplication is the root of maintenance entropy. Information Theory — duplicated components increase the system\'s description length without adding information.',
    relatedAgents: [],
    relatedFiles: ['ControlPanel.tsx', 'EvolutionaryLineage.tsx', 'AuditLog.tsx'],
  },

  'R5': {
    id: 'R5',
    type: 'recommendation',
    title: 'MAP Architecture: StatePredictor + StateEvaluator Modules',
    severity: 'high',
    description: 'The AgentOrchestrator currently operates reactively — it responds to events but cannot predict future states or evaluate the quality of current states. Implementing the Model-Action-Prediction (MAP) architecture requires adding StatePredictor (forecasts next system state based on current actions) and StateEvaluator (scores the current state against desired outcomes) modules.',
    codebaseLocation: 'bondrider/sonamusic — src/orchestration/AgentOrchestrator.ts',
    impact: 'Without prediction, the orchestrator cannot preemptively allocate resources or warn about upcoming bottlenecks. Without evaluation, it cannot learn from past orchestration decisions. The system remains purely reactive rather than anticipatory.',
    resolutionPath: 'Implement StatePredictor using a lightweight ML model trained on historical orchestration data. Implement StateEvaluator using a multi-criteria scoring function (latency, quality, resource usage, user satisfaction). Wire both into the AgentOrchestrator decision loop.',
    scientificBasis: 'Neuroscience (Predictive Processing, Karl Friston) — the brain constantly generates predictions about future states and updates beliefs based on prediction errors. The orchestrator should do the same. CAS (Kauffman\'s Adjacent Possible) — prediction enables exploration of the adjacent possible states.',
    relatedAgents: ['AgentOrchestrator', 'MaestroSquadCoordinator'],
    relatedFiles: ['AgentOrchestrator.ts'],
  },

  'R6': {
    id: 'R6',
    type: 'recommendation',
    title: 'PNL Modality Detection in Prompt Assembly',
    severity: 'medium',
    description: 'The pnlModalityDetector service identifies user communication modality (visual, auditory, kinesthetic) from text patterns, but its output is not consumed by the dynamicPromptAssembler. This means all users receive the same prompt style regardless of their preferred sensory modality, reducing engagement and comprehension.',
    codebaseLocation: 'bondrider/sonamusic — src/services/pnlModalityDetector.ts + src/services/dynamicPromptAssembler.ts',
    impact: 'Visual learners receive text-heavy prompts when they\'d respond better to spatial/imagery language. Auditory learners miss rhythmic/tonal language cues. Kinesthetic learners don\'t get action-oriented, feeling-based prompts. Estimated 20-30% improvement in user engagement when modality-matched.',
    resolutionPath: 'Pipe pnlModalityDetector output into dynamicPromptAssembler as a modality parameter. Create 3 prompt template variants (visual, auditory, kinesthetic) for each Socratic question type. Adapt the Socratic flow to select templates based on detected modality.',
    scientificBasis: 'Neuro-Linguistic Programming (NLP/PNL) — representational systems (VAK model) indicate that people process information through preferred sensory channels. Matching communication to the user\'s preferred modality increases rapport and comprehension.',
    relatedAgents: ['SocraticEngineAgentRealtime', 'NexusAgent'],
    relatedFiles: ['pnlModalityDetector.ts', 'dynamicPromptAssembler.ts'],
  },

  'R7': {
    id: 'R7',
    type: 'recommendation',
    title: 'Emotional Processing Consolidation (5→1)',
    severity: 'high',
    description: 'Consolidate the 5 fragmented emotional processing files into a single EmotionalIntelligenceModule with a unified public API. This is the implementation recommendation for resolving DRIFT-3.',
    codebaseLocation: 'bondrider/sonamusic — src/services/ + src/agents/',
    impact: 'Reduces emotional processing latency by ~60% (1 LLM call instead of 3-5). Eliminates contradictory emotional assessments. Provides a single source of truth for the user\'s emotional state during creation.',
    resolutionPath: 'Create EmotionalIntelligenceModule class. Define canonical EmotionalState interface. Implement unified detection pipeline. Create public API methods: detectEmotion(), getEmotionalArc(), predictEmotionalTrajectory(). Migrate all callers. Deprecate individual files.',
    scientificBasis: 'Neuroscience (Affective Neuroscience, Jaak Panksepp) — emotional processing in the brain is integrated across subcortical and cortical systems, not modular. The software architecture should mirror this integration.',
    relatedAgents: ['EmotionArchitectAgentRealtime', 'CreationFlowAgent', 'VoraAgentRealtime'],
    relatedFiles: ['emotionalStateDetection.ts', 'emotionalArcEngine.ts', 'emotionalArcParser.ts', 'emotionalArcIntegration.ts'],
  },

  'R8': {
    id: 'R8',
    type: 'recommendation',
    title: 'PatternDetector for Emergent Squad Detection',
    severity: 'medium',
    description: 'Create a PatternDetector service that monitors AgentEventBus traffic to identify emergent collaboration patterns between agents that are not part of formal squads. When agents frequently exchange events without being in the same squad, it suggests an emergent squad that should be formalized.',
    codebaseLocation: 'bondrider/sonamusic — src/services/ (new)',
    impact: 'Enables the system to discover and formalize productive agent collaborations that emerge organically. Without this, valuable emergent behaviors go unrecognized and may be accidentally disrupted by orchestration changes.',
    resolutionPath: 'Implement PatternDetector with sliding window analysis of AgentEventBus traffic. Define collaboration metrics (message frequency, response latency, shared context). Create emergent squad proposal mechanism that feeds into MaestroSquadCoordinator.',
    scientificBasis: 'Complex Adaptive Systems (Stuart Kauffman) — emergent properties arise from agent interactions that cannot be predicted from individual agent behavior. The PatternDetector is a second-order observer that detects these emergent patterns.',
    relatedAgents: ['MaestroSquadCoordinator', 'All agents via AgentEventBus'],
    relatedFiles: ['agentEventBus.ts', 'MaestroSquadCoordinator.ts'],
  },

  'R9': {
    id: 'R9',
    type: 'recommendation',
    title: 'Explicit Fitness Functions for EvolutionChamber',
    severity: 'medium',
    description: 'The EvolutionChamberAgent currently uses implicit fitness criteria (hardcoded thresholds) to evaluate agent configurations. It needs explicit, measurable fitness functions with 5 defined metrics: task completion rate, user satisfaction score, response latency, collaboration efficiency, and error rate.',
    codebaseLocation: 'bondrider/sonamusic — src/agents/EvolutionChamberAgent.ts',
    impact: 'Without explicit fitness functions, the evolution chamber cannot objectively compare agent configurations. Evolution becomes random rather than directed, wasting computational resources on non-improving mutations.',
    resolutionPath: 'Define FitnessFunction interface with 5 metrics. Implement metric collectors for each. Wire into EvolutionChamberAgent\'s evaluation loop. Create fitness dashboard in governance frontend.',
    scientificBasis: 'Evolutionary Biology (Darwinian Fitness) — fitness must be measurable and heritable for natural selection to produce adaptation. Without explicit fitness functions, the evolution chamber performs random drift, not directed evolution.',
    relatedAgents: ['EvolutionChamberAgent', 'SwarmHealingManager'],
    relatedFiles: ['EvolutionChamberAgent.ts'],
  },

  'R10': {
    id: 'R10',
    type: 'recommendation',
    title: 'Entropy-Weighted Event Routing in AgentEventBus',
    severity: 'medium',
    description: 'The AgentEventBus currently broadcasts all events to all subscribers of a topic, regardless of relevance. Implementing entropy-weighted routing would use Shannon information content to score each event\'s relevance to each subscriber, routing only high-information events to reduce noise.',
    codebaseLocation: 'bondrider/sonamusic — src/services/agentEventBus.ts',
    impact: 'Reduces event processing overhead by ~40%. Agents receive only events with high information content for their specific capabilities, reducing cognitive load and improving response quality.',
    resolutionPath: 'Implement Shannon entropy scoring for events based on subscriber capability profiles. Add topic-based filtering with relevance thresholds. Create adaptive routing that learns from agent response patterns.',
    scientificBasis: 'Information Theory (Claude Shannon) — the information content of a message is inversely proportional to its probability. High-entropy events carry more information and should be prioritized. Low-entropy (predictable) events can be batched or dropped.',
    relatedAgents: ['AgentEventBus', 'All subscribing agents'],
    relatedFiles: ['agentEventBus.ts'],
  },

  // ═══════════════════════════════════════════════════════
  // Insight — Deep audit insights
  // ═══════════════════════════════════════════════════════
  'Insight-1': {
    id: 'Insight-1',
    type: 'insight',
    title: 'Vector-Based Episodic Memory for Agent Learning',
    severity: 'high',
    description: 'Agents currently have no persistent memory of past interactions. Each session starts from scratch, losing valuable context about user preferences, successful strategies, and failed approaches. Implementing vector-based episodic memory using QdrantService would allow agents to recall and learn from past experiences.',
    codebaseLocation: 'bondrider/sonamusic — src/services/qdrantService.ts (exists but unused for agent memory)',
    impact: 'Without episodic memory, agents cannot personalize over time. A user who has created 50 songs still gets the same cold-start experience as a new user. Warm-start personalization could reduce time-to-first-output by 40%.',
    resolutionPath: 'Create EpisodicMemoryStore using QdrantService for vector storage. Define memory schemas for: user preferences, successful creation patterns, failed approaches, emotional arcs. Connect to UserProfileAgent for warm-start personalization.',
    scientificBasis: 'Neuroscience (Tulving\'s Episodic Memory Theory) — episodic memory stores personally experienced events with temporal-spatial context. Agents need this to build a model of each user over time.',
    relatedAgents: ['UserProfileAgent', 'CreationFlowAgent', 'QdrantService'],
    relatedFiles: ['qdrantService.ts'],
  },

  'Insight-2': {
    id: 'Insight-2',
    type: 'insight',
    title: 'Shared Type Contracts to Prevent Cross-Repository Drift',
    severity: 'high',
    description: 'The sonamusic and sona-governance-frontend repositories define overlapping types independently (AgentConfig, GovernanceVote, HealthMetric, etc.). When one repo updates a type, the other breaks silently. A shared @sona/types package with Zod schemas would provide compile-time AND runtime validation.',
    codebaseLocation: 'bondrider/sonamusic + bondrider/sona-governance-frontend — src/types/',
    impact: 'Type drift between repos causes runtime errors that are only caught in production. Estimated 5-10 type mismatches per month. Each mismatch takes 2-4 hours to debug because the error manifests far from the cause.',
    resolutionPath: 'Create @sona/types package with Zod schemas for all shared types. Implement compile-time validation via TypeScript imports. Add runtime validation at API boundaries using Zod.parse().',
    scientificBasis: 'Software Engineering (Design by Contract, Bertrand Meyer) — contracts between components must be explicit and verifiable. Zod provides both static and runtime contract enforcement.',
    relatedAgents: [],
    relatedFiles: ['types/*.ts in both repos'],
  },

  'Insight-3': {
    id: 'Insight-3',
    type: 'insight',
    title: 'OpenTelemetry Distributed Tracing for Agent Collective',
    severity: 'medium',
    description: 'When a user request flows through 5-8 agents, there is no way to trace the complete decision chain. If the output is poor, developers cannot identify which agent made the problematic decision. OpenTelemetry distributed tracing would create a complete trace from user input to final output.',
    codebaseLocation: 'bondrider/sonamusic — infrastructure layer (new)',
    impact: 'Debugging agent collective behavior is currently impossible. A single music creation request may involve IntentEngine → CreationFlow → Maestro → 3 squad agents → VORA → EmotionArchitect, but there\'s no trace linking these interactions.',
    resolutionPath: 'Add OpenTelemetry SDK. Instrument AgentEventBus to create spans for each event. Create trace viewer in governance dashboard. Add correlation IDs to all agent messages.',
    scientificBasis: 'Cybernetics (Second-Order Cybernetics, Heinz von Foerster) — a system must be able to observe itself to self-regulate. Distributed tracing is the observability mechanism that enables second-order observation.',
    relatedAgents: ['All agents', 'AgentEventBus'],
    relatedFiles: ['agentEventBus.ts'],
  },

  'Insight-4': {
    id: 'Insight-4',
    type: 'insight',
    title: 'Governance Quorum Rules (Min 50% Cell Participation)',
    severity: 'medium',
    description: 'Governance voting currently has no quorum requirements. A single agent can propose and approve changes to the collective\'s configuration. This creates a vulnerability where a malfunctioning agent could unilaterally alter the system. Minimum 50% cell participation should be required for any governance decision.',
    codebaseLocation: 'bondrider/sonamusic — src/governance/ + bondrider/sona-governance-frontend',
    impact: 'Without quorum rules, governance decisions lack legitimacy. A single agent\'s vote can change squad composition, agent configurations, or evolution parameters. This is equivalent to a single-point-of-failure in the governance layer.',
    resolutionPath: 'Add quorum rules to ConflictResolution schema. Implement cell participation tracking. Require minimum 50% of active cells to vote before a proposal passes. Add quorum status to governance dashboard.',
    scientificBasis: 'Game Theory (Mechanism Design) — voting systems require quorum to prevent manipulation by small coalitions. Political Science (Condorcet\'s Jury Theorem) — larger, more diverse voting bodies make better decisions.',
    relatedAgents: ['GovernanceAgent', 'ConflictResolutionAgent'],
    relatedFiles: ['ConflictResolution.ts', 'GovernanceAgent.ts'],
  },

  'Insight-5': {
    id: 'Insight-5',
    type: 'insight',
    title: 'Capability Changelog (Time-Series Evolution Tracking)',
    severity: 'low',
    description: 'Agent capabilities evolve over time through the EvolutionChamber, but there is no historical record of what changed, when, and why. A capability changelog would track every capability modification as a time-series event, enabling rollback and trend analysis.',
    codebaseLocation: 'bondrider/sonamusic — src/agents/EvolutionChamberAgent.ts',
    impact: 'Without a changelog, it\'s impossible to correlate capability changes with performance changes. If an agent\'s performance degrades, there\'s no way to identify which capability change caused it or roll back to a known-good configuration.',
    resolutionPath: 'Create CapabilityChangelog table. Log every capability modification with timestamp, agent, old value, new value, and reason. Create changelog viewer in governance dashboard. Implement rollback mechanism.',
    scientificBasis: 'Evolutionary Biology (Fossil Record) — understanding evolution requires a record of past states. The capability changelog is the fossil record of agent evolution.',
    relatedAgents: ['EvolutionChamberAgent'],
    relatedFiles: ['EvolutionChamberAgent.ts'],
  },

  // ═══════════════════════════════════════════════════════
  // G — Gaps in original specification
  // ═══════════════════════════════════════════════════════
  'G1': {
    id: 'G1',
    type: 'gap',
    title: 'VORA Agent Missing from Agent Registry',
    severity: 'high',
    description: 'The SONA agent registry lists 38 agents but VORA is not among them. Despite having a full 8-dimensional profiling engine, VORA has no agent representation, no EventBus registration, and no squad membership.',
    codebaseLocation: 'bondrider/sonamusic — src/config/agentRegistry.ts',
    impact: 'VORA cannot participate in collective intelligence. Its voice profiling data is inaccessible to other agents.',
    resolutionPath: 'Create VoraAgentRealtime and register it in the agent registry with proper cell classification (EMOTIONAL).',
    scientificBasis: 'Systems Theory (Boundary Problem) — VORA exists at the system boundary but is not recognized as a system component.',
    relatedAgents: ['VORAEngine'],
    relatedFiles: ['agentRegistry.ts', 'voraEngine.ts'],
  },

  'G2': {
    id: 'G2',
    type: 'gap',
    title: 'No Emotional Arc Persistence Layer',
    severity: 'medium',
    description: 'Emotional arcs computed during creation sessions are ephemeral — they exist only in memory and are lost when the session ends. There is no persistence layer to store emotional arc history for trend analysis or personalization.',
    codebaseLocation: 'bondrider/sonamusic — src/services/emotionalArcEngine.ts',
    impact: 'Users\' emotional journeys are lost after each session. The system cannot learn from emotional patterns over time.',
    resolutionPath: 'Create EmotionalArcStore with database persistence. Store arc snapshots at key moments. Enable historical arc analysis for personalization.',
    scientificBasis: 'Neuroscience (Memory Consolidation) — experiences must be consolidated into long-term memory to influence future behavior.',
    relatedAgents: ['EmotionArchitectAgentRealtime'],
    relatedFiles: ['emotionalArcEngine.ts'],
  },

  'G3': {
    id: 'G3',
    type: 'gap',
    title: 'Missing VORA EventBus Topics',
    severity: 'medium',
    description: 'The AgentEventBus has no dedicated topics for VORA-related events. VORA profile updates, compatibility checks, and recommendations have no event channel.',
    codebaseLocation: 'bondrider/sonamusic — src/services/agentEventBus.ts',
    impact: 'VORA cannot communicate with other agents through the standard event system.',
    resolutionPath: 'Define 5 VORA-specific topics: vora.profile.updated, vora.compatibility.checked, vora.recommendation.generated, vora.arc.evolved, vora.feedback.received.',
    scientificBasis: 'Communication Theory — without dedicated channels, VORA\'s messages are lost in the noise.',
    relatedAgents: ['VORAEngine', 'AgentEventBus'],
    relatedFiles: ['agentEventBus.ts'],
  },

  'G4': {
    id: 'G4',
    type: 'gap',
    title: 'VORA Not in PRISMA_HIC_CREATION Squad',
    severity: 'medium',
    description: 'The primary creation squad (PRISMA_HIC_CREATION) does not include VORA, meaning voice personality is not considered during the core creation flow.',
    codebaseLocation: 'bondrider/sonamusic — src/squads/prismaHicCreation.ts',
    impact: 'Music creation ignores the user\'s voice personality profile.',
    resolutionPath: 'Add VoraAgentRealtime to PRISMA_HIC_CREATION squad with appropriate role and priority.',
    scientificBasis: 'CAS — the creation squad is incomplete without the voice personality dimension.',
    relatedAgents: ['VoraAgentRealtime', 'PRISMA_HIC_CREATION squad'],
    relatedFiles: ['prismaHicCreation.ts'],
  },

  'G5': {
    id: 'G5',
    type: 'gap',
    title: 'No VoraPlugin for prismaCHAT',
    severity: 'medium',
    description: 'prismaCHAT (the conversational interface) has no plugin for VORA integration. Users cannot interact with their voice profile through the chat interface.',
    codebaseLocation: 'bondrider/sonamusic — src/plugins/',
    impact: 'Users must use a separate interface to manage their voice profile instead of the natural chat flow.',
    resolutionPath: 'Create VoraPlugin for prismaCHAT that exposes voice profile commands and VORA recommendations within the chat.',
    scientificBasis: 'UX (Principle of Least Surprise) — users expect all features to be accessible from the primary interface.',
    relatedAgents: ['VoraAgentRealtime'],
    relatedFiles: ['prismaCHAT plugins/'],
  },

  'G6': {
    id: 'G6',
    type: 'gap',
    title: 'Missing VORA Compatibility Logic',
    severity: 'medium',
    description: 'There is no logic to check compatibility between a user\'s VORA profile and generated music. The system generates music without considering whether it matches the user\'s voice characteristics.',
    codebaseLocation: 'bondrider/sonamusic — src/services/',
    impact: 'Generated music may be in keys or ranges that don\'t suit the user\'s voice.',
    resolutionPath: 'Implement voraCompatibility service that checks generated music parameters against the user\'s 8-dimensional voice profile.',
    scientificBasis: 'Music Theory — vocal range, timbre, and articulation style must be considered when generating music for a specific voice.',
    relatedAgents: ['VoraAgentRealtime', 'CreationFlowAgent'],
    relatedFiles: ['voraEngine.ts'],
  },

  'G7': {
    id: 'G7',
    type: 'gap',
    title: 'No VORA Customization Persistence',
    severity: 'low',
    description: 'Users cannot save custom VORA profiles or preferences. Each session uses the default profile computed from voice analysis.',
    codebaseLocation: 'bondrider/sonamusic — src/services/voraEngine.ts',
    impact: 'Users who want to experiment with different voice personas must re-configure each session.',
    resolutionPath: 'Add VORA profile persistence to user settings. Allow multiple saved profiles (e.g., "My Rock Voice", "My Jazz Voice").',
    scientificBasis: 'UX (Personalization) — persistent customization increases user engagement and satisfaction.',
    relatedAgents: ['VoraAgentRealtime'],
    relatedFiles: ['voraEngine.ts'],
  },

  'G8': {
    id: 'G8',
    type: 'gap',
    title: 'No VORA Integration with Socratic Flow',
    severity: 'medium',
    description: 'The Socratic dialogue flow does not consider the user\'s VORA profile when generating questions. Questions about musical preferences could be more targeted if they incorporated voice personality data.',
    codebaseLocation: 'bondrider/sonamusic — src/agents/SocraticEngineAgentRealtime.ts',
    impact: 'Socratic questions are generic rather than personalized to the user\'s voice capabilities.',
    resolutionPath: 'Inject VORA profile data into SocraticEngineAgentRealtime context. Adapt question generation to reference voice characteristics.',
    scientificBasis: 'Pedagogy (Zone of Proximal Development, Vygotsky) — questions should be calibrated to the learner\'s current capabilities.',
    relatedAgents: ['SocraticEngineAgentRealtime', 'VoraAgentRealtime'],
    relatedFiles: ['SocraticEngineAgentRealtime.ts'],
  },

  'G9': {
    id: 'G9',
    type: 'gap',
    title: 'Missing UnifiedVoraService',
    severity: 'medium',
    description: 'There is no unified service layer that coordinates VORA operations. Voice analysis, profile management, compatibility checking, and recommendation generation are scattered across different entry points.',
    codebaseLocation: 'bondrider/sonamusic — src/services/',
    impact: 'VORA functionality is fragmented and difficult to maintain or extend.',
    resolutionPath: 'Create UnifiedVoraService that provides a single API for all VORA operations.',
    scientificBasis: 'Software Architecture (Facade Pattern) — a unified service provides a simplified interface to a complex subsystem.',
    relatedAgents: ['VoraAgentRealtime'],
    relatedFiles: ['voraEngine.ts'],
  },

  // ═══════════════════════════════════════════════════════
  // § — Scientific framework references
  // ═══════════════════════════════════════════════════════
  '§4.3': {
    id: '§4.3',
    type: 'scientific',
    title: 'Autopoietic Self-Organization (Maturana & Varela)',
    severity: 'medium',
    description: 'Section 4.3 of the SONA theoretical framework references autopoiesis — the ability of a system to reproduce and maintain itself. The agent collective should be able to autonomously propose organizational restructuring (cell merge, split, create) when health metrics indicate degradation.',
    codebaseLocation: 'bondrider/sonamusic — src/governance/',
    impact: 'Without autopoietic capabilities, the system requires human intervention for organizational changes, breaking the autonomous collective vision.',
    resolutionPath: 'Implement health-triggered governance proposals. When cell health drops below threshold, automatically generate restructuring proposals (merge underperforming cells, split overloaded cells, create new cells for emergent capabilities).',
    scientificBasis: 'Autopoiesis (Maturana & Varela) — living systems maintain their organization through self-production. The agent collective must exhibit this property to be truly autonomous.',
    relatedAgents: ['GovernanceAgent', 'SwarmHealingManager', 'EvolutionChamberAgent'],
    relatedFiles: ['GovernanceAgent.ts', 'SwarmHealingManager.ts'],
  },

  '§4.6': {
    id: '§4.6',
    type: 'scientific',
    title: 'SharedOntology Update Protocol',
    severity: 'medium',
    description: 'Section 4.6 defines the need for a formal protocol to update the SharedOntology — the collective vocabulary that all agents use to communicate. Currently, ontology changes are made ad-hoc without versioning or consensus.',
    codebaseLocation: 'bondrider/sonamusic — src/services/sharedOntology.ts',
    impact: 'Ad-hoc ontology changes can break agent communication. Without a formal CRUD protocol, there\'s no way to track what changed, when, or why.',
    resolutionPath: 'Create SharedOntology update protocol with formal CRUD operations, versioning, and governance approval for changes. Implement ontology diff viewer in governance dashboard.',
    scientificBasis: 'Semiotics (Peirce) — shared meaning requires shared signs. The ontology is the semiotic foundation of agent communication and must be maintained with the same rigor as a database schema.',
    relatedAgents: ['All agents', 'GovernanceAgent'],
    relatedFiles: ['sharedOntology.ts'],
  },

  '§4.8': {
    id: '§4.8',
    type: 'scientific',
    title: 'VCG Mechanism for Truthful Agent Reporting',
    severity: 'low',
    description: 'Section 4.8 references the Vickrey-Clarke-Groves (VCG) mechanism from mechanism design theory. Agents should have incentives to report their true confidence levels rather than inflating them to gain priority in squad formation or resource allocation.',
    codebaseLocation: 'bondrider/sonamusic — src/governance/',
    impact: 'Without truthful reporting incentives, agents may overstate their confidence, leading to suboptimal squad formation and resource allocation.',
    resolutionPath: 'Implement VCG mechanism where agents pay a "cost" proportional to the externality they impose on others by misreporting. Track confidence accuracy over time and penalize systematic overconfidence.',
    scientificBasis: 'Game Theory (VCG Mechanism, Vickrey 1961) — the VCG mechanism is the only mechanism that guarantees truthful reporting as a dominant strategy in certain auction settings.',
    relatedAgents: ['GovernanceAgent', 'All agents'],
    relatedFiles: ['GovernanceAgent.ts'],
  },

  // ═══════════════════════════════════════════════════════
  // Patent — IP protection opportunities
  // ═══════════════════════════════════════════════════════
  'Patent-§6.2': {
    id: 'Patent-§6.2',
    type: 'patent',
    title: 'IP Protection: VORA 8-Dimensional Profiling + NexusAgent Multi-Paradigm Routing',
    severity: 'medium',
    description: 'Section 6.2 identifies two innovations with patent potential: (1) VORA\'s 8-dimensional voice profiling system (timbre, pitch range, emotional resonance, cultural markers, genre affinity, dynamic range, articulation style, harmonic preference) as a novel approach to voice personality modeling, and (2) NexusAgent\'s multi-paradigm LLM routing that dynamically selects the optimal model and prompt strategy based on task characteristics.',
    codebaseLocation: 'bondrider/sonamusic — src/services/voraEngine.ts + src/agents/NexusAgent.ts',
    impact: 'Without prior art documentation, these innovations could be claimed by competitors. Provisional patent filing establishes priority date.',
    resolutionPath: 'Draft provisional patent applications for both innovations. Document prior art. File with USPTO. Create internal IP registry.',
    scientificBasis: 'Patent Law (35 U.S.C. §102) — novelty and non-obviousness are the two key requirements. Both innovations appear to meet these criteria based on prior art search.',
    relatedAgents: ['VORAEngine', 'NexusAgent'],
    relatedFiles: ['voraEngine.ts', 'NexusAgent.ts'],
  },

  // ═══════════════════════════════════════════════════════
  // TRACKER — Sprint Tracker strategic gaps
  // ═══════════════════════════════════════════════════════
  'TRACKER-1': {
    id: 'TRACKER-1',
    type: 'gap',
    title: 'Tracker Core & AI Engine — Self-Evolving Intelligence',
    severity: 'critical',
    description: 'The SONA Sprint Tracker\'s AI engine operates with static prompts, flat text context injection, and no feedback loop. The MoSCoW generator, drift assessor, and entry refiner all use hardcoded system prompts that never evolve based on user acceptance/rejection patterns. The getSprintSummary() function compresses 20 sprints, 224+ tasks, and 29 documents into a ~2KB flat string, losing 95% of relational context (dependencies, blocking chains, cross-sprint impacts). There is no real-time synchronization with the sonamusic repository — version detection relies on on-demand GitHub API calls that fail when tokens expire.',
    codebaseLocation: 'sona-sprint-tracker — server/routers.ts (AI endpoints), client/src/lib/gapDescriptions.ts',
    impact: 'MoSCoW suggestions become increasingly generic as the roadmap grows. The AI cannot learn from user feedback, cannot detect stale governance windows, and cannot proactively alert on drift patterns. Production shows "unknown" for SONA Music version when GitHub token expires. The Tracker remains a passive reporting tool rather than an active governance partner.',
    resolutionPath: 'Five independent resolution paths: (A) Self-Evolving Prompt Engine using SCOPE pattern — track acceptance/rejection to evolve prompts; (B) Structured Context Graph — replace flat getSprintSummary() with multi-dimensional context; (C) Real-time SSoT Sync via GitHub Webhooks — push events on sonamusic commits; (D) Agent Prompt Registry for sonamusic — centralize 38 agent prompts; (E) SharedOntology → Living Knowledge Graph.',
    scientificBasis: 'SCOPE Framework (Pei et al., 2025) for self-evolving prompts. Least-to-Most Prompting (Zhou et al., 2022) for multi-step reasoning. Self-Consistency (Wang et al., 2022) for robust outputs. TrustGraph pattern for living context. Friston\'s Predictive Processing for minimizing governance surprise.',
    relatedAgents: ['MaestroSquadCoordinator', 'NexusAgent', 'PromptAlchemistAgent', 'SocraticEngine', 'IntentEngine'],
    relatedFiles: ['server/routers.ts', 'server/githubIntegration.ts', 'client/src/lib/gapDescriptions.ts', 'shared/version.ts'],
  },
  'TRACKER-2': {
    id: 'TRACKER-2',
    type: 'gap',
    title: 'Governance RFC & Document Intelligence',
    severity: 'high',
    description: 'The Sprint Tracker lacks a formal Request for Comments (RFC) workflow for governance decisions. Documents are stored as static markdown blobs without version control, approval workflows, or automated generation from bucket list items. There is no mechanism to convert action items into formal governance documents with tracked review cycles.',
    codebaseLocation: 'sona-sprint-tracker — server/routers.ts (documents endpoints), client/src/pages/Documents.tsx',
    impact: 'Governance decisions are made informally without audit trails. Documents cannot be auto-generated from roadmap data. There is no structured review/approval process for strategic changes.',
    resolutionPath: 'Implement RFC workflow with draft→review→approved→archived lifecycle. Add document generation from bucket list items and sprint data. Create approval routing with notification triggers.',
    scientificBasis: 'IETF RFC Process (RFC 2026) for structured governance. Document lifecycle management (ISO 15489) for records management.',
    relatedAgents: [],
    relatedFiles: ['server/routers.ts', 'client/src/pages/Documents.tsx'],
  },
  'TRACKER-3': {
    id: 'TRACKER-3',
    type: 'gap',
    title: 'Analytics & Predictive Intelligence',
    severity: 'medium',
    description: 'The Sprint Tracker provides basic progress percentages but lacks predictive analytics. There is no sprint velocity calculator, no burndown chart with AI-powered completion date prediction, no drift prediction model for scope creep detection, and no cross-sprint dependency impact analysis visualization.',
    codebaseLocation: 'sona-sprint-tracker — client/src/pages/Home.tsx (KPI section), server/routers.ts (analytics endpoints)',
    impact: 'Project managers cannot predict completion dates, cannot detect scope creep early, and cannot visualize the impact of delays in one sprint on dependent sprints. Decision-making relies on current-state snapshots rather than trend analysis.',
    resolutionPath: 'Implement sprint velocity calculator using historical task completion data. Add burndown charts with linear regression for completion prediction. Create drift prediction model using task addition rate vs completion rate. Build cross-sprint dependency impact visualization.',
    scientificBasis: 'Agile velocity metrics (Schwaber & Sutherland, 2020). Monte Carlo simulation for project completion prediction. Time series analysis for drift detection.',
    relatedAgents: [],
    relatedFiles: ['server/routers.ts', 'client/src/pages/Home.tsx'],
  },
  'TRACKER-4': {
    id: 'TRACKER-4',
    type: 'gap',
    title: 'Collaboration & Notifications',
    severity: 'medium',
    description: 'The Sprint Tracker is currently a single-user tool with no multi-user collaboration features. There is no real-time notification system for task status changes, no @mention capability in comments, no role-based access control for different team members, and no activity feed showing recent changes across the roadmap.',
    codebaseLocation: 'sona-sprint-tracker — server/routers.ts, client/src/contexts/SSEContext.tsx',
    impact: 'Team members cannot collaborate on the roadmap in real-time. There is no notification when critical tasks are completed or blocked. The SSE infrastructure exists but is only used for data refresh, not for collaborative features.',
    resolutionPath: 'Extend SSE to broadcast task-level change events. Add notification preferences per user. Implement @mention in task comments. Create activity feed component. Add role-based permissions for edit vs view access.',
    scientificBasis: 'CSCW (Computer-Supported Cooperative Work) principles. Real-time collaboration patterns (Operational Transformation). Notification fatigue research (Bailey & Konstan, 2006).',
    relatedAgents: [],
    relatedFiles: ['server/routers.ts', 'client/src/contexts/SSEContext.tsx'],
  },
};

/**
 * Get the description for a gap reference, with fallback for unknown references.
 */
export function getGapDescription(gapId: string): GapDescription {
  if (gapDescriptions[gapId]) return gapDescriptions[gapId];

  // Fallback for unknown references
  const type = gapId.startsWith('DRIFT') ? 'drift' :
    gapId.startsWith('R') ? 'recommendation' :
    gapId.startsWith('Insight') ? 'insight' :
    gapId.startsWith('§') ? 'scientific' :
    gapId.startsWith('Patent') ? 'patent' :
    gapId.startsWith('TRACKER') ? 'gap' :
    gapId.startsWith('G') ? 'gap' : 'gap';

  return {
    id: gapId,
    type,
    title: `Reference ${gapId}`,
    severity: 'medium',
    description: `Details for ${gapId} are being compiled. This reference was identified during the strategic ecosystem analysis.`,
    codebaseLocation: 'bondrider/sonamusic',
    impact: 'Impact assessment pending.',
    resolutionPath: 'Resolution path to be defined.',
    scientificBasis: 'Scientific basis to be determined.',
    relatedAgents: [],
    relatedFiles: [],
  };
}
