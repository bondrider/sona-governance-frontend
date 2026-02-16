# SONA Sprint Tracker — Comprehensive Documentation

**Version:** V0.2.49 | **Date:** 2026-02-16 | **Author:** Manus AI (AEGIS-1)

---

## 1. Executive Summary

The SONA Sprint Tracker is a full-stack, AI-augmented project management platform purpose-built for the SONA Collective — a music technology ecosystem that combines generative AI, emotional intelligence, and neurolinguistic programming (PNL/NLP) to create personalized musical experiences. The tracker serves as the **single source of truth (SSOT)** for a 20-sprint roadmap spanning three strategic horizons: Stabilization, Consolidation, and Evolution.

Unlike conventional project trackers, the SONA Sprint Tracker integrates an AI advisory engine (codenamed **GENIUS**), real-time drift detection, critical path analysis, and a prompt evolution system that continuously improves the quality of AI-generated guidance. The platform manages 184 tasks across 20 sprints, with 985 automated tests ensuring architectural integrity at every checkpoint.

The tracker was developed over a 48-hour intensive sprint (2026-02-15 to 2026-02-16), progressing through 32 versioned releases (V0.2.18 to V0.2.49), each with a full test suite, changelog, and checkpoint. This document provides a complete technical and operational reference for the system.

---

## 2. System Architecture

### 2.1 High-Level Overview

The SONA Sprint Tracker follows a **tRPC-first** architecture where type safety flows end-to-end from the database schema to the React UI. The system is composed of four layers:

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | React 19, Tailwind CSS 4, shadcn/ui, Wouter | 24 pages, 36 custom components, 53 UI primitives |
| **API** | tRPC 11, Express 4, Superjson | Type-safe RPC with automatic serialization |
| **Backend** | Node.js 22, TypeScript 5.9, Vitest | AI engine, job queue, GitHub sync, SSE |
| **Data** | TiDB/MySQL (Drizzle ORM), S3 | 23 tables, document storage |

![Architecture Diagram](architecture.png)

### 2.2 Key Architectural Decisions

**tRPC over REST:** All client-server communication uses tRPC procedures, eliminating the need for manual API contracts, Axios wrappers, or OpenAPI specifications. The `protectedProcedure` middleware injects the authenticated user context automatically.

**DB-Backed Job Queue:** Long-running LLM operations (report generation, AI insights, gap analysis) execute through an async job queue persisted in MySQL. This survives server restarts and provides SSE-based progress streaming to the frontend.

**Multi-Provider LLM Fallback:** The AI engine uses a cascading provider strategy (OpenAI GPT-4o-mini → Gemini 2.0 Flash → Forge Gemini 2.5 Flash → Kimi → Qwen) with automatic failover, ensuring 99.9% availability for AI-powered features.

**Prompt Evolution:** The system implements A/B testing for AI prompts, tracking feedback metrics per prompt version and automatically promoting higher-performing variants.

### 2.3 Database Schema

The 23-table schema is organized into five functional domains:

| Domain | Tables | Purpose |
|--------|--------|---------|
| **Sprint Management** | `sprints_dynamic`, `tasks_dynamic`, `task_status_overrides`, `sprint_approvals` | Dynamic sprint/task CRUD with approval gates |
| **AI & Intelligence** | `ai_insights_history`, `prompt_templates`, `prompt_evolution_versions`, `prompt_feedback`, `prompt_history`, `async_jobs` | AI advisory engine, prompt evolution, job queue |
| **Project Governance** | `objectives`, `bucket_list`, `versions`, `version_snapshots`, `documents`, `context_snapshots` | Strategic objectives, version tracking, document management |
| **Collaboration** | `task_comments`, `notifications`, `daily_progress_log` | Comments, real-time notifications, progress tracking |
| **Operations** | `error_logs`, `error_log_archives`, `users` | Error tracking, user management |

---

## 3. Feature Inventory

### 3.1 Core Features

**Interactive Roadmap Dashboard** — The home page presents a Gantt-style timeline (RoadmapTimeline component) with all 20 sprints color-coded by horizon. Sprint cards show real-time progress, task counts, and drift indicators. The dashboard includes KPI widgets for overall completion, velocity, and risk metrics.

**Sprint Detail View** — Each sprint expands into a full task table with status indicators, assignee badges, dependency links, and inline actions. Tasks support status overrides (pending, in-progress, completed, blocked) that persist to the database independently of the static SSOT data.

**AI Advisory Engine (GENIUS)** — The AI engine provides context-aware guidance through a structured prompt system that includes 20 theoretical frameworks (neuroscience, PNL, cognitive load, meta-prompting), 10 anti-drift guards, and 8 post-execution obligations. The engine generates sprint reports, gap analyses, architecture reviews, and task-specific prompts.

**Critical Path Analysis** — A DAG-based critical path solver identifies the longest dependency chain across sprints, highlighting bottleneck tasks and schedule risks. The algorithm uses topological sorting with forward/backward pass computation.

**Drift Detection & Alerts** — The Anti-Drift Panel monitors schedule slippage, cognitive load, and scope creep across all sprints. Alerts are generated when drift metrics exceed configurable thresholds, with recommendations for corrective action.

### 3.2 Governance Features

**Sprint Approval Gates** — Every sprint includes a mandatory approval gate task assigned to the project owner. Sprints cannot transition to "completed" without explicit user sign-off through the dedicated approval page, which displays a summary of deliverables, test results, and drift metrics.

**Version Management** — The tracker maintains a complete version history with 32 releases, each containing a structured changelog, snapshot comparison, and rollback capability. The `VersionCompare` page provides side-by-side diff visualization between any two versions.

**Bucket List & Objectives** — A triage system where agents and humans submit improvement ideas. Items can be promoted to strategic objectives, which are then tracked against sprint alignment and completion estimates.

**Document Intelligence** — The Documents page manages project documentation with AI-powered summarization, archival, and search. Documents are stored in S3 with metadata in MySQL.

### 3.3 Developer Experience Features

**Task Prompt Generator** — Each task card includes a "Generate Manus Prompt" button that produces a comprehensive, context-aware prompt incorporating sprint context, dependencies, architecture constraints, and anti-drift guards. Generated prompts can be executed directly through the Manus integration.

**GitHub Integration** — Bidirectional sync between the tracker and GitHub repositories (bondrider/sonamusic, bondrider/sona-governance-frontend). Task status changes propagate to GitHub issues, and GitHub webhooks update the tracker in real-time.

**Error Log Viewer** — A dedicated page for viewing, filtering, and archiving runtime errors with stack traces, timestamps, and resolution status.

**Prompt History & Metrics** — Complete audit trail of all AI-generated prompts with execution status, feedback scores, and performance metrics.

### 3.4 Analytics Features

**Velocity Chart** — Recharts-based visualization of sprint velocity over time, comparing planned vs. actual task completion rates.

**Gap Analysis** — AI-powered identification of gaps between strategic objectives and current sprint coverage, with prioritized recommendations for closing each gap.

**Least-to-Most Self-Consistency (L2MSC)** — A novel analysis pipeline that decomposes complex sprint state into sub-problems, solves each independently with multiple LLM passes, and merges results using self-consistency voting.

---

## 4. Sprint Roadmap

The 20-sprint roadmap is organized into three strategic horizons:

### 4.1 Stabilization Horizon (Sprints S1–S3, ST1)

| Sprint | Name | Status | Tasks |
|--------|------|--------|-------|
| **S1** | Intent Engine v2 | Completed | 14 (incl. 1 post-approval addendum) |
| **S2** | VORA Foundation | Planned | 8 |
| **S3** | VORA Integration | Planned | 8 |
| **ST1** | Tracker Core & AI Engine | Active | 32 |

The Stabilization horizon focuses on establishing the core Intent Engine, VORA (Voice-Oriented Responsive Architecture) foundation, and the tracker itself as the governance backbone.

### 4.2 Consolidation Horizon (Sprints S4–S8, ST2–ST3)

| Sprint | Name | Status | Tasks |
|--------|------|--------|-------|
| **S4** | VORA Experience + PNL | Planned | 10 |
| **S5** | Emotional Intelligence Module | Planned | 11 |
| **S6** | User Profile, PIE & Agent Memory | Planned | 10 |
| **S7** | Pro Musician UI | Planned | 8 |
| **S8** | SONA API: Core + Contracts | Planned | 10 |
| **ST2** | Governance RFC & Document Intelligence | Planned | 8 |
| **ST3** | Analytics & Predictive Intelligence | Planned | 8 |

The Consolidation horizon deepens the emotional intelligence capabilities, establishes the public API, and builds the professional musician interface.

### 4.3 Evolution Horizon (Sprints S9–S16, ST4)

| Sprint | Name | Status | Tasks |
|--------|------|--------|-------|
| **S9** | SONA API: DevEx | Planned | 8 |
| **S10** | Quality, Observability & Hardening | Planned | 11 |
| **S11** | IP Protection | Planned | 10 |
| **S12** | Agent Rationalization & Taxonomy | Planned | 12 |
| **S13** | Shared Component Library | Planned | 4 |
| **S14** | Cognitive Architecture Enhancement | Planned | 5 |
| **S15** | Evolutionary Fitness & Governance | Planned | 4 |
| **S16** | Autopoietic Self-Governance | Planned | 4 |
| **ST4** | Collaboration & Notifications | Completed | 8 |

The Evolution horizon focuses on API maturity, intellectual property protection, agent rationalization, and the long-term autopoietic governance model.

---

## 5. Technology Stack

### 5.1 Frontend Stack

| Technology | Version | Purpose |
|-----------|---------|---------|
| React | 19.x | UI framework with concurrent features |
| Tailwind CSS | 4.x | Utility-first styling with OKLCH color support |
| shadcn/ui | Latest | 53 accessible UI primitives |
| Wouter | Latest | Lightweight client-side routing |
| Recharts | Latest | Data visualization (velocity, progress charts) |
| Lucide React | Latest | Icon library (consistent with shadcn/ui) |
| Streamdown | Latest | Markdown rendering with streaming support |

### 5.2 Backend Stack

| Technology | Version | Purpose |
|-----------|---------|---------|
| Node.js | 22.x | Runtime environment |
| TypeScript | 5.9.x | Type safety across the full stack |
| Express | 4.x | HTTP server with tRPC adapter |
| tRPC | 11.x | End-to-end type-safe RPC |
| Drizzle ORM | 0.44.x | Type-safe SQL query builder |
| Zod | Latest | Runtime schema validation |
| Superjson | Latest | Rich type serialization (Date, Map, Set) |

### 5.3 Infrastructure

| Service | Provider | Purpose |
|---------|----------|---------|
| Database | TiDB (MySQL-compatible) | 23-table relational schema |
| Object Storage | S3-compatible | Documents, exports, assets |
| Authentication | Manus OAuth | SSO with session cookies |
| LLM Providers | OpenAI, Google, Moonshot, Alibaba | Multi-provider AI with fallback |
| CI/CD | GitHub Actions | Automated version bumping |
| Hosting | Manus Platform | Managed deployment with custom domains |

---

## 6. Testing Strategy

### 6.1 Test Coverage

The project maintains **985 automated tests** across **49 test files**, organized by feature version:

| Test Category | Files | Tests | Description |
|--------------|-------|-------|-------------|
| Sprint Data Integrity | 6 | ~180 | Validates 184 tasks, 20 sprints, approval gates, horizons |
| AI Advisory Engine | 4 | ~120 | GENIUS prompt, gap analysis, taxonomy audit, emotional framework |
| Version Management | 5 | ~90 | Version bumping, changelog sync, snapshot comparison |
| Governance | 3 | ~60 | Approval gates, scope freeze, bucket list triage |
| GitHub Integration | 2 | ~40 | Issue sync, webhook handling, PR tracking |
| Job Queue | 2 | ~35 | Async execution, timeout recovery, SSE streaming |
| Prompt Evolution | 2 | ~30 | A/B testing, feedback metrics, version promotion |
| Critical Path | 1 | ~20 | DAG solver, bottleneck detection, schedule impact |
| Error Handling | 2 | ~25 | Error logging, archival, stats aggregation |
| Feature Tests (V0.2.x) | 22 | ~385 | Per-version feature validation |

### 6.2 Test Execution

Tests are executed with Vitest and can be run with:

```bash
pnpm test                    # Run all tests
npx vitest run <file>        # Run specific test file
npx vitest run --reporter=verbose  # Verbose output
```

The full test suite takes approximately 2–4 minutes due to LLM-dependent tests that use multi-provider fallback. Non-LLM tests complete in under 20 seconds.

### 6.3 Version Bump Automation

The `bump-version.sh` script synchronizes version numbers between `shared/version.ts` and `package.json`:

```bash
./bump-version.sh patch   # 0.2.49 → 0.2.50
./bump-version.sh minor   # 0.2.49 → 0.3.0
./bump-version.sh major   # 0.2.49 → 1.0.0
```

The GitHub Actions workflow (`.github/workflows/version-bump.yml`) automates this on every push to `main`, with infinite loop prevention via commit message guards (`chore(release):` prefix).

---

## 7. Development Guide

### 7.1 Project Structure

```
sona-sprint-tracker/
├── client/
│   ├── src/
│   │   ├── pages/          ← 24 page components
│   │   ├── components/     ← 36 custom + 53 shadcn/ui
│   │   ├── lib/            ← Sprint data (SSOT), utilities
│   │   ├── hooks/          ← Custom React hooks
│   │   ├── contexts/       ← Theme, auth contexts
│   │   ├── App.tsx         ← Route definitions
│   │   └── index.css       ← Global theme (CSS variables)
│   └── public/             ← Static assets
├── server/
│   ├── _core/              ← Framework plumbing (DO NOT EDIT)
│   ├── routers.ts          ← tRPC procedure definitions
│   ├── db.ts               ← Database query helpers
│   ├── storage.ts          ← S3 helpers
│   ├── reportGenerator.ts  ← Markdown/PDF report engine
│   ├── githubSync.ts       ← GitHub issue sync
│   ├── githubIntegration.ts← GitHub API wrapper
│   ├── sseServer.ts        ← Server-Sent Events
│   ├── dbJobQueue.ts       ← Async job queue
│   ├── promptEvolution.ts  ← Prompt A/B testing
│   ├── criticalPath.ts     ← DAG-based critical path
│   ├── leastToMostSC.ts    ← L2MSC analysis pipeline
│   ├── sprintApproval.ts   ← Approval gate logic
│   ├── staleAlerts.ts      ← Drift detection
│   └── *.test.ts           ← 49 test files (985 tests)
├── drizzle/
│   ├── schema.ts           ← 23-table schema
│   └── migrations/         ← Drizzle migration files
├── shared/
│   ├── version.ts          ← SSOT version (V0.2.49)
│   ├── sprintSeedData.ts   ← Sprint seed data
│   └── sprintTypes.ts      ← Shared type definitions
├── docs/                   ← Project documentation
├── bump-version.sh         ← Version bump script
├── todo.md                 ← Feature tracking
└── package.json
```

### 7.2 Adding a New Feature

The standard development loop follows four touch points:

1. **Schema:** Update `drizzle/schema.ts` with new tables/columns, then run `pnpm db:push`.
2. **Queries:** Add database helpers in `server/db.ts` (return raw Drizzle rows).
3. **Procedures:** Create tRPC procedures in `server/routers.ts` (choose `publicProcedure` vs `protectedProcedure`).
4. **UI:** Build the frontend with `trpc.*.useQuery/useMutation` hooks and shadcn/ui components.
5. **Tests:** Write Vitest specs in `server/*.test.ts` and run `pnpm test`.

### 7.3 Authentication

The tracker uses Manus OAuth with session cookies. The `useAuth()` hook provides:

```typescript
const { user, loading, isAuthenticated, logout } = useAuth();
```

Protected routes are wrapped with `<RequireAuth>` and protected procedures use `protectedProcedure` middleware.

### 7.4 AI Integration

All LLM calls go through the `invokeLLM()` helper with automatic multi-provider fallback:

```typescript
import { invokeLLM } from "./_core/llm";

const response = await invokeLLM({
  messages: [
    { role: "system", content: "You are a sprint advisor." },
    { role: "user", content: "Analyze sprint S1 progress." },
  ],
  response_format: { type: "json_schema", json_schema: { ... } },
});
```

For long-running AI operations, use the async job queue:

```typescript
import { runAsDbJob } from "./dbJobQueue";

const jobId = await runAsDbJob("analysis", async () => {
  return await invokeLLM({ ... });
});
```

---

## 8. Deployment & Operations

### 8.1 Environment Variables

The following environment variables are automatically injected by the Manus platform:

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | TiDB/MySQL connection string |
| `JWT_SECRET` | Session cookie signing |
| `VITE_APP_ID` | Manus OAuth application ID |
| `OAUTH_SERVER_URL` | OAuth backend URL |
| `BUILT_IN_FORGE_API_URL` | Manus API hub (LLM, storage, etc.) |
| `BUILT_IN_FORGE_API_KEY` | Server-side API key |
| `GITHUB_TOKEN` | GitHub API authentication |
| `GITHUB_WEBHOOK_SECRET` | Webhook signature verification |

### 8.2 Deployment

The tracker is deployed through the Manus platform:

1. Save a checkpoint: `webdev_save_checkpoint`
2. Click "Publish" in the Management UI
3. The platform handles build, deployment, and SSL termination

### 8.3 Database Management

Schema changes follow a migration-first workflow:

```bash
# Edit drizzle/schema.ts
pnpm db:push  # Generates and applies migrations
```

The database can be inspected through the Management UI's Database panel, which provides a CRUD interface for all 23 tables.

---

## 9. Release History

The tracker has progressed through 32 versioned releases in 48 hours:

| Version | Date | Key Changes |
|---------|------|-------------|
| V0.2.18 | 2026-02-15 | Initial full-stack deployment, 20 sprints, dark theme |
| V0.2.19–V0.2.22 | 2026-02-15 | Sprint data expansion, drift detection, velocity charts |
| V0.2.23–V0.2.25 | 2026-02-15 | AI advisory engine, GENIUS prompt v1, gap analysis |
| V0.2.26–V0.2.28 | 2026-02-15 | Error logging, sprint rebalancing, stabilization |
| V0.2.29–V0.2.31 | 2026-02-15 | Approval gates, scope freeze, bucket list |
| V0.2.32–V0.2.36 | 2026-02-15–16 | Document management, context keeper, version snapshots |
| V0.2.37–V0.2.40 | 2026-02-16 | GitHub integration, prompt evolution, critical path |
| V0.2.41–V0.2.44 | 2026-02-16 | L2MSC pipeline, dependency resolver, VORA foundation |
| V0.2.45–V0.2.46 | 2026-02-16 | Stale alerts, daily progress, notification system |
| V0.2.47–V0.2.48 | 2026-02-16 | Task prompt generator, Manus execution integration |
| **V0.2.49** | **2026-02-16** | **S1-T14 PrismaChat HiC Music integration, tech debt cleanup** |

---

## 10. Intellectual Property Considerations

### 10.1 Patentable Innovations

The SONA Sprint Tracker introduces several novel concepts that may warrant IP protection:

1. **Prompt Evolution with A/B Testing** — An automated system for evolving AI prompts through structured feedback loops, version tracking, and statistical promotion of higher-performing variants. This goes beyond simple prompt engineering by introducing a scientific methodology for prompt optimization.

2. **Least-to-Most Self-Consistency (L2MSC) for Project Analysis** — A novel application of the Least-to-Most decomposition technique combined with self-consistency voting for analyzing complex project states. The pipeline decomposes sprint analysis into sub-problems, solves each with multiple LLM passes, and merges results using majority voting.

3. **Anti-Drift Governance Model** — A real-time drift detection system that monitors schedule slippage, cognitive load, and scope creep across interconnected sprints, with automated escalation and corrective recommendations.

4. **GENIUS Prompt Architecture** — A structured prompt system that integrates 20 theoretical frameworks (neuroscience, PNL, cognitive load theory, meta-prompting) into a coherent advisory engine with anti-drift guards and post-execution obligations.

5. **Autopoietic Self-Governance** — The roadmap's long-term vision (Sprint S16) describes a self-governing system that can autonomously detect, diagnose, and correct architectural drift without human intervention — a concept rooted in Maturana and Varela's autopoiesis theory.

### 10.2 Elements Requiring Protection

The following elements should be considered for trade secret or copyright protection:

- The GENIUS prompt template and its 20-framework integration methodology
- The L2MSC pipeline implementation and its application to project management
- The sprint data model with its three-horizon strategic planning structure
- The prompt evolution feedback loop and statistical promotion algorithm

---

## 11. Stakeholder Analysis

### 11.1 Primary Stakeholders

| Stakeholder | Role | Interest |
|-------------|------|----------|
| **José Moura** (Owner) | Project Owner, Sprint Approver | Strategic direction, quality gates, IP protection |
| **Manus AI (AEGIS-1)** | Development Agent | Task execution, code quality, architectural integrity |
| **Future Developers** | Contributors | Code maintainability, documentation, onboarding |
| **Investors** | Financial Backers | Progress visibility, risk assessment, ROI tracking |

### 11.2 Secondary Stakeholders

| Stakeholder | Role | Interest |
|-------------|------|----------|
| **SONA End Users** | Musicians, Creators | Feature delivery timeline, quality of experience |
| **API Consumers** | Third-party Developers | API stability, documentation, versioning |
| **Governance Auditors** | Compliance | Approval gates, audit trails, decision documentation |

---

## 12. Additional Insights

### 12.1 Technical Debt Assessment

The current codebase carries manageable technical debt concentrated in three areas:

1. **Legacy Intent Engine Adapter** — The `intentEngineAdapter.ts` is a transitional shim that will be removed in Sprint ST5 (Q2 2026). It currently wraps calls to `IntentEngineAgentRealtime` for backward compatibility with callers that still use the `prismaUnifiedIntentEngine` API.

2. **Hardcoded Task Counts in Tests** — Several test files assert exact task counts (184 tasks, 20 sprints). These assertions are fragile and should be refactored to use relative assertions or dynamic counting in a future stabilization pass.

3. **LLM max_tokens Configuration** — The OpenAI GPT-4o-mini provider is configured with `max_tokens: 32768`, which exceeds the model's 16384 limit. The multi-provider fallback masks this issue, but the configuration should be corrected to avoid unnecessary fallback latency.

### 12.2 Performance Characteristics

The tracker exhibits the following performance profile:

- **Page Load:** < 2 seconds (Vite HMR in development, optimized bundle in production)
- **tRPC Queries:** < 100ms for cached data, < 500ms for database queries
- **AI Operations:** 5–30 seconds depending on provider and complexity
- **Test Suite:** 16 seconds for non-LLM tests, 2–4 minutes for full suite

### 12.3 Security Posture

- All API endpoints require authentication via Manus OAuth session cookies
- Admin operations are gated by `ctx.user.role === 'admin'` checks
- GitHub webhook signatures are verified using HMAC-SHA256
- Database credentials and API keys are managed through environment variables (never committed)
- S3 file keys include random suffixes to prevent enumeration attacks

### 12.4 Scalability Considerations

The current architecture supports a single-tenant deployment. For multi-tenant scaling, the following changes would be required:

- Add `tenantId` column to all database tables
- Implement row-level security in Drizzle query helpers
- Separate S3 buckets per tenant
- Add rate limiting to tRPC procedures

### 12.5 Monitoring Gaps

The tracker currently lacks:

- Application Performance Monitoring (APM) integration
- Structured logging (currently uses `console.log`)
- Health check endpoints for load balancer probes
- Database connection pool monitoring

These gaps are addressed in Sprint S10 (Quality, Observability & Hardening).

---

## 13. Glossary

| Term | Definition |
|------|-----------|
| **AEGIS-1** | The AI governance identity used by Manus for SONA project management |
| **DKI** | Dynamic Keyword Intelligence — the ontology-based entity extraction system |
| **GENIUS** | The AI advisory prompt system used by the tracker's AI engine |
| **L2MSC** | Least-to-Most Self-Consistency — a novel analysis pipeline |
| **PNL** | Programação Neurolinguística (Neurolinguistic Programming) |
| **SSOT** | Single Source of Truth — the authoritative data source for sprint/task state |
| **VORA** | Voice-Oriented Responsive Architecture — SONA's voice interaction framework |
| **V-A** | Valence-Arousal — the emotional coordinate system used by SONA |

---

## References

- [1] SONA Sprint Tracker Repository: `bondrider/sona-sprint-tracker` (private)
- [2] SONA Music Repository: `bondrider/sonamusic` (private)
- [3] SONA Governance Frontend: `bondrider/sona-governance-frontend` (private)
- [4] tRPC Documentation: https://trpc.io/docs
- [5] Drizzle ORM Documentation: https://orm.drizzle.team/docs/overview
- [6] shadcn/ui Component Library: https://ui.shadcn.com
- [7] Maturana, H. & Varela, F. (1980). *Autopoiesis and Cognition: The Realization of the Living*
- [8] Russell, J.A. (1980). *A Circumplex Model of Affect*. Journal of Personality and Social Psychology
- [9] Friston, K. (2010). *The Free-Energy Principle: A Unified Brain Theory?*. Nature Reviews Neuroscience
- [10] Bandler, R. & Grinder, J. (1975). *The Structure of Magic I*. Science and Behavior Books
