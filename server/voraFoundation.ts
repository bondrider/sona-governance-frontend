/**
 * VORA Foundation Module — Sprint S2
 * 
 * Implements the architectural foundation for integrating VORA (Voice Recommendation Agent)
 * into the Quantum Collective as a first-class agent with dedicated EventBus topics.
 * 
 * Based on analysis of bondrider/sonamusic:
 * - server/agents/core/AgentEventBus.ts (Redis Pub/Sub with TOPICS constant)
 * - server/agents/voraAgent.ts (VoraRecommendation system)
 * - drizzle/schema.ts (voras table with 8 voice dimensions)
 * 
 * Tasks:
 * - S2-T1: VoraAgentRealtime specification
 * - S2-T2: UnifiedVoraService specification
 * - S2-T3: 5 VORA-specific EventBus topics
 * 
 * @author Quantum Tracker (AEGIS-1)
 * @date 2026-02-16
 */

// =============================================================================
// VORA VOICE DIMENSIONS (8 canonical dimensions from sonamusic schema)
// =============================================================================

export const VORA_DIMENSIONS = {
  temperature: {
    name: 'Temperature',
    description: 'Vocal warmth spectrum — from crystalline cold to passionate incandescent',
    values: ['cold', 'neutral', 'warm', 'incandescent'] as const,
    impact: 'Determines emotional warmth and intimacy of the voice output',
  },
  presence: {
    name: 'Presence',
    description: 'Spatial projection — from whispered intimacy to arena-filling expansiveness',
    values: ['intimate', 'balanced', 'expansive'] as const,
    impact: 'Controls perceived distance and spatial characteristics of the voice',
  },
  texture: {
    name: 'Texture',
    description: 'Surface quality — from silk-smooth to raw granular',
    values: ['smooth', 'medium', 'granular'] as const,
    impact: 'Defines the tactile quality and character of the vocal timbre',
  },
  spectralRange: {
    name: 'Spectral Range',
    description: 'Frequency band — bass, baritone, tenor, alto, mezzo-soprano, soprano',
    type: 'string' as const,
    impact: 'Determines the pitch range and harmonic content of the voice',
  },
  compatibleGenres: {
    name: 'Compatible Genres',
    description: 'Musical genres where this VORA excels',
    type: 'json_array' as const,
    impact: 'Guides genre-based recommendation and filtering',
  },
  compatibleEmotions: {
    name: 'Compatible Emotions',
    description: 'Emotional states this VORA can authentically express',
    type: 'json_array' as const,
    impact: 'Enables emotion-driven voice selection for creation context',
  },
  tier: {
    name: 'Tier',
    description: 'Access level — free, premium, or exclusive',
    values: ['free', 'premium', 'exclusive'] as const,
    impact: 'Controls monetization and availability gating',
  },
  archetype: {
    name: 'Archetype',
    description: 'Personality archetype — The Storyteller, The Rebel, The Healer, etc.',
    type: 'string' as const,
    impact: 'Provides narrative identity and user-facing personality for the VORA',
  },
} as const;

export type VoraDimensionKey = keyof typeof VORA_DIMENSIONS;

// =============================================================================
// VORA EVENTBUS TOPICS (S2-T3: 5 dedicated topics)
// =============================================================================

export const VORA_TOPICS = {
  /** Request/receive VORA voice recommendations based on creation context */
  RECOMMENDATION: 'vora:recommendation',
  /** User selects a VORA for the current creation session */
  SELECTION: 'vora:selection',
  /** Check compatibility between VORAs for duets/ensembles */
  COMPATIBILITY: 'vora:compatibility',
  /** Trigger voice synthesis pipeline with selected VORA parameters */
  SYNTHESIS: 'vora:synthesis',
  /** User feedback on VORA performance, quality, and satisfaction */
  FEEDBACK: 'vora:feedback',
} as const;

export type VoraTopicKey = keyof typeof VORA_TOPICS;
export type VoraTopic = typeof VORA_TOPICS[VoraTopicKey];

// =============================================================================
// VORA EVENT PAYLOADS (typed payloads for each topic)
// =============================================================================

export interface VoraRecommendationPayload {
  sessionId: string;
  creationContext: {
    theme?: string;
    emotion?: string;
    genre?: string;
    targetAudience?: string;
    energy?: string;
    mood?: string;
  };
  limit: number;
  includeCompatibility: boolean;
}

export interface VoraSelectionPayload {
  sessionId: string;
  voraId: string;
  voraName: string;
  selectedBy: 'user' | 'ai_recommendation';
  confidence: number;
}

export interface VoraCompatibilityPayload {
  sessionId: string;
  voraIds: string[];
  harmonyType: 'complementary' | 'contrasting' | 'blending';
}

export interface VoraSynthesisPayload {
  sessionId: string;
  voraId: string;
  parameters: {
    temperature: string;
    presence: string;
    texture: string;
    spectralRange: string;
  };
  lyrics?: string;
  duration?: number;
}

export interface VoraFeedbackPayload {
  sessionId: string;
  voraId: string;
  rating: 1 | 2 | 3 | 4 | 5;
  feedback: string;
  dimensions: Partial<Record<VoraDimensionKey, number>>; // per-dimension rating
}

export type VoraEventPayloadMap = {
  [VORA_TOPICS.RECOMMENDATION]: VoraRecommendationPayload;
  [VORA_TOPICS.SELECTION]: VoraSelectionPayload;
  [VORA_TOPICS.COMPATIBILITY]: VoraCompatibilityPayload;
  [VORA_TOPICS.SYNTHESIS]: VoraSynthesisPayload;
  [VORA_TOPICS.FEEDBACK]: VoraFeedbackPayload;
};

// =============================================================================
// VORA AGENT REALTIME SPECIFICATION (S2-T1)
// =============================================================================

export interface VoraAgentRealtimeSpec {
  name: 'VoraAgentRealtime';
  cell: 'THE_SOUL';
  subscribedTopics: VoraTopic[];
  publishedTopics: VoraTopic[];
  capabilities: string[];
  dependencies: string[];
  healthCheck: {
    heartbeatIntervalMs: number;
    timeoutMs: number;
  };
}

export const VORA_AGENT_SPEC: VoraAgentRealtimeSpec = {
  name: 'VoraAgentRealtime',
  cell: 'THE_SOUL',
  subscribedTopics: [
    VORA_TOPICS.RECOMMENDATION,
    VORA_TOPICS.COMPATIBILITY,
    VORA_TOPICS.FEEDBACK,
  ],
  publishedTopics: [
    VORA_TOPICS.SELECTION,
    VORA_TOPICS.SYNTHESIS,
  ],
  capabilities: [
    'voice-recommendation',
    'compatibility-analysis',
    'dimension-mapping',
    'feedback-processing',
    'archetype-matching',
  ],
  dependencies: [
    'AgentEventBus',
    'LLM (invokeLLM)',
    'Database (voras table)',
    'EmotionArchitectAgentRealtime',
  ],
  healthCheck: {
    heartbeatIntervalMs: 30_000,
    timeoutMs: 5_000,
  },
};

// =============================================================================
// UNIFIED VORA SERVICE SPECIFICATION (S2-T2)
// =============================================================================

export interface UnifiedVoraServiceSpec {
  name: 'UnifiedVoraService';
  description: string;
  methods: ServiceMethod[];
  eventBusIntegration: {
    subscribes: VoraTopic[];
    publishes: VoraTopic[];
  };
  caching: {
    strategy: string;
    ttlMs: number;
  };
}

export interface ServiceMethod {
  name: string;
  description: string;
  input: string;
  output: string;
  eventBusTopic?: VoraTopic;
}

export const UNIFIED_VORA_SERVICE_SPEC: UnifiedVoraServiceSpec = {
  name: 'UnifiedVoraService',
  description: 'Single entry point for all VORA operations — recommendation, selection, compatibility, synthesis, and feedback. Replaces scattered voraAgent.ts + voraRecommendation.ts with a unified facade.',
  methods: [
    {
      name: 'recommend',
      description: 'Get top-N VORA recommendations for a creation context using 8-dimension scoring + LLM refinement',
      input: 'VoraRecommendationPayload',
      output: 'VoraRecommendation[]',
      eventBusTopic: VORA_TOPICS.RECOMMENDATION,
    },
    {
      name: 'select',
      description: 'Confirm VORA selection for a session, lock parameters, and notify downstream agents',
      input: 'VoraSelectionPayload',
      output: '{ success: boolean; lockedParameters: VoraSynthesisPayload["parameters"] }',
      eventBusTopic: VORA_TOPICS.SELECTION,
    },
    {
      name: 'checkCompatibility',
      description: 'Evaluate compatibility between 2+ VORAs for duets/ensembles using harmonyType analysis',
      input: 'VoraCompatibilityPayload',
      output: '{ score: number; harmonyType: string; recommendation: string }',
      eventBusTopic: VORA_TOPICS.COMPATIBILITY,
    },
    {
      name: 'triggerSynthesis',
      description: 'Initiate voice synthesis pipeline with locked VORA parameters and optional lyrics',
      input: 'VoraSynthesisPayload',
      output: '{ jobId: string; estimatedDurationMs: number }',
      eventBusTopic: VORA_TOPICS.SYNTHESIS,
    },
    {
      name: 'submitFeedback',
      description: 'Record user feedback on VORA performance with per-dimension ratings for continuous improvement',
      input: 'VoraFeedbackPayload',
      output: '{ recorded: boolean; adjustments: Partial<Record<VoraDimensionKey, number>> }',
      eventBusTopic: VORA_TOPICS.FEEDBACK,
    },
  ],
  eventBusIntegration: {
    subscribes: [VORA_TOPICS.RECOMMENDATION, VORA_TOPICS.COMPATIBILITY, VORA_TOPICS.FEEDBACK],
    publishes: [VORA_TOPICS.SELECTION, VORA_TOPICS.SYNTHESIS],
  },
  caching: {
    strategy: 'LRU with TTL — cache recommendation results per (genre, emotion, energy) tuple',
    ttlMs: 300_000, // 5 minutes
  },
};

// =============================================================================
// INTEGRATION STATUS TRACKER
// =============================================================================

export interface VoraIntegrationStatus {
  task: string;
  taskId: string;
  status: 'not_started' | 'in_progress' | 'completed' | 'blocked';
  description: string;
  dependencies: string[];
  deliverables: string[];
}

export function getVoraIntegrationStatus(): VoraIntegrationStatus[] {
  return [
    {
      task: 'VoraAgentRealtime',
      taskId: 'S2-T1',
      status: 'in_progress',
      description: 'Create VoraAgentRealtime that subscribes to VORA EventBus topics and processes voice recommendation requests in real-time',
      dependencies: ['AgentEventBus (exists)', 'voraAgent.ts (exists)', 'voras DB table (exists)'],
      deliverables: [
        'VoraAgentRealtime class extending BaseAgentRealtime',
        'EventBus subscription handlers for 3 topics',
        'Heartbeat and health monitoring',
        'Integration with EmotionArchitectAgentRealtime',
      ],
    },
    {
      task: 'UnifiedVoraService',
      taskId: 'S2-T2',
      status: 'in_progress',
      description: 'Create UnifiedVoraService as single entry point for all VORA operations, replacing scattered implementations',
      dependencies: ['VoraAgentRealtime (S2-T1)', 'voraRecommendation.ts (exists)', 'voraCompatibility table (exists)'],
      deliverables: [
        'UnifiedVoraService class with 5 public methods',
        'LRU cache for recommendation results',
        'EventBus publish/subscribe integration',
        'Migration path from voraAgent.ts + voraRecommendation.ts',
      ],
    },
    {
      task: 'VORA EventBus Topics',
      taskId: 'S2-T3',
      status: 'completed',
      description: 'Define 5 VORA-specific AgentEventBus topics with typed payloads',
      dependencies: ['AgentEventBus TOPICS constant (exists)'],
      deliverables: [
        'VORA_TOPICS constant with 5 topics',
        'Typed payload interfaces for each topic',
        'VoraEventPayloadMap for type-safe event handling',
        'Integration specification with existing TOPICS constant',
      ],
    },
  ];
}

// =============================================================================
// ARCHITECTURE DOCUMENT GENERATOR
// =============================================================================

export function generateVoraArchitectureDoc(): string {
  const topicList = Object.entries(VORA_TOPICS)
    .map(([key, value]) => `  - **${key}**: \`${value}\``)
    .join('\n');

  const dimensionList = Object.entries(VORA_DIMENSIONS)
    .map(([key, dim]) => `  - **${dim.name}**: ${dim.description}`)
    .join('\n');

  const methodList = UNIFIED_VORA_SERVICE_SPEC.methods
    .map(m => `  - **${m.name}()**: ${m.description}`)
    .join('\n');

  return `# VORA Foundation Architecture — Sprint S2

## Executive Summary

The VORA Foundation sprint (S2) establishes VORA as a first-class agent within the Quantum Collective
by defining dedicated EventBus topics, a realtime agent specification, and a unified service facade.
This resolves drifts DRIFT-4, G1, G3, and G9 from the SSOT roadmap.

## 1. VORA Voice Dimensions (8 Canonical)

${dimensionList}

## 2. EventBus Topics (S2-T3)

5 dedicated topics for VORA agent communication:

${topicList}

### Topic Flow Diagram

\`\`\`mermaid
graph LR
    subgraph EventBus["AgentEventBus (Redis Pub/Sub)"]
        T1["vora:recommendation"]
        T2["vora:selection"]
        T3["vora:compatibility"]
        T4["vora:synthesis"]
        T5["vora:feedback"]
    end

    User["User / prismaCHAT"] -->|creation context| T1
    T1 -->|top-N VORAs| VoraAgent["VoraAgentRealtime"]
    VoraAgent -->|selected VORA| T2
    T2 -->|locked params| SynthesisEngine["Synthesis Pipeline"]
    User -->|duet request| T3
    T3 -->|compatibility score| VoraAgent
    SynthesisEngine -->|voice output| T4
    User -->|rating + feedback| T5
    T5 -->|dimension adjustments| VoraAgent
\`\`\`

## 3. VoraAgentRealtime (S2-T1)

**Cell**: THE_SOUL
**Subscribes to**: vora:recommendation, vora:compatibility, vora:feedback
**Publishes to**: vora:selection, vora:synthesis

### Agent Lifecycle

\`\`\`mermaid
stateDiagram-v2
    [*] --> Initializing: Agent starts
    Initializing --> Subscribing: Connect to EventBus
    Subscribing --> Ready: Subscribed to 3 topics
    Ready --> Processing: Event received
    Processing --> Ready: Event handled
    Ready --> HealthCheck: Heartbeat (30s)
    HealthCheck --> Ready: OK
    HealthCheck --> Reconnecting: Timeout
    Reconnecting --> Subscribing: Reconnected
    Reconnecting --> Offline: Max retries exceeded
    Offline --> [*]
\`\`\`

### Capabilities
- voice-recommendation
- compatibility-analysis
- dimension-mapping
- feedback-processing
- archetype-matching

### Dependencies
- AgentEventBus (Redis Pub/Sub)
- LLM (invokeLLM for AI-powered scoring)
- Database (voras table, voraCompatibility table)
- EmotionArchitectAgentRealtime (emotional context)

## 4. UnifiedVoraService (S2-T2)

${UNIFIED_VORA_SERVICE_SPEC.description}

### Methods

${methodList}

### Service Architecture

\`\`\`mermaid
graph TB
    subgraph UnifiedVoraService["UnifiedVoraService (Facade)"]
        recommend["recommend()"]
        select["select()"]
        compat["checkCompatibility()"]
        synth["triggerSynthesis()"]
        feedback["submitFeedback()"]
    end

    subgraph Backend["Backend Services"]
        LLM["LLM (invokeLLM)"]
        DB["Database (voras)"]
        Cache["LRU Cache (5min TTL)"]
    end

    subgraph EventBus["AgentEventBus"]
        Topics["5 VORA Topics"]
    end

    recommend --> LLM
    recommend --> DB
    recommend --> Cache
    select --> Topics
    compat --> LLM
    compat --> DB
    synth --> Topics
    feedback --> DB
    feedback --> Topics
\`\`\`

### Caching Strategy
- **Type**: LRU with TTL
- **Key**: (genre, emotion, energy) tuple
- **TTL**: 5 minutes (300,000ms)
- **Invalidation**: On new feedback or VORA data update

## 5. Integration with Existing Architecture

### Current State (Pre-S2)
- \`voraAgent.ts\`: Standalone recommendation function
- \`voraRecommendation.ts\`: Separate recommendation logic
- \`AgentEventBus.ts\`: No VORA-specific topics

### Target State (Post-S2)
- \`VoraAgentRealtime\`: First-class EventBus agent in THE_SOUL cell
- \`UnifiedVoraService\`: Single facade replacing scattered implementations
- \`VORA_TOPICS\`: 5 dedicated topics in AgentEventBus

### Migration Path

\`\`\`mermaid
graph LR
    subgraph Before["Pre-S2 (Scattered)"]
        VA["voraAgent.ts"]
        VR["voraRecommendation.ts"]
        EB["AgentEventBus (no VORA topics)"]
    end

    subgraph After["Post-S2 (Unified)"]
        VART["VoraAgentRealtime"]
        UVS["UnifiedVoraService"]
        EBV["AgentEventBus + 5 VORA topics"]
    end

    VA -->|"consolidate"| UVS
    VR -->|"consolidate"| UVS
    EB -->|"extend TOPICS"| EBV
    UVS -->|"uses"| VART
    VART -->|"subscribes"| EBV
\`\`\`

## 6. Gaps Resolved

| Gap ID | Description | Resolution |
|--------|-------------|------------|
| DRIFT-4 | VORA not integrated as first-class agent | VoraAgentRealtime with EventBus subscription |
| G1 | No dedicated communication channel for VORA | 5 VORA-specific EventBus topics |
| G3 | Scattered VORA implementations | UnifiedVoraService facade |
| G9 | No real-time VORA event handling | Redis Pub/Sub via AgentEventBus |

## 7. Anti-Drift Safeguards

1. **Type Safety**: All EventBus payloads are typed via VoraEventPayloadMap
2. **Single Entry Point**: UnifiedVoraService prevents new scattered implementations
3. **Health Monitoring**: VoraAgentRealtime heartbeat every 30s with 5s timeout
4. **Cache Invalidation**: Feedback triggers cache bust to prevent stale recommendations
5. **Dependency Declaration**: Explicit dependency list prevents hidden coupling
`;
}
