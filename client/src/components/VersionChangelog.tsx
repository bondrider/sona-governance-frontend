import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ChevronUp, ChevronDown, Copy, Check, Tag, Calendar, GitCommit } from "lucide-react";
import { useState, useCallback } from "react";

interface VersionEntry {
  version: string;
  date: string;
  commitHash?: string;
  changes: string[];
}

/**
 * SONA Sprint Tracker — Version Changelog
 * Hardcoded changelog entries updated by Manus at each checkpoint.
 * Displayed as a collapsible floating widget in the bottom-right corner.
 */
const CHANGELOG: VersionEntry[] = [
  {
    version: "V0.2.49",
    date: "2026-02-16",
    commitHash: "8c5d8df",
    changes: [
      "FEAT: S1-T14 PrismaChat HiC Music Integration — post-approval addendum to Sprint S1",
      "FEAT: GAP 1 — RAG/Qdrant context injection into SocraticEngine.generateSocraticResponse (all responses now RAG-enhanced)",
      "FEAT: GAP 2 — InteractiveKeywords widget below last assistant message in PrismaChat (full Socratic feedback loop)",
      "FEAT: GAP 3 — IntentEngineAgentRealtime redirected from prismaUnifiedIntentEngine to intentEngineAdapter",
      "FEAT: GlobalConfirmBar → AdvancedStylePicker → auto-send composed phrase back to chat",
      "DOC: ADR_S1_T14_PRISMACHAT_HIC_INTEGRATION.md — architectural decision record with 3 gaps documented",
      "SSOT: S1-T14 added to Sprint S1 task list (14 tasks, post-approval addendum)",
      "TEST: 0 new failures introduced in sonamusic (2 pre-existing in prismaChat.intentEngine.test.ts)",
    ],
  },
  {
    version: "V0.2.48",
    date: "2026-02-16",
    commitHash: "pending",
    changes: [
      "FEAT: Execute button (▶) next to Copy in TaskPromptDialog — sends prompt directly to Manus",
      "FEAT: 3-step execution flow: Copy to clipboard → Notify project owner → Open Manus deep-link",
      "FEAT: AlertDialog confirmation with visual step-by-step explanation before execution",
      "FEAT: Execution status auto-updates prompt_history record (generated → executed)",
      "FEAT: Tooltips on Copy and Execute buttons with descriptive action summaries",
      "FEAT: Owner notification with task context (sprint, complexity, methodology)",
      "FEAT: Button state management: Play → Loader2 spinner → CheckCircle2 (Sent)",
      "FEAT: Security: noopener/noreferrer on Manus deep-link, best-effort notification",
      "TEST: 35 new vitest tests for execute prompt flow (confirmation, steps, states, security)",
    ],
  },
  {
    version: "V0.2.47",
    date: "2026-02-16",
    commitHash: "pending",
    changes: [
      "FEAT: Generate Manus Prompt button (✨) on every task row in SprintDetail",
      "FEAT: TaskPromptDialog with 4-tab viewer (Full Prompt / Methodology / Anti-Drift / Validation)",
      "FEAT: AEGIS-1 Anti-Drift Prompt Engine — 20 theoretical frameworks (neuroscience, PNL, systems theory, game theory)",
      "FEAT: 10 anti-drift mechanisms (architectural anchoring, dependency chain validation, file evolution tracking, etc.)",
      "FEAT: 8 post-execution obligations (update tracker DB, save prompt, run tests, update version, etc.)",
      "FEAT: 8 prompt engineering methodologies (CoT, ToT, ReAct, Meta-Prompting, KERNEL, etc.)",
      "FEAT: Execution status tracking (generated → copied → executed → verified/failed) with DB persistence",
      "FEAT: Auto-save generated prompts to prompt_history with full metadata",
      "FEAT: Copy-to-clipboard with toast notification for Manus dialogue paste",
      "FEAT: Context preview panel showing sprint, horizon, dependencies, sibling tasks, related gaps",
      "FIX: v031Features tests updated for evolving version and assignee patterns",
      "TEST: 58 new vitest tests for task prompt generation (input validation, context building, anti-drift, frameworks)",
    ],
  },
  {
    version: "V0.2.46",
    date: "2026-02-16",
    commitHash: "pending",
    changes: [
      "SPRINT: ST4 (Collaboration & Notifications) — ALL 15 tasks COMPLETED (100%)",
      "FEAT: ST4-T6 — Stale bucket list item alerts with 3-level auto-escalation (30d→owner, 45d→squad lead, 60d→product owner)",
      "FEAT: ST4-T6 — Configurable staleness thresholds + dailyCron integration for automated scanning",
      "FEAT: ST4-T10 — Deployment History status filter (All/Success/Failed/Deploying/Building) + time range filter (All/24h/7d/30d)",
      "FEAT: ST4-T10 — Refresh button with loading state + Clear Filters button",
      "FEAT: ST4-T9 — ExportRoadmapDialog with Markdown/PDF format selection + S3 upload",
      "FEAT: ST4-T9 — Export button integrated into Home page filters section",
      "FEAT: ST4-APPROVAL — Sprint Approval Gate with immutable audit trail",
      "FEAT: ST4-APPROVAL — /sprint-approval/:id page with sprint summary, task breakdown, two-step confirmation",
      "FEAT: ST4-APPROVAL — sprint_approvals DB table with audit data snapshots",
      "FEAT: ST4-APPROVAL — Approval Gate link from SprintDetail hero section",
      "FIX: WsNotification interface generalized to support stale alerts + approval notification types",
      "TEST: 115 new vitest tests (staleAlerts: 22, deploymentHistory: 22, exportRoadmap: 27, sprintApproval: 44)",
    ],
  },
  {
    version: "V0.2.45",
    date: "2026-02-16",
    commitHash: "pending",
    changes: [
      "FEAT: Critical Path Visualization — /critical-path page with SVG force-directed graph",
      "FEAT: Sprint node coloring by status (green/cyan/gray) + critical path in red",
      "FEAT: Bottleneck detection with dashed yellow outlines + top-5 table",
      "FEAT: Conflict sidebar with 42 dependency conflicts and health score",
      "FEAT: S2 VORA Foundation — 5 EventBus topics (vora:recommendation/selection/compatibility/synthesis/feedback)",
      "FEAT: VoraAgentRealtime spec — THE_SOUL cell, 5 capabilities, health check config",
      "FEAT: UnifiedVoraService spec — 5 methods with EventBus integration + LRU caching",
      "FEAT: 8 canonical VORA voice dimensions (temperature/presence/texture/spectralRange/etc.)",
      "FEAT: VORA architecture document with 4 Mermaid diagrams + gap resolution table",
      "TEST: 41 new VORA Foundation tests, 777 total passing",
    ],
  },
  {
    version: "V0.2.44",
    date: "2026-02-16",
    commitHash: "pending",
    changes: [
      "FEAT: ST1-T32 — GitHub Action version-bump.yml + bump-version.sh auto-sync",
      "FEAT: ST1-T41 — Mandatory tech debt elimination instruction in all AI prompt templates",
      "FEAT: ST1-T42 — Prompt-to-Manus button on AI Insight cards (clipboard copy + toast)",
      "FEAT: ST1-T49 — Dependency adjacency list + critical path detection (Kahn's algorithm)",
      "FEAT: ST1-T9 — Cross-Action Dependency Resolver with 4 conflict detectors + health score",
      "AUDIT: ST1-T48 — getSprintSummary migration audit (18 calls, 12 tests, no regression)",
      "VERIFIED: ST1-T44, ST1-T50, ST1-T8 already implemented in previous versions",
      "TEST: 62 new vitest tests across 6 modules",
    ],
  },
  {
    version: "V0.2.43",
    date: "2026-02-16",
    commitHash: "pending",
    changes: [
      "FEAT: Least-to-Most Decomposition (ST1-T46) — 3-step MoSCoW chain: State→Gaps→Suggestions",
      "FEAT: Self-Consistency Voting (ST1-T47) — 3 parallel LLM calls with Jaccard majority merge",
      "FEAT: L2M-SC pipeline module (server/leastToMostSC.ts) with full type contracts",
      "FEAT: tRPC endpoint trpc.aiBucketList.generateL2MSC for Bucket List integration",
      "FEAT: L2M-SC button + results panel in Bucket List UI with confidence badges",
      "DOC: Technical architecture document DOC-L2MSC-001 added to /documents",
      "TEST: 18 vitest tests for selfConsistencyMerge, type contracts, edge cases",
      "SCIENCE: Based on Zhou et al. 2022 (ICLR 2023) + Wang et al. 2022 (ICLR 2023)",
    ],
  },
  {
    version: "V0.2.42",
    date: "2026-02-16",
    commitHash: "pending",
    changes: [
      "FIX: Sprint Prompt Generator JSON parse error — 'Bad escaped character at position 14372' on ST1",
      "FIX: Hardened safeParseLLM with invalid escape sequence handling (\\a, \\v, \\x, \\0, \\' etc.)",
      "FIX: Two-phase JSON parse — character-level sanitizer + aggressive regex fallback",
      "FIX: KPI tooltip transparency — replaced 5% opacity backgrounds with solid opaque hex colors",
      "FIX: Tooltip text readability — explicit white/gray text colors, 14-15px font sizes, border-2 + shadow-lg",
      "TEST: 12 new vitest tests for invalid escape sequence handling in safeParseLLM",
      "TEST: All 649 tests passing, 0 failures",
    ],
  },
  {
    version: "V0.2.41",
    date: "2026-02-16",
    commitHash: "pending",
    changes: [
      "FIX: Production crash on sprint pages — 'new' status missing from TaskStatus type and statusConfig objects",
      "FIX: Added 'new' status to TaskStatus union type in shared/sprintTypes.ts and client/src/lib/sprints.ts",
      "FIX: Added 'new' entry to statusConfig in SprintDetail.tsx with Sparkles icon and cyan styling",
      "FIX: Added 'new' to z.enum validators in task create/update tRPC procedures",
      "FIX: Added 'new' to bulk update and dropdown status selectors in SprintDetail.tsx",
      "FIX: Added 'status:new' to GitHub sync STATUS_LABELS",
      "TEST: Increased timeout for prompt evolution DB-dependent tests (5s → 15s)",
      "TEST: Made feedback metrics assertion resilient to clean DB state",
    ],
  },
  {
    version: "V0.2.40",
    date: "2026-02-16",
    commitHash: "pending",
    changes: [
      "FEATURE: Self-Evolving Prompt Engine — SCOPE Framework implementation with prompt versioning and auto-evolution",
      "FEATURE: Feedback Loop UI — accept/reject/modify buttons on MoSCoW suggestion cards with prompt version badge",
      "DB: prompt_evolution_versions table — versioned system prompts with metrics and lineage tracking",
      "DB: prompt_feedback table — records user accept/reject/modify signals per suggestion",
      "AI: buildStructuredContext() replaces flat getSprintSummary() — enriches AI context with feedback patterns",
      "AI: Evolution threshold (10 events) with auto-skip when accept rate > 85%",
      "TEST: 24 vitest tests for prompt evolution engine (seeding, feedback, metrics, dashboard, content quality)",
      "DATA: Resolution Path A tasks marked completed in SSOT — DOC-RESOLUTION-PATH-A inserted",
      "FIX: DRIFT-3 test made resilient to LLM output variation",
    ],
  },
  {
    version: "V0.2.39",
    date: "2026-02-16",
    commitHash: "pending",
    changes: [
      "DOC: TRACKER-1 Ecosystem Reference Analysis — 5 independent resolution paths with 8 Mermaid diagrams",
      "DATA: 15 new TRACKER-1 tasks inserted into SSOT (10 in ST1, 5 in S12) — total 239 tasks across 20 sprints",
      "FEATURE: Formal TRACKER-1 through TRACKER-4 gap definitions added to gapDescriptions.ts",
      "AI: Resolution Path A — Self-Evolving Prompt Engine using SCOPE Framework (Pei et al., 2025)",
      "AI: Resolution Path B — Structured Context Graph replacing flat getSprintSummary()",
      "INFRA: Resolution Path C — Real-time SSoT Sync via GitHub Webhooks with HMAC verification",
      "MUSIC: Resolution Path D — Agent Prompt Registry for 38 sonamusic agents",
      "MUSIC: Resolution Path E — SharedOntology upgrade to Living Knowledge Graph",
      "DOC: Self-Evolving Self-Consistency cross-validation with CoT and Least-to-Most reasoning",
      "DOC: 5 beyond-scope findings (Patent potential, Predictive Governance, Agent Self-Audit, Stakeholder analysis)",
    ],
  },
  {
    version: "V0.2.38",
    date: "2026-02-16",
    commitHash: "pending",
    changes: [
      "DOC: SONA Agent Quality Audit Report — 55 critical questions, 6 CRITICAL findings, 20 HIGH, 21 MEDIUM across 11 domains",
      "DATA: 35 new audit-derived tasks inserted into SSOT sprints (189→224 tasks, 20 sprints)",
      "FIX: SprintCard layout — brain/wand icons moved inside card header, empty spaces removed",
      "FEATURE: Health Score KPI — weighted composite (TaskCompletion 30%, Blocked 15%, Stabilization 20%, Sprint 15%, Scope 10%, Docs 10%)",
      "FEATURE: KPI tooltip popups — non-tech explanation + technical detail + dynamic reading per card",
      "FIX: SONA Music version 'unknown' in production — GitHub PAT renewed, regex fixed for ghp_ tokens",
      "INFRA: GitHub token regex broadened from ghu_ to gh[a-z]_ pattern for future token format changes",
    ],
  },
  {
    version: "V0.2.37",
    date: "2026-02-16",
    commitHash: "7a5e5c62",
    changes: [
      "FEATURE: DRIFT-3 — EmotionalIntelligenceModule facade consolidating 5 fragmented files (2437 lines) into unified API",
      "INFRA: Qdrant migration 384-dim → 3072-dim (text-embedding-3-large) executing on production (7817 points)",
      "FEATURE: sonamusic auto-versioning fix — husky v9 pre-commit hook now syncs version.ts + package.json (v0.2.37-alpha)",
      "DOC: DRIFT-3 Architecture document with 10 Mermaid diagrams (DOC-DRIFT3-001)",
      "DOC: Qdrant Migration document with 7 Mermaid diagrams (DOC-QDRANT-001)",
      "SPRINT: S5-T11 (EIM facade) completed, S5-T12 (agent migration) pending",
      "SPRINT: ST1-T33 (Qdrant migration) in-progress, ST1-T34 (keyword ingestion) pending",
      "DATA: 189 total tasks across 20 sprints, 42% overall progress",
    ],
  },
  {
    version: "V0.2.36",
    date: "2026-02-16",
    commitHash: "064d2297",
    changes: [
      "FIX: Document download — replaced window.open with Blob+anchor download pattern for actual file download",
      "FIX: 23 preexisting test failures — updated task counts (163→183), version badge assertions, LLM format handling",
      "FEATURE: SONA Music auto-versioning — husky v9 pre-commit hook + bump-version.sh (v0.2.36-alpha)",
      "FEATURE: GitHub Action version-bump.yml as CI/CD safety net for versioning",
      "DOC: SONA Music Auto-Versioning System document with 10 Mermaid diagrams (DOC-VERS-001)",
      "SPRINT: ST1-T31 (auto-versioning fix) completed, ST1-T32 (GitHub Action) pending",
      "DATA: 185 total tasks across 20 sprints (183 + 2 new versioning tasks)",
    ],
  },
  {
    version: "V0.2.32",
    date: "2026-02-15",
    commitHash: "pending",
    changes: [
      "FEATURE: Easy Create UX — removed duplicate bottom pills, added OK confirm button with summary sentence composer",
      "FEATURE: Pill selections now accumulate (pendingSelections state) instead of sending each click as a separate message",
      "FEATURE: OK button composes natural language summary from all selected categories and sends as single user message",
      "FIX: CSP directives for Tone.js — worker-src/child-src blob:, font-src data:/blob:, script-src blob:",
      "FIX: Eliminates 4 console CSP violations (font woff2 base64, worker blob, AudioContext)",
      "SPRINT: S1-T9 (Easy Create UX) and S10-T27 (CSP fix) added and completed",
      "SPRINT: Sprint Approval Gates (20) added to all sprints — 174 total tasks",
      "DOC: Anti-Drift Consolidated Work Plan with 7 Mermaid diagrams and horizon gating",
    ],
  },
  {
    version: "V0.2.31",
    date: "2026-02-15",
    commitHash: "pending",
    changes: [
      "FIX: KPI Sprint Progress now shows 5% (1/20 sprints done) — was misleadingly showing 44% which is the task completion rate",
      "FIX: DashboardKPI separates Sprint Completion (5%) from Task Progress (44%) into distinct cards",
      "FIX: Sprint card grid uses explicit 2-column layout — eliminates phantom empty columns from auto-fit",
      "FIX: Brain/Wand AI buttons moved OUTSIDE sprint cards — no more overlap with percentage badge",
      "FIX: SSE state changes no longer logged as errors — removed 500+ noise entries flooding error log",
      "FIX: PDF/Roadmap export uses production-compatible Markdown with Mermaid code blocks (no sandbox-only utilities)",
      "FEATURE: Drift Alert System — AI analysis prompt generator with clipboard copy",
      "FEATURE: Drift Alert System — Manus instruction generator for automated remediation",
      "FIX: Error capture system now surfaces real frontend/backend errors (not just SSE reconnection noise)",
      "DOC: V0.2.31 execution report with Mermaid architecture diagrams",
    ],
  },
  {
    version: "V0.2.30",
    date: "2026-02-15",
    commitHash: "pending",
    changes: [
      "FIX: KPI calculations corrected — 68/154 tasks (44%), was showing 50/141 (35%)",
      "FIX: SSOT Master Roadmap now dynamic — reads live sprint/task counts instead of hardcoded values",
      "FEATURE: ST4-T9 Export roadmap to Markdown/PDF with Mermaid diagrams",
      "FEATURE: Version badge auto-reads from shared/version.ts (no more hardcoded strings)",
      "FEATURE: Sprint card search filter on dashboard",
      "FIX: Database seed script syncs all 154 tasks from sprints.ts",
      "DOC: V0.2.30 execution report with comprehensive Mermaid architecture diagrams",
    ],
  },
  {
    version: "V0.2.29",
    date: "2026-02-15",
    commitHash: "pending",
    changes: [
      "FIX: Version badge now shows V0.2.29 (was stuck at V0.2.26)",
      "FIX: Sprint cards responsive grid — auto-fill with minmax, no white space gaps",
      "Sprint card layout fills available horizontal space across all screen sizes",
    ],
  },
  {
    version: "V0.2.28",
    date: "2026-02-15",
    commitHash: "fbcc5046",
    changes: [
      "FIX: Brain/Wand buttons no longer overlap 100% progress indicator",
      "FIX: KPI macro panels moved to dedicated analytics row above sprint cards",
      "FEATURE: Mermaid diagram rendering in Sprint Prompt Generator (Wand)",
      "FEATURE: GitHub Push-to-Task webhook — Closes/Fixes/Resolves [S1-T1] in commits auto-complete tasks",
      "DOC: V0.2.28 execution report with 4 Mermaid architecture diagrams",
      "Tasks added: ST1-T26, ST1-T27, ST1-T28, ST4-T14",
    ],
  },
  {
    version: "V0.2.27",
    date: "2026-02-15",
    commitHash: "4d14a37a",
    changes: [
      "FIX: S1 sprint now shows 100% and 8/8 tasks (DB task_status_overrides corrected)",
      "FIX: Brain/Wand buttons horizontal layout (flex-row instead of flex-col)",
      "SONA Music v0.2.28-alpha: Occasion picker isLast fix, funeral mapping, anti-contradiction rules",
    ],
  },
  {
    version: "V0.2.26",
    date: "2026-02-15",
    commitHash: "d1ddcd37",
    changes: [
      "SPRINT S1 COMPLETED: Intent Engine v2 unified architecture — all 8 tasks done",
      "DOC-011: S1 Execution Report created in /documents with full technical documentation",
      "S1 sprint data updated to 100% complete in SONA Tracker",
      "Version badge updated to V0.2.26",
    ],
  },
  {
    version: "V0.2.25",
    date: "2026-02-15",
    commitHash: "d1ddcd37",
    changes: [
      "SONA Tracker: Sprint S1 marked as 100% complete with all 8 tasks completed",
      "Sprint data updated: S1 status → completed, progress → 100%",
      "All S1 tasks marked as completed with execution notes",
    ],
  },
  {
    version: "V0.2.24",
    date: "2026-02-15",
    commitHash: "383d379d",
    changes: [
      "FIX: JSON parsing error 'Bad control character in string literal' in Sprint Prompt Generator",
      "Rewrote safeParseLLM with character-by-character walker to escape raw \\n, \\t, \\r inside JSON strings",
      "12 new unit tests for safeParseLLM covering edge cases (nested strings, unicode, escaped chars)",
      "128 total tests passing (12 safeParseLLM + 115 sprints + 1 auth)",
    ],
  },
  {
    version: "V0.2.23",
    date: "2026-02-15",
    commitHash: "5bc5ec15",
    changes: [
      "FIX: AI button click propagation — Brain/Wand buttons on sprint cards no longer navigate away",
      "SprintCard restructured: AI buttons positioned outside Link wrapper with absolute positioning + z-10",
      "SprintPromptGenerator: replaced nested DialogTrigger>Tooltip>TooltipTrigger>Button chain with controlled Dialog pattern",
      "All 3 AI features verified end-to-end: SprintAIPopup, SprintPromptGenerator, AI Insights",
    ],
  },
  {
    version: "V0.2.22",
    date: "2026-02-15",
    commitHash: "pending",
    changes: [
      "MULTI-PROVIDER LLM ENGINE: OpenAI GPT-4o-mini (primary) → OpenRouter Gemini 2.0 Flash → Forge Gemini 2.5 Flash → Claude 3.5 Haiku",
      "Automatic fallback chain: if provider 1 fails/timeouts, tries provider 2, then 3, then 4",
      "response_format: { type: 'json_object' } RESTORED — OpenAI/OpenRouter support it natively",
      "Smart format routing: json_object sent to supporting providers, stripped for Forge/Claude",
      "ROOT CAUSE: Forge/Gemini hangs with json_object on complex prompts — now bypassed via OpenAI primary",
      "Per-provider timeouts: OpenAI/OpenRouter 60s, Forge 90s, Claude 60s",
      "Detailed per-provider logging: URL, status, timing, tokens, error per attempt",
      "llmHealthCheck tests ALL providers and reports status/timing for each",
      "Anthropic Claude adapter: converts OpenAI format to/from Anthropic Messages API",
      "New env vars: OPENAI_API_KEY, CLAUDE_API_KEY, OPENROUTER_GLM_KEY",
      "17 new multi-provider tests covering engine structure, providers, timeouts, fallback",
    ],
  },
  {
    version: "V0.2.21",
    date: "2026-02-15",
    commitHash: "pending",
    changes: [
      "AI PRODUCTION FIX: Enhanced invokeLLM with detailed request/response logging (URL, status, timing, error)",
      "New llmHealth diagnostic endpoint — test LLM connectivity from production UI",
      "Fetch timeout increased 90s→120s with robust AbortController error handling",
      "HAMBURGER MOVED: Menu button now on left side of header (standard UX position)",
      "SSE STATE TRACKING: All SSE connection state transitions logged to Error Log with metadata",
      "NEW: Sprint Prompt Generator — Wand icon on sprint cards generates comprehensive Manus execution prompts",
      "Prompts include anti-drift guards, interdependencies, execution order, validation checklists",
      "Generated prompts auto-saved to prompt history database",
      "Genius Prompt V2 documentation: 10 scientific disciplines, 8 prompting techniques, 10 genius inspirations",
      "SprintPromptGenerator uses useAsyncJob hook with SSE-accelerated polling",
      "28 new tests in v0221.test.ts covering all V0.2.21 features",
    ],
  },
  {
    version: "V0.2.20",
    date: "2026-02-15",
    commitHash: "pending",
    changes: [
      "AI/LLM FIX: Replaced all 15 strict json_schema response_format blocks with json_object — 5-10x faster LLM responses",
      "New safeParseLLM() helper: strips markdown fences, control characters, trailing commas from LLM JSON output",
      "Replaced 23 JSON.parse calls with safeParseLLM for robust LLM output handling across all AI mutations",
      "Fetch timeout reduced 180s\u219290s (json_object mode eliminates schema validation overhead)",
      "Job timeout reduced 300s\u2192180s (accommodates 90s fetch + 1 retry + backoff)",
      "BUCKET LIST RESTORE: Added action bar with 'AI MoSCoW', 'Prompt \u2192 Items', and 'Add Suggestion' toggle buttons",
      "Buttons have descriptive tooltips explaining each AI feature in Portuguese",
      "Root cause analysis: gemini-2.5-flash with strict:true + additionalProperties:false on nested schemas caused 60-180s latency",
      "6 new tests in llm-json-object.test.ts verifying json_object migration",
      "Updated v029Stabilization.test.ts for new timeout values (90s fetch, 180s job)",
    ],
  },
  {
    version: "V0.2.19",
    date: "2026-02-15",
    commitHash: "pending",
    changes: [
      "AI/LLM FIX: Fetch timeout 90s→180s, retries 3→1, job timeout 120s→300s — LLM calls now have time to complete",
      "Frontend poll timeout extended to 360s to match server-side job timeout",
      "ERROR LOG ARCHIVE: New 'Archive & Clear' button — saves all errors to archive table before clearing",
      "New errorLogArchives DB table + listArchives/archiveAll tRPC endpoints",
      "AI ERROR CAPTURE: useAsyncJob now reports all AI failures to error log (submit, poll, timeout)",
      "Errors tagged with source 'ai-engine-failure' and severity based on failure type",
      "SSE STABILITY: Server sends named 'heartbeat' events (not just SSE comments)",
      "New /api/sse/ping keep-alive endpoint — client pings if no heartbeat for 15s",
      "Disconnect grace period increased 4s→8s, stale timeout reduced 50s→25s",
      "Browser auto-reconnect given 2s before showing 'reconnecting' status",
    ],
  },
  {
    version: "V0.2.18",
    date: "2026-02-15",
    commitHash: "pending",
    changes: [
      "STABILIZATION: Unified SSE connection — single EventSource via SseProvider (was 2 competing connections)",
      "SSE heartbeat reduced to 10s (was 15s) with retry:5000 directive for faster reconnection",
      "Progressive reconnection: exponential backoff + jitter + grace period + stale detection",
      "DB Job Queue: 120s hard timeout prevents infinite 'analyzing' state",
      "SSE broadcast on job completion — frontend gets instant notification (no more waiting for poll)",
      "Stale job recovery: jobs stuck in 'processing' >3min are auto-failed + periodic cleanup",
      "Error capture filter: transient proxy errors (503, network) no longer flood error log",
      "AI Insights: error state with retry button (was silent failure)",
      "SprintRebalancing: fixed Math.max/min crash with empty sprint array",
      "useAsyncJob: max poll duration 150s, elapsed time display, better error messages",
    ],
  },
  {
    version: "V0.2.17",
    date: "2026-02-15",
    commitHash: "pending",
    changes: [
      "BIDIRECTIONAL GITHUB SYNC: Task status changes in Tracker → auto-update GitHub issues (close/reopen/relabel)",
      "New githubSync.ts module: findIssueByTaskId(), closeIssue(), reopenIssue(), updateStatusLabels()",
      "Loop prevention: Changes from GitHub webhook (updatedBy: 'github:*') are NOT synced back",
      "Sprint-to-repo mapping: S* → bondrider/sonamusic, ST* → bondrider/sona-governance-frontend",
      "Batch sync support: batchSyncToGitHub() for bulk operations with rate-limit delay",
      "V0.2.15: GitHub Sprint Sync — 136 issues, 20 milestones, 18 labels across 2 repos",
      "V0.2.16: GitHub Webhook (GitHub → Tracker) with HMAC SHA-256 verification",
      "13 new githubSync tests + 8 test fixes for async job pattern compatibility",
      "143 total tasks across 20 sprints (was 137)",
    ],
  },
  {
    version: "V0.2.14",
    date: "2026-02-15",
    commitHash: "pending",
    changes: [
      "DEFINITIVE FIX: DB-backed async job queue — jobs survive server restarts",
      "All 6 LLM mutations use runAsDbJob() — submit returns jobId in <2s, LLM runs in background",
      "Frontend polls trpc.jobs.poll every 3s — reads job status from MySQL, not memory",
      "New async_jobs table in database for persistent job tracking",
      "useAsyncJob hook rewritten for DB polling with progress messages",
      "Eliminates 'Job not found or expired' error permanently",
    ],
  },
  {
    version: "V0.2.13",
    date: "2026-02-15",
    commitHash: "c748d0cd",
    changes: [
      "CRITICAL FIX: Eliminated in-memory async job queue that lost jobs on deploy restart",
      "Reverted all 6 LLM mutations to synchronous with resilient error handling",
      "4-layer proxy defense: resilientFetch + body detection + retry backoff + graceful degradation",
      "Frontend shows progress messages during long LLM calls instead of hanging",
      "SSE reconnection: progressive backoff 3s→5s→10s→20s→30s (was fixed 10s)",
      "Version badge now correctly reflects deployed version",
    ],
  },
  {
    version: "V0.2.10-α",
    date: "2026-02-15",
    commitHash: "pending",
    changes: [
      "WebSocket replaced with SSE (Server-Sent Events) for production proxy compatibility (S10-T26)",
      "SSE endpoint /api/sse: heartbeat keepalive, auto-reconnection, works through Cloudflare/Manus proxy",
      "Agent health, notifications, and status indicator all migrated from WebSocket to SSE",
      "WS indicator now shows stable green via SSE EventSource (no more flickering)",
      "Sprint data: 20 sprints, 137 tasks across 3 horizons",
    ],
  },
  {
    version: "V0.2.9-α",
    date: "2026-02-15",
    commitHash: "898628ac",
    changes: [
      "AI Engine: server-side LLM retry with exponential backoff (2s→4s→8s + jitter) — fixes 503 failures",
      "Error Log: Clear All button with confirmation dialog (bulk delete)",
      "Full E2E UAT: 22 pages tested, all routes functional",
      "AEGIS-1 Insights: verified working (6 insights, 6 proposed tasks, risk score 75)",
      "Version badge updated to V0.2.9-α",
    ],
  },
  {
    version: "V0.2.8-α",
    date: "2026-02-15",
    commitHash: "a6a302dc",
    changes: [
      "tRPC client resilient fetch: exponential backoff retry for 502/503/504 (S10-T23)",
      "WS reconnect backoff: 5s→60s ceiling, reduces server load in production (S10-T24)",
      "Notification queries: retry:2 + staleTime + reduced polling frequency (S10-T25)",
      "WS indicator stability: 4s grace period + debounced transitions (ST4/S10)",
      "Error Log: delete, archive, export JSON, multi-criteria sorting (S10)",
      "Error Log: full timestamps with HH:MM:SS (S10)",
      "Error auto-capture: catches AI engine failures + tRPC errors (S10)",
      "AI engine production fix: improved error handling in LLM calls",
      "Sprint data: 20 sprints, 136 tasks across 3 horizons (+3 resilience tasks)",
    ],
  },
  {
    version: "V0.2.6-α",
    date: "2026-02-14",
    commitHash: "9c241fd9",
    changes: [
      "Error Log Viewer (/errors) with AI analysis by AEGIS-1 (S10)",
      "Global auto-capture: ErrorBoundary + useErrorCapture + tRPC middleware (S10)",
      "Version Gap Analysis (/gap-analysis) with 5-dimension scoring (ST2)",
      "WebSocket fix: /ws → /api/ws for Cloudflare proxy compatibility (ST4)",
      "Rebalancing page: Analyze & Rebalance button + useMemo fix (ST1)",
      "Sprint data updated: 130 tasks (+11 new across S10, ST1, ST2)",
    ],
  },
  {
    version: "V0.2.5-α",
    date: "2026-02-14",
    commitHash: "22d82141",
    changes: [
      "Persistent AppLayout with header across all routes (ST1)",
      "PageHeader component — reusable sub-header with back arrow (ST1)",
      "Removed duplicate headers from 17 pages + footers from 7 pages (ST1)",
      "Fallback system: isFallback flag + amber banner + Seed DB button (ST1)",
      "Context Keeper prompt generation verified with copy functionality (ST2)",
    ],
  },
  {
    version: "V0.2.4-α",
    date: "2026-02-14",
    commitHash: "eb35c034",
    changes: [
      "Notification persistence in database (ST4-T8)",
      "GitHub commit sync with changelog generation (ST4-T7)",
      "Tech Stack detail modals (non-technical + technical explanations)",
      "Product Intelligence Engine (duplicate/similar tech detection)",
      "Tech item: cost, limitations, alternatives, setup instructions",
      "NotificationBell merges live WS + persistent DB notifications",
    ],
  },
  {
    version: "V0.2.3-α",
    date: "2026-02-14",
    commitHash: "56adc004",
    changes: [
      "Hamburger menu as default navigation (all screen sizes)",
      "WebSocket connection status indicator (WsStatusIndicator)",
      "AI Insights error state with retry button",
      "Sprint ST4 activated — 5/10 tasks completed (50%)",
      "Sprint ST1 progress updated to 75% (9/12 tasks)",
      "Full UAT/E2E: all pages functional, 0 TypeScript errors",
      "Vite HMR WebSocket fix (noServer mode, no proxy conflict)",
    ],
  },
  {
    version: "V0.2.2-α",
    date: "2026-02-14",
    commitHash: "1598f27d",
    changes: [
      "Real-time WebSocket notifications (comments + task status)",
      "NotificationBell component with unread badge in header",
      "/activity dashboard with unified timeline",
      "Event filtering (All, Comments, Progress, Live)",
      "Timeline grouped by date with KPI cards",
      "E2E/UAT testing: 8 issues found, P0 hooks fix confirmed",
    ],
  },
  {
    version: "V0.2.1-α",
    date: "2026-02-14",
    commitHash: "a5a59bb3",
    changes: [
      "WebSocket real-time updates for /agents (replaces polling)",
      "User authentication with role-based access control",
      "UserMenu component in header (avatar, role badge, logout)",
      "RequireAuth guard for protected routes",
      "Task comments system with expandable panels",
      "CommentCountBadge on task rows in SprintDetail",
    ],
  },
  {
    version: "V0.2.0-α",
    date: "2026-02-14",
    commitHash: "f4247263",
    changes: [
      "100% database-driven: eliminated sprints.ts dependency",
      "22 components migrated to useSprintData() hook",
      "7-day sparkline delta visualization in hero",
      "Delta percentage vs. yesterday badge",
      "Shared sprint types (shared/sprintTypes.ts)",
    ],
  },
  {
    version: "V0.1.9-α",
    date: "2026-02-14",
    commitHash: "c8a1803e",
    changes: [
      "Agents nav link added to main navigation",
      "Seed 20 sprints + 133 tasks to sprints_dynamic DB",
      "Daily cron job for progress snapshots (24h cycle)",
      "VersionChangelog updated with real commit hashes",
    ],
  },
  {
    version: "V0.1.8-α",
    date: "2026-02-14",
    commitHash: "c53eaafc",
    changes: [
      "Fix dropdown contrast across all pages (dark theme)",
      "Version changelog widget (bottom-right, copy button)",
      "Dynamic hero text with AI quality evaluation",
      "tRPC mutations for database-driven sprint/task CRUD",
      "/agents monitoring page with Railway health polling",
      "Global select/option dark theme styling",
    ],
  },
  {
    version: "V0.1.7-α",
    date: "2026-02-14",
    commitHash: "b65cebcb",
    changes: [
      "Database migration validation — 22 task_status_overrides LIVE",
      "Responsive homepage layout fix (hero, KPI cards, navigation)",
      "CONTEXT_INSTRUCTION.md v2.1 with DB migration status",
      "Todo.md cleanup — 11 items marked complete",
    ],
  },
  {
    version: "V0.1.6-α",
    date: "2026-02-14",
    commitHash: "e060227",
    changes: [
      "CONTEXT_INSTRUCTION.md v2.0 — 2 environments, dynamic DB rules",
      "22 task status overrides migrated to production database",
      "Hybrid model: sprints.ts (structure) + DB (status)",
    ],
  },
  {
    version: "V0.1.5-α",
    date: "2026-02-13",
    commitHash: "eb35c034",
    changes: [
      "Sprint Rebalancing page with AI-powered analysis",
      "Architecture Consolidation page with dependency resolver",
      "Deployment History page with Railway integration",
      "Sprint Reports with 4 report types (Executive, Technical, Detailed, PM)",
      "GitHub Repository page with commit/PR/issue tracking",
    ],
  },
  {
    version: "V0.1.0-α",
    date: "2026-02-12",
    commitHash: "initial",
    changes: [
      "Initial SONA Sprint Tracker — 20 sprints, 133 tasks, 3 horizons",
      "Dashboard with KPIs, timeline, velocity chart, radial progress",
      "AI Insights Engine (AEGIS-1) with sprint analysis",
      "Bucket List, Versions, Documents, Context Keeper",
      "Prompt Generator with Genius-Mode methodology",
      "Anti-Drift Panel with real-time drift detection",
    ],
  },
];

export function VersionChangelog() {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const currentVersion = CHANGELOG[0]?.version ?? "unknown";

  const handleCopy = useCallback(() => {
    const text = CHANGELOG.map(entry => {
      const header = `${entry.version} (${entry.date})${entry.commitHash ? ` [${entry.commitHash}]` : ""}`;
      const changes = entry.changes.map(c => `  - ${c}`).join("\n");
      return `${header}\n${changes}`;
    }).join("\n\n");

    const fullText = `SONA Sprint Tracker — Version History\n${"=".repeat(45)}\n\n${text}\n`;

    navigator.clipboard.writeText(fullText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, []);

  return (
    <div className="fixed bottom-4 right-4 z-40 max-w-xs">
      {/* Collapsed: Version Badge */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-full glass-panel border border-primary/30 text-xs font-mono text-primary hover:border-primary/60 transition-all group"
          title="View version changelog"
        >
          <Tag className="w-3 h-3" />
          {currentVersion}
          <ChevronUp className="w-3 h-3 text-muted-foreground group-hover:text-primary transition-colors" />
        </button>
      )}

      {/* Expanded: Changelog Panel */}
      {isOpen && (
        <div className="glass-panel rounded-xl border border-primary/20 shadow-2xl shadow-primary/5 overflow-hidden w-80">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
            <div className="flex items-center gap-2">
              <GitCommit className="w-4 h-4 text-primary" />
              <span className="text-sm font-display font-bold text-foreground">Version History</span>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-0 text-muted-foreground hover:text-primary"
                onClick={handleCopy}
                title="Copy all version data"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                onClick={() => setIsOpen(false)}
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>

          {/* Changelog Entries */}
          <div className="max-h-72 overflow-y-auto px-4 py-3 space-y-4">
            {CHANGELOG.map((entry, idx) => (
              <div key={entry.version} className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-[10px] font-mono",
                      idx === 0
                        ? "border-primary/40 text-primary"
                        : "border-white/10 text-muted-foreground"
                    )}
                  >
                    {entry.version}
                  </Badge>
                  <span className="flex items-center gap-1 text-[10px] text-muted-foreground font-mono">
                    <Calendar className="w-2.5 h-2.5" />
                    {entry.date}
                  </span>
                  {entry.commitHash && entry.commitHash !== "pending" && (
                    <span className="text-[10px] text-muted-foreground/60 font-mono">
                      {entry.commitHash.slice(0, 8)}
                    </span>
                  )}
                </div>
                <ul className="space-y-0.5 pl-1">
                  {entry.changes.map((change, ci) => (
                    <li key={ci} className="text-[11px] text-muted-foreground flex items-start gap-1.5">
                      <span className="text-primary/40 mt-1 shrink-0">•</span>
                      {change}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="px-4 py-2 border-t border-white/5 text-center">
            <span className="text-[10px] text-muted-foreground/50 font-mono">
              SONA Collective © 2026 · AEGIS-1
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
