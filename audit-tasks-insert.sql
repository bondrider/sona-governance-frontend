-- ============================================================
-- SONA Agent Audit Report → SSOT Roadmap Task Insertion
-- Source: DOC-AUDIT-AGENTS-001 + User Strategic Notes
-- Date: 2026-02-16
-- ============================================================

-- ============================================================
-- ST1: Tracker Core & AI Engine (TRACKER bugs from screenshots)
-- Current max: ST1-T9 (35 tasks). Continue from ST1-T10.
-- NOTE: taskId may already exist with higher numbers from
-- previous inserts. Using ST1-T36 onward to be safe.
-- ============================================================

INSERT IGNORE INTO tasks_dynamic (taskId, sprintId, title, status, source, description, createdBy) VALUES
('ST1-T36', 'ST1', 'Move brain/wand icons inside sprint cards — position per screenshot red arrow', 'pending', 'DOC-AUDIT-AGENTS-001', 'The info and wand icons currently float between sprint cards. Move them inside the card header area, next to the percentage indicator, as indicated by the red arrow in the production screenshot.', 'AEGIS-1'),
('ST1-T37', 'ST1', 'Remove empty spaces in GAPS & RECOMMENDATIONS sections of sprint cards', 'pending', 'DOC-AUDIT-AGENTS-001', 'Sprint cards show large empty areas in the GAPS & RECOMMENDATIONS section (right column). Collapse empty sections or show a placeholder message when no gaps exist.', 'AEGIS-1'),
('ST1-T38', 'ST1', 'Fix SONA Music version showing unknown in production — fetch from GitHub API', 'pending', 'DOC-AUDIT-AGENTS-001', 'Production shows SONA Music version as unknown while sandbox correctly shows v0.2.41-alpha. The GitHub API call for bondrider/sonamusic latest commit/tag is failing in production. Debug and fix the productVersions endpoint.', 'AEGIS-1'),
('ST1-T39', 'ST1', 'Implement Health Score calculation algorithm — currently shows dash', 'pending', 'DOC-AUDIT-AGENTS-001', 'The Health Score KPI card shows a dash (—) in both sandbox and production. Implement a weighted calculation based on: task completion rate, blocked tasks, drift indicators, schedule slippage, and cognitive load.', 'AEGIS-1'),
('ST1-T40', 'ST1', 'Add KPI tooltip popups on icon hover — non-tech + tech explanation + dynamic reading', 'pending', 'DOC-AUDIT-AGENTS-001', 'Each KPI card icon must show a rich tooltip on hover with: (1) non-technical explanation for stakeholders, (2) technical explanation for engineers, (3) dynamic reading of the current value with context (good/warning/critical).', 'AEGIS-1'),
('ST1-T41', 'ST1', 'Ensure all AI insight prompts include tech debt elimination as mandatory instruction', 'pending', 'User-Strategic-Notes', 'All AI-generated prompts in SONA Tracker must include a mandatory clause against tech debt — both documentary and code-level. Old code must be archived, not left in active codebase.', 'AEGIS-1'),
('ST1-T42', 'ST1', 'Add Prompt-to-Manus button on every AI Insight card', 'pending', 'User-Strategic-Notes', 'Every AI insight generated in SONA Tracker must have a button that transforms it into a ready-to-use Manus prompt. Insights can target either SONA Music or SONA Tracker.', 'AEGIS-1');

-- ============================================================
-- S1: Intent Engine v2 (MUSIC — critical path for PrismaChat HiC)
-- Current max: S1-T9 (13 tasks). Continue from S1-T14.
-- ============================================================

INSERT IGNORE INTO tasks_dynamic (taskId, sprintId, title, status, source, description, createdBy) VALUES
('S1-T14', 'S1', 'PrismaChat HiC Music — Socratic conversation with Intent Engine + AI + Qdrant for lyric/music style generation', 'pending', 'User-Strategic-Notes', 'CRITICAL PATH: Enable PrismaChat HiC Music to have a Socratic conversation based on the Intent Engine, integrated with AI and Qdrant, to produce a lyric and a music style. All agents must work toward this goal. All execution, corrections, and tests must be reported inside sprints before closure gates execute.', 'AEGIS-1');

-- ============================================================
-- S5: Emotional Intelligence Module (DRIFT-3 findings)
-- Current max: S5-T6 (9 tasks). Continue from S5-T10.
-- ============================================================

INSERT IGNORE INTO tasks_dynamic (taskId, sprintId, title, status, source, description, createdBy) VALUES
('S5-T10', 'S5', 'Q17: Remove 384-dim embedding fallback — dimension mismatch causes silent RAG failures', 'pending', 'DOC-AUDIT-AGENTS-001-Q17', 'CRITICAL: EmbeddingService falls back to local all-MiniLM-L6-v2 (384-dim) when no OpenAI key available, but Qdrant now requires 3072-dim vectors. Remove fallback or create separate collection. Add startup health check validating embedding dimensions match Qdrant collection config.', 'AEGIS-1'),
('S5-T11', 'S5', 'Q21: Migrate agents to use EmotionalIntelligenceModule facade — zero agents import it currently', 'pending', 'DOC-AUDIT-AGENTS-001-Q21', 'The EIM facade (286 LOC) exists but zero agents import it. Start with EmotionArchitectAgent (1,079 LOC) which has highest emotional processing density. Create migration checklist for all agents referencing emotional processing (187 references across agents).', 'AEGIS-1'),
('S5-T12', 'S5', 'Q23: Validate EIM facade feature parity — 82% code reduction from legacy files', 'pending', 'DOC-AUDIT-AGENTS-001-Q23', 'Legacy emotional files total 1,616 LOC vs EIM facade 286 LOC. Create feature parity matrix comparing every public method. Document any intentionally removed functionality. Ensure no capability loss.', 'AEGIS-1');

-- ============================================================
-- S10: Quality, Observability & Hardening (bulk of audit findings)
-- Current max: S10-T9 (28 tasks). Continue from S10-T29.
-- ============================================================

INSERT IGNORE INTO tasks_dynamic (taskId, sprintId, title, status, source, description, createdBy) VALUES
('S10-T29', 'S10', 'Q11: Implement runtime LLM provider health checks — providers checked only at startup', 'pending', 'DOC-AUDIT-AGENTS-001-Q11', 'NexusAgent checks provider availability via process.env at registration, not at invocation. If API key becomes invalid after startup, Nexus continues routing to broken provider. Implement periodic validation (every 5 min) using CircuitBreaker from RobustnessLayer.', 'AEGIS-1'),
('S10-T30', 'S10', 'Q13: Implement per-agent per-provider LLM cost tracking and budget alerts', 'pending', 'DOC-AUDIT-AGENTS-001-Q13', 'NexusResponse includes estimatedCost and tokensUsed but no aggregation exists. With 39 agents making multiple LLM calls, a single misbehaving agent could consume entire budget. Implement cost aggregation service with alerts and hard limits per intelligence cell.', 'AEGIS-1'),
('S10-T31', 'S10', 'Q16: Centralize Qdrant URL configuration — hardcoded fallback in 5 separate files', 'pending', 'DOC-AUDIT-AGENTS-001-Q16', 'The Qdrant production URL appears as fallback in BaseAutonomousAgent, SocraticEngine, ProductionAlertService, QdrantService, and RAGCacheService. Create single QdrantConfig module. All consumers import from this single source.', 'AEGIS-1'),
('S10-T32', 'S10', 'Q31: Integrate Prometheus metrics export — ObservabilityLayer data trapped in process', 'pending', 'DOC-AUDIT-AGENTS-001-Q31', 'ObservabilityLayer.ts (739 LOC) exists but no prom-client dependency found. Without external metrics export, all observability data is lost on process crash. Integrate prom-client for Prometheus-compatible export.', 'AEGIS-1'),
('S10-T33', 'S10', 'Q32: Integrate OpenTelemetry SDK for distributed tracing backend', 'pending', 'DOC-AUDIT-AGENTS-001-Q32', 'DistributedTracing.ts exists but no tracing backend dependency found. Integrate OpenTelemetry SDK for standardized trace export. Essential for debugging multi-agent interactions.', 'AEGIS-1'),
('S10-T34', 'S10', 'Q36: Validate all 39 agents use RobustnessLayer — ensure no agent bypasses circuit breakers', 'pending', 'DOC-AUDIT-AGENTS-001-Q36', 'RobustnessLayer provides CircuitBreaker, RateLimiter, retryWithBackoff. Available via BaseAutonomousAgent but unclear if each agents processTask() actually wraps LLM calls. Audit all 39 agents. Consider making invokeLLM() automatically apply circuit breaker.', 'AEGIS-1'),
('S10-T35', 'S10', 'Q37: Chaos engineering tests for SwarmHealingManager — only 41 test lines for 800 LOC', 'pending', 'DOC-AUDIT-AGENTS-001-Q37', 'SwarmHealingManager.ts is 800 LOC but SwarmHealing.test.ts has only 41 test lines. Implement chaos tests: inject agent crashes, LLM timeouts, Qdrant unavailability. Verify healing manager responds correctly without entering healing loops.', 'AEGIS-1'),
('S10-T36', 'S10', 'Q40: Add dedicated Qdrant circuit breaker — raw fetch without protection', 'pending', 'DOC-AUDIT-AGENTS-001-Q40', 'Qdrant calls in BaseAutonomousAgent use raw fetch() without circuit breaker wrapping. If Qdrant becomes unavailable, every agent calling searchKnowledgeBase() experiences timeouts. Wrap all Qdrant calls in dedicated circuit breaker. Return empty results with degradation warning when circuit is open.', 'AEGIS-1'),
('S10-T37', 'S10', 'Q41-Q43: Implement behavioral eval suite — test coverage ratio 1:146 (target 1:3)', 'pending', 'DOC-AUDIT-AGENTS-001-Q41', 'CRITICAL: 18 test files with ~493 test lines for 72K+ LOC agents. Zero behavioral evaluation suites exist. Adopt Anthropic eval framework with code-based + model-based + human graders. Priority: Maestro eval suite (50+ tests), then Nexus, SocraticEngine, EmotionArchitect, QualityAgent.', 'AEGIS-1'),
('S10-T38', 'S10', 'Q44: Implement prompt versioning system — no rollback capability for prompt regressions', 'pending', 'DOC-AUDIT-AGENTS-001-Q44', 'Agent prompts embedded directly in source files with no versioning. Extract all agent prompts into dedicated prompts/ directory with version-controlled files. Implement prompt registry tracking which version each agent uses.', 'AEGIS-1'),
('S10-T39', 'S10', 'Q15: Add per-call LLM timeout with AbortController — agents can hang on slow providers', 'pending', 'DOC-AUDIT-AGENTS-001-Q15', 'No explicit per-call timeout found in agent layer for LLM calls. A slow provider could cause agent to hang indefinitely. Implement configurable timeout: 30s standard, 120s long-form. Use AbortController with fetch.', 'AEGIS-1'),
('S10-T40', 'S10', 'Q53: Implement global backpressure/admission control — no protection against task queue overflow', 'pending', 'DOC-AUDIT-AGENTS-001-Q53', 'No global admission control found. maxConcurrentTasks per agent provides local throttling only. Without backpressure, system accepts tasks faster than processing capacity, leading to unbounded queue growth and crash. Implement global admission controller rejecting tasks above 80% capacity.', 'AEGIS-1');

-- ============================================================
-- S12: Agent Rationalization & Taxonomy (agent consolidation)
-- Current max: S12-T8 (9 tasks). Continue from S12-T10.
-- ============================================================

INSERT IGNORE INTO tasks_dynamic (taskId, sprintId, title, status, source, description, createdBy) VALUES
('S12-T10', 'S12', 'Q2: Audit Development cell — only 1 agent, user confirms 10+ developer profiles existed', 'pending', 'DOC-AUDIT-AGENTS-001-Q2', 'User confirms Development cell previously had 10+ agents with human names (product manager, backend dev, frontend dev, etc). These were consolidated but may have lost capabilities. Validate all code and documentation. Identify missing agents across ALL cells. Consolidate duplications into SONA Collective Realtime — never lose functionality.', 'AEGIS-1'),
('S12-T11', 'S12', 'Q3: Extract shared logic from Realtime agent variants — 77 files violate DRY', 'pending', 'DOC-AUDIT-AGENTS-001-Q3', 'Every agent has standard + Realtime variant doubling codebase to 77 files. Extract shared logic into base class or mixin. Realtime agents should only contain WebSocket/streaming-specific differences. Archive old non-Realtime agents after consolidation.', 'AEGIS-1'),
('S12-T12', 'S12', 'Q6: Fix registerAllAgents.ts JSDoc count mismatch (38 vs 39) + add compile-time assertion', 'pending', 'DOC-AUDIT-AGENTS-001-Q6', 'Documentation says 38 agents but code registers 39. Add compile-time assertion validating count matches documentation. Indicative of broader documentation drift pattern.', 'AEGIS-1'),
('S12-T13', 'S12', 'Q10: Implement formal agent deprecation process with versioning flags', 'pending', 'DOC-AUDIT-AGENTS-001-Q10', 'No deprecation mechanism found. Add deprecated:boolean and deprecatedSince:string to AgentRegistration. Deprecated agents receive tasks but log warnings and route to replacement. Essential for safe agent removal.', 'AEGIS-1'),
('S12-T14', 'S12', 'Archive all legacy non-Realtime agent code — move to archive, remove from active codebase', 'pending', 'User-Strategic-Notes', 'After consolidation into SONA Collective Realtime with EventBus and Redis, ALL old code must be moved to an archive directory and removed from the active codebase. No dead code in production. This is a mandatory tech debt elimination task.', 'AEGIS-1'),
('S12-T15', 'S12', 'Normalize all agent names, function names, and object designations per best practices', 'pending', 'User-Strategic-Notes', 'All prompts and analysis must include instruction to normalize names and designations according to best practices for all object types: agents, functions, services, modules, etc. Create naming convention document and enforce across codebase.', 'AEGIS-1');

-- ============================================================
-- S14: Cognitive Architecture Enhancement
-- Current max: S14-T5 (6 tasks). Continue from S14-T7.
-- ============================================================

INSERT IGNORE INTO tasks_dynamic (taskId, sprintId, title, status, source, description, createdBy) VALUES
('S14-T7', 'S14', 'Q1: Replace global state DI with formal ServiceContainer — (global as any).runtime pattern', 'pending', 'DOC-AUDIT-AGENTS-001-Q1', 'BaseAutonomousAgent uses (global as any).runtime for service discovery in 4+ locations. Introduce formal ServiceContainer/DependencyInjector passed to each agent constructor. Enables proper mocking in tests and makes dependencies explicit.', 'AEGIS-1'),
('S14-T8', 'S14', 'Q4: Document Orchestrator vs Supervisor contract — overlapping responsibilities (706+691 LOC)', 'pending', 'DOC-AUDIT-AGENTS-001-Q4', 'AgentOrchestrator.ts and AgentSupervisor.ts both handle agent lifecycle. Document exact contract. Implement formal state machine both components respect. Prevent conflicting decisions.', 'AEGIS-1'),
('S14-T9', 'S14', 'Q7: Add graceful agent registration failure handling — single failure should not crash runtime', 'pending', 'DOC-AUDIT-AGENTS-001-Q7', 'No try-catch around individual registrations in registerAllAgents.ts. Wrap each in try-catch, log failures, continue registering. Add health check reporting which agents failed.', 'AEGIS-1'),
('S14-T10', 'S14', 'Q26-Q30: Implement delegation telemetry + loop detection + dead letter replay', 'pending', 'DOC-AUDIT-AGENTS-001-Q26', 'Multiple inter-agent communication gaps: no delegation telemetry, no infinite loop detection (max depth 5 + visited-agents set), DeadLetterQueue has no replay mechanism. Implement all three. Add delegation frequency/success metrics per agent pair.', 'AEGIS-1'),
('S14-T11', 'S14', 'Q27: Verify Redis availability in Railway production — EventBus may be in polling fallback', 'pending', 'DOC-AUDIT-AGENTS-001-Q27', 'REDIS_URL points to localhost:6379 which would not work in Railway. If Redis unavailable, all inter-agent communication falls back to database polling (seconds vs milliseconds latency). Verify and provision Redis if needed.', 'AEGIS-1'),
('S14-T12', 'S14', 'Q39: Implement write-ahead log for in-flight task recovery on agent crash', 'pending', 'DOC-AUDIT-AGENTS-001-Q39', 'PersistentStateLayer.ts (527 LOC) manages state but crash recovery for in-flight tasks not found. Implement WAL pattern: persist task state before each step, resume from last checkpoint on recovery.', 'AEGIS-1');

-- ============================================================
-- ST2: Governance RFC & Document Intelligence (TRACKER)
-- Current max: ST2-T8 (9 tasks). Continue from ST2-T9.
-- ============================================================

INSERT IGNORE INTO tasks_dynamic (taskId, sprintId, title, status, source, description, createdBy) VALUES
('ST2-T9', 'ST2', 'All AI prompts must include mandatory naming normalization and tech debt elimination clauses', 'pending', 'User-Strategic-Notes', 'Every AI-generated prompt in SONA Tracker must include: (1) instruction to normalize names/designations per best practices, (2) strong clause against tech debt — documentary and code-level. Old code must be archived, not left in active codebase.', 'AEGIS-1'),
('ST2-T10', 'ST2', 'Q14: Implement model registry — hardcoded model names prevent easy upgrades', 'pending', 'DOC-AUDIT-AGENTS-001-Q14', 'NexusAgent hardcodes model names like claude-3-5-sonnet-20241022. Move model identifiers to env vars or config service. Implement model registry mapping logical names (best-reasoning) to specific versions.', 'AEGIS-1');

-- ============================================================
-- Verify insertion counts
-- ============================================================
SELECT sprintId, COUNT(*) as newTasks FROM tasks_dynamic WHERE source LIKE 'DOC-AUDIT%' OR source LIKE 'User-Strategic%' GROUP BY sprintId ORDER BY sprintId;
