import { int, json, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * AI Insights History — persists each AEGIS-1 analysis run for tracking evolution over time.
 */
export const aiInsightsHistory = mysqlTable("ai_insights_history", {
  id: int("id").autoincrement().primaryKey(),
  analysisType: varchar("analysisType", { length: 64 }).notNull(),
  healthScore: int("healthScore"),
  riskLevel: varchar("riskLevel", { length: 32 }),
  insightsCount: int("insightsCount").default(0),
  newTasksProposed: int("newTasksProposed").default(0),
  payload: json("payload"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  createdBy: varchar("createdBy", { length: 64 }),
});

export type AIInsightsHistory = typeof aiInsightsHistory.$inferSelect;
export type InsertAIInsightsHistory = typeof aiInsightsHistory.$inferInsert;

/**
 * Strategic Objectives — user-defined and AI-inferred objectives for gap analysis.
 */
export const objectives = mysqlTable("objectives", {
  id: int("id").autoincrement().primaryKey(),
  externalId: varchar("externalId", { length: 64 }).notNull().unique(),
  title: varchar("title", { length: 500 }).notNull(),
  description: text("description"),
  category: varchar("category", { length: 64 }).notNull(),
  priority: varchar("priority", { length: 32 }).default("medium"),
  isUserDefined: int("isUserDefined").default(1),
  alignedSprints: json("alignedSprints"),
  completionEstimate: int("completionEstimate").default(0),
  gaps: json("gaps"),
  status: varchar("status", { length: 32 }).default("active"),
  versionId: int("versionId"), // FK to versions table — which version this objective belongs to
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  promotedFromBucketId: varchar("promotedFromBucketId", { length: 64 }), // FK to bucket_list.externalId if promoted from bucket list
  createdBy: varchar("createdBy", { length: 64 }),
});

export type Objective = typeof objectives.$inferSelect;
export type InsertObjective = typeof objectives.$inferInsert;

// ═══════════════════════════════════════════════════════
// v4.3 — PROACTIVE PROJECT MANAGEMENT ENGINE
// ═══════════════════════════════════════════════════════

/**
 * Bucket List — suggestions from agents or humans that need triage.
 * Mirrors the Quantum Tracker bucket list concept where agents/humans submit improvement ideas.
 */
export const bucketList = mysqlTable("bucket_list", {
  id: int("id").autoincrement().primaryKey(),
  externalId: varchar("externalId", { length: 64 }).notNull().unique(),
  title: varchar("title", { length: 500 }).notNull(),
  description: text("description"),
  source: varchar("source", { length: 64 }).notNull(), // 'agent' | 'human' | 'ai-insight' | 'github-issue'
  sourceName: varchar("sourceName", { length: 128 }), // e.g. 'NexusAgent', 'João', 'AEGIS-1'
  category: varchar("category", { length: 64 }).default("general"), // technical, product, governance, ux, performance
  priority: varchar("priority", { length: 32 }).default("medium"),
  status: varchar("status", { length: 32 }).default("pending"), // pending, triaged, accepted, rejected, promoted, deferred
  targetSprintId: varchar("targetSprintId", { length: 16 }), // Sprint ID if promoted
  targetVersionId: int("targetVersionId"), // FK to versions if assigned to a version
  targetObjectiveId: varchar("targetObjectiveId", { length: 64 }), // FK to objectives if linked
  aiTriageResult: json("aiTriageResult"), // AI analysis of the suggestion
  votes: int("votes").default(0), // Upvotes from team
  tags: json("tags"), // JSON array of tags
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  createdBy: varchar("createdBy", { length: 64 }),
});

export type BucketListItem = typeof bucketList.$inferSelect;
export type InsertBucketListItem = typeof bucketList.$inferInsert;

/**
 * Versions — release versions with objectives, features, and dependencies.
 * Allows scaling objectives and features between versions.
 */
export const versions = mysqlTable("versions", {
  id: int("id").autoincrement().primaryKey(),
  versionTag: varchar("versionTag", { length: 32 }).notNull().unique(), // e.g. 'v1.0', 'v2.0-alpha'
  name: varchar("name", { length: 256 }).notNull(), // e.g. 'Quantum MVP', 'Quantum Collective v2'
  description: text("description"),
  status: varchar("status", { length: 32 }).default("planned"), // planned, in-progress, released, deprecated
  releaseDate: varchar("releaseDate", { length: 32 }), // ISO date string
  targetDate: varchar("targetDate", { length: 32 }), // planned release date
  sprintIds: json("sprintIds"), // JSON array of sprint IDs included in this version
  dependencies: json("dependencies"), // JSON array of version tags this depends on
  features: json("features"), // JSON array of feature descriptions
  sortOrder: int("sortOrder").default(0), // For ordering versions
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  createdBy: varchar("createdBy", { length: 64 }),
});

export type Version = typeof versions.$inferSelect;
export type InsertVersion = typeof versions.$inferInsert;

/**
 * Documents — library of produced documents with links and descriptions.
 * Tracks current documents and archived history for AI-powered document analysis.
 */
export const documents = mysqlTable("documents", {
  id: int("id").autoincrement().primaryKey(),
  externalId: varchar("externalId", { length: 64 }).notNull().unique(),
  title: varchar("title", { length: 500 }).notNull(),
  description: text("description"),
  documentType: varchar("documentType", { length: 64 }).notNull(), // 'specification', 'analysis', 'report', 'guide', 'architecture', 'presentation', 'whitepaper'
  url: varchar("url", { length: 1024 }), // Link to the document
  filePath: varchar("filePath", { length: 512 }), // S3 path or local reference
  status: varchar("status", { length: 32 }).default("current"), // current, archived, draft, superseded
  supersededBy: varchar("supersededBy", { length: 64 }), // externalId of the document that supersedes this one
  versionTag: varchar("versionTag", { length: 32 }), // Which version this doc relates to
  relatedSprints: json("relatedSprints"), // JSON array of sprint IDs
  tags: json("tags"), // JSON array of tags
  content: text("content"), // Full rich markdown body (sections, Mermaid diagrams, tables)
  aiSummary: text("aiSummary"), // AI-generated summary
  contentGeneratedAt: timestamp("contentGeneratedAt"), // When rich content was last generated
  lastAnalyzedAt: timestamp("lastAnalyzedAt"), // When AI last analyzed this doc
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  createdBy: varchar("createdBy", { length: 64 }),
});

export type Document = typeof documents.$inferSelect;
export type InsertDocument = typeof documents.$inferInsert;

/**
 * Context Snapshots — periodic state snapshots for anti-drift auditing.
 * Captures the state of the project at a point in time so the AI can detect drift.
 */
export const contextSnapshots = mysqlTable("context_snapshots", {
  id: int("id").autoincrement().primaryKey(),
  snapshotType: varchar("snapshotType", { length: 64 }).notNull(), // 'manual', 'auto', 'pre-session', 'post-session'
  label: varchar("label", { length: 256 }),
  sprintStates: json("sprintStates"), // JSON snapshot of all sprint progress
  objectiveStates: json("objectiveStates"), // JSON snapshot of all objectives
  versionStates: json("versionStates"), // JSON snapshot of all versions
  bucketListCount: int("bucketListCount").default(0),
  documentCount: int("documentCount").default(0),
  healthScore: int("healthScore"), // AI health score at snapshot time
  driftIndicators: json("driftIndicators"), // JSON array of detected drift signals
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  createdBy: varchar("createdBy", { length: 64 }),
});

export type ContextSnapshot = typeof contextSnapshots.$inferSelect;
export type InsertContextSnapshot = typeof contextSnapshots.$inferInsert;

/**
 * Prompt Templates — Manus prompt generator templates for maintaining context alignment.
 * Generates contextual prompts users can copy/paste into Manus to stay on track.
 */
export const promptTemplates = mysqlTable("prompt_templates", {
  id: int("id").autoincrement().primaryKey(),
  externalId: varchar("externalId", { length: 64 }).notNull().unique(),
  name: varchar("name", { length: 256 }).notNull(),
  description: text("description"),
  category: varchar("category", { length: 64 }).notNull(), // 'sprint-execution', 'code-review', 'architecture', 'testing', 'documentation', 'custom'
  template: text("template").notNull(), // The prompt template with {{placeholders}}
  variables: json("variables"), // JSON array of variable definitions
  isBuiltIn: int("isBuiltIn").default(0), // 1 = system template, 0 = user-created
  usageCount: int("usageCount").default(0),
  lastUsedAt: timestamp("lastUsedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  createdBy: varchar("createdBy", { length: 64 }),
});

export type PromptTemplate = typeof promptTemplates.$inferSelect;
export type InsertPromptTemplate = typeof promptTemplates.$inferInsert;

/**
 * Task Status Overrides — persists user-driven task status changes.
 * The SSOT sprint data is client-side; this table stores overrides
 * so that when a user marks a task as in-progress or completed,
 * the change persists across sessions.
 */
export const taskStatusOverrides = mysqlTable("task_status_overrides", {
  id: int("id").autoincrement().primaryKey(),
  taskId: varchar("taskId", { length: 32 }).notNull().unique(), // e.g. 'S1-T1'
  sprintId: varchar("sprintId", { length: 16 }).notNull(), // e.g. 'S1'
  status: varchar("status", { length: 32 }).notNull(), // 'pending' | 'in-progress' | 'completed' | 'blocked'
  previousStatus: varchar("previousStatus", { length: 32 }), // status before the change
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  updatedBy: varchar("updatedBy", { length: 64 }),
});

export type TaskStatusOverride = typeof taskStatusOverrides.$inferSelect;
export type InsertTaskStatusOverride = typeof taskStatusOverrides.$inferInsert;

/**
 * Prompt History — persists generated Genius-Mode prompts for each gap.
 * Allows users to review previously generated prompts, track which gaps
 * have been addressed, and measure prompt effectiveness over time.
 */
export const promptHistory = mysqlTable("prompt_history", {
  id: int("id").autoincrement().primaryKey(),
  gapId: varchar("gapId", { length: 32 }).notNull(), // e.g. 'DRIFT-3'
  sprintId: varchar("sprintId", { length: 16 }).notNull(), // e.g. 'S1'
  reportType: varchar("reportType", { length: 32 }).default("genius-mode"), // 'genius-mode' | 'standard'
  title: varchar("title", { length: 500 }).notNull(),
  prompt: text("prompt").notNull(), // The full generated prompt
  methodology: text("methodology"), // Which prompt engineering techniques were used
  scientificRationale: text("scientificRationale"), // Scientific principles informing the approach
  geniusInspiration: varchar("geniusInspiration", { length: 256 }), // Which genius inspired this prompt
  estimatedComplexity: varchar("estimatedComplexity", { length: 32 }), // low|medium|high|extreme
  prerequisites: json("prerequisites"), // JSON array of prerequisites
  validationSteps: json("validationSteps"), // JSON array of validation steps
  antiDriftChecks: json("antiDriftChecks"), // JSON array of anti-drift checks
  executionStatus: varchar("executionStatus", { length: 32 }).default("generated"), // generated|copied|executed|verified|failed
  executionNotes: text("executionNotes"), // User notes on execution result
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  createdBy: varchar("createdBy", { length: 64 }),
});

export type PromptHistoryItem = typeof promptHistory.$inferSelect;
export type InsertPromptHistoryItem = typeof promptHistory.$inferInsert;

/**
 * Version Snapshots — captures full roadmap state at a specific version for comparison.
 * Stores sprint states, task statuses, gap counts, and KPIs at the time a version was tagged.
 * Enables side-by-side comparison between any two versions to detect evolution and regressions.
 */
export const versionSnapshots = mysqlTable("version_snapshots", {
  id: int("id").autoincrement().primaryKey(),
  versionTag: varchar("versionTag", { length: 32 }).notNull(), // e.g. 'v0.1.0', 'v0.1.2'
  label: varchar("label", { length: 256 }),
  sprintStates: json("sprintStates"), // JSON: array of { sprintId, name, progress, taskCount, completedCount, blockedCount, status }
  taskStates: json("taskStates"), // JSON: array of { taskId, sprintId, status }
  gapStates: json("gapStates"), // JSON: array of { gapId, status: 'open'|'resolved'|'new' }
  kpis: json("kpis"), // JSON: { totalTasks, completedTasks, blockedTasks, overallProgress, healthScore }
  bucketListCount: int("bucketListCount").default(0),
  documentCount: int("documentCount").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  createdBy: varchar("createdBy", { length: 64 }),
});

export type VersionSnapshot = typeof versionSnapshots.$inferSelect;
export type InsertVersionSnapshot = typeof versionSnapshots.$inferInsert;

/**
 * Dynamic Sprints — database-driven sprint definitions for full CRUD without code changes.
 * Complements the static sprints.ts with database-managed sprints.
 */
export const sprintsDynamic = mysqlTable("sprints_dynamic", {
  id: int("id").autoincrement().primaryKey(),
  sprintId: varchar("sprintId", { length: 16 }).notNull().unique(), // e.g. 'S17', 'ST5'
  name: varchar("name", { length: 256 }).notNull(),
  focus: text("focus"),
  productLine: varchar("productLine", { length: 32 }).notNull(), // 'sonamusic' | 'quantum-tracker'
  horizon: varchar("horizon", { length: 32 }).notNull(), // 'stabilization' | 'consolidation' | 'evolution'
  priority: varchar("priority", { length: 32 }).default("medium"), // 'critical' | 'high' | 'medium' | 'low'
  status: varchar("status", { length: 32 }).default("planned"), // 'planned' | 'active' | 'completed'
  startDate: varchar("startDate", { length: 32 }),
  endDate: varchar("endDate", { length: 32 }),
  progress: int("progress").default(0),
  gapsResolved: json("gapsResolved"), // JSON array of gap IDs
  dependencies: json("dependencies"), // JSON array of sprint IDs
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  createdBy: varchar("createdBy", { length: 64 }),
});

export type SprintDynamic = typeof sprintsDynamic.$inferSelect;
export type InsertSprintDynamic = typeof sprintsDynamic.$inferInsert;

/**
 * Dynamic Tasks — database-driven task definitions for full CRUD.
 * Complements static task definitions in sprints.ts.
 */
export const tasksDynamic = mysqlTable("tasks_dynamic", {
  id: int("id").autoincrement().primaryKey(),
  taskId: varchar("taskId", { length: 32 }).notNull().unique(), // e.g. 'S17-T1'
  sprintId: varchar("sprintId", { length: 16 }).notNull(), // FK to sprint (static or dynamic)
  title: varchar("title", { length: 500 }).notNull(),
  status: varchar("status", { length: 32 }).default("pending"), // 'pending' | 'in-progress' | 'completed' | 'blocked'
  assignee: varchar("assignee", { length: 128 }),
  source: varchar("source", { length: 128 }), // e.g. 'R3', 'Insight-1'
  description: text("description"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  createdBy: varchar("createdBy", { length: 64 }),
});

export type TaskDynamic = typeof tasksDynamic.$inferSelect;
export type InsertTaskDynamic = typeof tasksDynamic.$inferInsert;

/**
 * Daily Progress Log — tracks daily progress snapshots for AI quality evaluation.
 * Used by the DynamicHeroText component to compute deltas.
 */
export const dailyProgressLog = mysqlTable("daily_progress_log", {
  id: int("id").autoincrement().primaryKey(),
  date: varchar("date", { length: 10 }).notNull(), // YYYY-MM-DD
  completedTasks: int("completedTasks").default(0),
  inProgressTasks: int("inProgressTasks").default(0),
  blockedTasks: int("blockedTasks").default(0),
  totalTasks: int("totalTasks").default(0),
  overallProgress: int("overallProgress").default(0),
  overrideCount: int("overrideCount").default(0),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type DailyProgressLog = typeof dailyProgressLog.$inferSelect;
export type InsertDailyProgressLog = typeof dailyProgressLog.$inferInsert;

/**
 * Task Comments — enables team discussion on individual tasks.
 * Each comment is linked to a specific task within a sprint.
 *
 * Sprint: ST2 — Tracker Collaboration Features
 *
 * Design principles:
 * - Game Theory: Visible authorship encourages thoughtful contributions (reputation effect)
 * - Neuroscience: Threaded discussion reduces cognitive load vs. flat chat
 * - PNL: "Comment" framing (not "feedback") encourages collaborative tone
 */
export const taskComments = mysqlTable("task_comments", {
  id: int("id").autoincrement().primaryKey(),
  taskId: varchar("taskId", { length: 64 }).notNull(),
  sprintId: varchar("sprintId", { length: 64 }).notNull(),
  userId: int("userId").notNull(),
  userName: varchar("userName", { length: 255 }).notNull(),
  userRole: varchar("userRole", { length: 32 }).default("user"),
  content: text("content").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type TaskComment = typeof taskComments.$inferSelect;
export type InsertTaskComment = typeof taskComments.$inferInsert;

/**
 * Notifications — persists real-time WebSocket notifications to database.
 * Ensures notification history survives page reloads and is available across sessions.
 *
 * Sprint: ST4 — Collaboration & Notifications (T8)
 *
 * Design principles:
 * - Neuroscience: Persistent notifications reduce anxiety of missing updates (FOMO reduction)
 * - Game Theory: Read/unread state creates engagement loops without overwhelming
 * - CAS Theory: Notifications as emergent signals from system activity
 */
export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(), // Target user (or 0 for broadcast)
  type: varchar("type", { length: 64 }).notNull(), // 'comment-created' | 'comment-deleted' | 'task-status-changed'
  event: varchar("event", { length: 128 }).notNull(), // Human-readable event title
  data: json("data"), // Full notification payload (sprintId, taskId, userName, etc.)
  isRead: int("isRead").default(0), // 0 = unread, 1 = read
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;

/**
 * Error Logs — captures errors submitted by users with AI analysis and sprint traceability.
 *
 * Sprint: S10 — Quality, Observability & Hardening
 *
 * Design principles:
 * - Cybernetics: Error feedback loops drive system improvement (Ashby's Law of Requisite Variety)
 * - Neuroscience: Structured error capture reduces cognitive load during debugging
 * - Game Theory: Traceability creates accountability and incentivises resolution
 */
export const errorLogs = mysqlTable("error_logs", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  userName: varchar("userName", { length: 255 }),
  source: mysqlEnum("source", ["manual", "frontend-crash", "frontend-unhandled", "frontend-promise", "trpc-query", "trpc-mutation", "server-middleware", "server-cron"]).default("manual").notNull(),
  errorText: text("errorText").notNull(), // Original error text / stack trace
  context: text("context"), // Optional context (what was being done)
  component: varchar("component", { length: 255 }), // React component that crashed
  pageUrl: text("pageUrl"), // URL where error occurred
  userAgent: text("userAgent"), // Browser user agent
  metadata: text("metadata"), // JSON blob with extra context (tRPC path, query input, etc.)
  sprintId: varchar("sprintId", { length: 32 }), // Linked sprint (optional)
  taskId: varchar("taskId", { length: 64 }), // Linked task (optional)
  severity: mysqlEnum("severity", ["critical", "high", "medium", "low"]).default("medium").notNull(),
  status: mysqlEnum("status", ["new", "analyzing", "analyzed", "resolved", "wont-fix"]).default("new").notNull(),
  aiAnalysis: text("aiAnalysis"), // AI-generated analysis (markdown)
  aiSuggestedFix: text("aiSuggestedFix"), // AI-suggested fix (markdown)
  aiConfidence: int("aiConfidence"), // 0-100 confidence score
  aiSprintMapping: varchar("aiSprintMapping", { length: 32 }), // AI-suggested sprint
  aiTaskMapping: varchar("aiTaskMapping", { length: 64 }), // AI-suggested task
  resolvedAt: timestamp("resolvedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type ErrorLog = typeof errorLogs.$inferSelect;
export type InsertErrorLog = typeof errorLogs.$inferInsert;

/**
 * Async Jobs — DB-backed persistent job queue for long-running LLM operations.
 * Solves the Manus.space proxy 30s timeout by decoupling request/response:
 * 1. Submit: Creates a pending job row, returns jobId in <2s
 * 2. Process: Server runs LLM in background, updates row to completed/failed
 * 3. Poll: Frontend polls this table every 3s until result is ready
 *
 * Unlike in-memory queues, this survives server restarts during deploys.
 *
 * Sprint: ST3 — AI Engine Resilience & Proxy Timeout Fix
 *
 * Design principles:
 * - Cybernetics: Decoupled feedback loop (submit → process → poll) absorbs proxy latency
 * - CAS Theory: Emergent resilience through persistence layer
 * - Game Theory: Retry mechanism prevents user abandonment
 */
export const asyncJobs = mysqlTable("async_jobs", {
  id: int("id").autoincrement().primaryKey(),
  jobId: varchar("jobId", { length: 64 }).notNull().unique(), // UUID for client reference
  jobType: varchar("jobType", { length: 64 }).notNull(), // 'ai-analyze' | 'ai-evolution' | 'ai-objectives' | 'ai-integration' | 'gap-prompt' | 'gap-analyze-version'
  status: varchar("status", { length: 32 }).default("pending").notNull(), // 'pending' | 'processing' | 'completed' | 'failed'
  input: json("input"), // JSON: the mutation input parameters
  result: json("result"), // JSON: the mutation result (null until completed)
  error: text("error"), // Error message if failed
  progress: varchar("progress", { length: 256 }), // Human-readable progress message
  userId: varchar("userId", { length: 64 }), // Who submitted the job
  startedAt: timestamp("startedAt"), // When processing began
  completedAt: timestamp("completedAt"), // When processing finished
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type AsyncJob = typeof asyncJobs.$inferSelect;
export type InsertAsyncJob = typeof asyncJobs.$inferInsert;

/**
 * Error Log Archives — Stores snapshots of error logs before "Clear All".
 * V0.2.19: Users can archive errors before clearing, maintaining a history trail.
 * Each archive contains a JSON array of all errors at the time of archiving.
 *
 * Sprint: ST1 — Tracker Self-Monitoring & Stabilization
 */
export const errorLogArchives = mysqlTable("error_log_archives", {
  id: int("id").autoincrement().primaryKey(),
  archiveName: varchar("archiveName", { length: 255 }).notNull(), // e.g., "Archive 2026-02-15 10:30"
  errorCount: int("errorCount").notNull(), // Number of errors in this archive
  payload: json("payload").notNull(), // JSON array of all error log rows
  archivedBy: varchar("archivedBy", { length: 255 }), // User who triggered the archive
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type ErrorLogArchive = typeof errorLogArchives.$inferSelect;
export type InsertErrorLogArchive = typeof errorLogArchives.$inferInsert;

/**
 * Prompt Evolution Versions — tracks versioned system prompts for each AI endpoint.
 * Implements the SCOPE Framework (Pei et al., 2025) self-evolving pattern:
 * prompts evolve based on aggregated accept/reject feedback from users.
 * Each version stores the full prompt content, metrics, and lineage.
 *
 * Scientific basis:
 * - SCOPE: Dual-Stream prompt optimization (tactical + strategic)
 * - Friston: Free-energy minimization — prompts reduce prediction error over time
 * - Ashby: Law of Requisite Variety — prompt complexity matches task complexity
 */
export const promptEvolutionVersions = mysqlTable("prompt_evolution_versions", {
  id: int("id").autoincrement().primaryKey(),
  templateId: varchar("templateId", { length: 64 }).notNull(), // e.g. 'moscow-generator', 'prompt-analyzer', 'entry-refiner'
  version: int("version").notNull().default(1),
  content: text("content").notNull(), // Full system prompt text
  active: int("active").notNull().default(1), // 1 = active, 0 = superseded
  parentVersion: int("parentVersion"), // Previous version this evolved from (null for v1)
  evolutionReason: text("evolutionReason"), // Why this version was created
  metrics: json("metrics"), // { acceptRate, rejectRate, totalUsages, avgAlignmentScore }
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type PromptEvolutionVersion = typeof promptEvolutionVersions.$inferSelect;
export type InsertPromptEvolutionVersion = typeof promptEvolutionVersions.$inferInsert;

/**
 * Prompt Feedback — records user accept/reject/modify signals for AI suggestions.
 * Aggregated feedback drives prompt evolution via the SCOPE pattern.
 * After N feedback events (threshold: 10), the system evaluates whether
 * to evolve the active prompt version.
 *
 * Scientific basis:
 * - Cybernetics: Error-correcting feedback loop (Wiener, 1948)
 * - PNL: Reframing — rejected suggestions inform what NOT to generate
 * - CAS: Emergent prompt quality from accumulated micro-decisions
 */
export const promptFeedback = mysqlTable("prompt_feedback", {
  id: int("id").autoincrement().primaryKey(),
  templateId: varchar("templateId", { length: 64 }).notNull(), // Which prompt template was used
  promptVersionId: int("promptVersionId").notNull(), // Which version was active when generated
  suggestionId: varchar("suggestionId", { length: 64 }).notNull(), // Unique ID of the suggestion
  outcome: varchar("outcome", { length: 32 }).notNull(), // 'accepted' | 'rejected' | 'modified'
  originalTitle: varchar("originalTitle", { length: 500 }),
  modifiedTitle: varchar("modifiedTitle", { length: 500 }), // If user modified before accepting
  moscowPriority: varchar("moscowPriority", { length: 32 }), // 'must-have' | 'should-have' | 'nice-to-have'
  userNotes: text("userNotes"), // Optional user explanation
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  createdBy: varchar("createdBy", { length: 64 }),
});
export type PromptFeedbackRecord = typeof promptFeedback.$inferSelect;
export type InsertPromptFeedbackRecord = typeof promptFeedback.$inferInsert;

/**
 * Sprint Approvals — Sprint Approval Gate (ST4-APPROVAL)
 *
 * Records user review and sign-off for sprint completion.
 * Each approval creates an immutable audit log entry.
 *
 * Architecture:
 * - Admin-only approval (role-gated via protectedProcedure)
 * - Immutable audit trail: once approved, cannot be revoked
 * - Links to sprint ID, user, timestamp, and optional notes
 *
 * Scientific basis:
 * - Governance: Formal sign-off prevents scope creep and drift
 * - Cybernetics: Closure signal for feedback loops (Ashby, 1956)
 * - CAS: Approval acts as phase transition marker in complex systems
 */
export const sprintApprovals = mysqlTable("sprint_approvals", {
  id: int("id").autoincrement().primaryKey(),
  sprintId: varchar("sprintId", { length: 32 }).notNull(),
  approvedBy: varchar("approvedBy", { length: 128 }).notNull(),
  approvedByUserId: int("approvedByUserId"),
  approvedAt: timestamp("approvedAt").defaultNow().notNull(),
  notes: text("notes"),
  /** JSON audit data: sprint state at approval time */
  auditData: text("auditData"),
  /** Sprint status at time of approval */
  sprintStatus: varchar("sprintStatus", { length: 32 }),
  /** Sprint progress at time of approval */
  sprintProgress: int("sprintProgress"),
  /** Total tasks at time of approval */
  totalTasks: int("totalTasks"),
  /** Completed tasks at time of approval */
  completedTasks: int("completedTasks"),
});
export type SprintApproval = typeof sprintApprovals.$inferSelect;
export type InsertSprintApproval = typeof sprintApprovals.$inferInsert;


/**
 * UAT (User Acceptance Testing) definitions per sprint.
 * Each sprint can have multiple UAT scenarios that the user must validate.
 * The AI engine generates resolution prompts based on UAT results.
 */
export const uatDefinitions = mysqlTable("uat_definitions", {
  id: int("id").autoincrement().primaryKey(),
  sprintId: varchar("sprintId", { length: 32 }).notNull(),
  taskId: varchar("taskId", { length: 64 }),
  /** Short title for the UAT scenario */
  title: varchar("title", { length: 256 }).notNull(),
  /** Detailed description of what the user should test */
  description: text("description"),
  /** Expected result / acceptance criteria */
  expectedResult: text("expectedResult"),
  /** Steps to reproduce */
  steps: text("steps"),
  /** Priority: critical, high, medium, low */
  priority: varchar("priority", { length: 16 }).default("medium"),
  /** Status: pending, passed, failed, blocked */
  status: varchar("status", { length: 16 }).default("pending"),
  /** Order within the sprint */
  sortOrder: int("sortOrder").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  createdBy: varchar("createdBy", { length: 64 }),
});
export type UATDefinition = typeof uatDefinitions.$inferSelect;
export type InsertUATDefinition = typeof uatDefinitions.$inferInsert;

/**
 * UAT submissions — user feedback with file uploads, screenshots, and pasted content.
 * The AI engine analyzes submissions to generate resolution prompts.
 */
export const uatSubmissions = mysqlTable("uat_submissions", {
  id: int("id").autoincrement().primaryKey(),
  uatId: int("uatId").notNull(),
  sprintId: varchar("sprintId", { length: 32 }).notNull(),
  /** User verdict: passed, failed, partial, blocked */
  verdict: varchar("verdict", { length: 16 }).notNull(),
  /** Free-text feedback from the user */
  feedback: text("feedback"),
  /** JSON array of file attachments: [{url, filename, mimeType, size}] */
  attachments: text("attachments"),
  /** Pasted content (text, logs, error messages) */
  pastedContent: text("pastedContent"),
  /** AI analysis result (generated after submission) */
  aiAnalysis: text("aiAnalysis"),
  /** AI-generated resolution prompt */
  resolutionPrompt: text("resolutionPrompt"),
  /** AI confidence score (0-100) */
  aiConfidence: int("aiConfidence"),
  submittedBy: varchar("submittedBy", { length: 128 }),
  submittedByUserId: int("submittedByUserId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type UATSubmission = typeof uatSubmissions.$inferSelect;
export type InsertUATSubmission = typeof uatSubmissions.$inferInsert;
