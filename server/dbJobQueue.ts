/**
 * DB-Backed Async Job Queue
 * 
 * V0.2.18: STABILIZATION — Added:
 *   - 120s hard timeout for LLM jobs (prevents infinite "analyzing" state)
 *   - SSE broadcast on job completion/failure (so frontend gets instant notification)
 *   - Stale job recovery (jobs stuck in "processing" for >3min are auto-failed)
 *   - Detailed error logging with stack traces
 *   - try/catch around every DB operation to prevent silent failures
 * 
 * Flow:
 * 1. Submit: Creates a pending job row, returns jobId in <2s
 * 2. Process: Server runs LLM in background via setImmediate(), updates row
 * 3. Notify: SSE broadcasts "job-completed" event to all connected clients
 * 4. Poll: Frontend polls the DB every 3s as fallback if SSE missed
 * 
 * Sprint: ST3 — AI Engine Resilience & Proxy Timeout Fix
 */

import { getDb } from "./db";
import { asyncJobs } from "../drizzle/schema";
import { eq, and, lt, inArray } from "drizzle-orm";
import { randomUUID } from "crypto";

export type JobStatus = "pending" | "processing" | "completed" | "failed";

export interface CreateJobParams {
  jobType: string;
  input: Record<string, unknown>;
  userId?: string;
}

export interface JobRecord {
  jobId: string;
  jobType: string;
  status: JobStatus;
  input: Record<string, unknown> | null;
  result: unknown;
  error: string | null;
  progress: string | null;
  createdAt: Date;
  completedAt: Date | null;
}

// ── Constants ──
const JOB_TIMEOUT_MS = 300_000; // V0.2.21: 300s (5min) — accommodates 120s fetch + 2 retries + backoff in production
const STALE_JOB_THRESHOLD_MS = 600_000; // V0.2.21: 10min — must be > JOB_TIMEOUT_MS to avoid premature cleanup

// ── SSE Broadcast Hook ──
// Set by sseServer.ts at init time to avoid circular imports
let _broadcastFn: ((event: string, data: any) => void) | null = null;

export function setJobBroadcastFn(fn: (event: string, data: any) => void): void {
  _broadcastFn = fn;
}

function notifyJobComplete(jobId: string, jobType: string, status: "completed" | "failed"): void {
  if (_broadcastFn) {
    try {
      _broadcastFn("job-completed", { jobId, jobType, status, timestamp: Date.now() });
    } catch (err) {
      console.warn("[DbJobQueue] Failed to broadcast job completion:", err);
    }
  }
}

/**
 * Create a new job in the database with status 'pending'.
 * Returns the jobId immediately (< 2s response time).
 */
export async function createDbJob(params: CreateJobParams): Promise<string> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const jobId = randomUUID();

  await db.insert(asyncJobs).values({
    jobId,
    jobType: params.jobType,
    status: "pending",
    input: params.input,
    userId: params.userId || null,
    progress: "Queued for processing...",
  });

  return jobId;
}

/**
 * Update job status to 'processing' with a progress message.
 */
export async function markJobProcessing(jobId: string, progress?: string): Promise<void> {
  try {
    const db = await getDb();
    if (!db) return;

    await db.update(asyncJobs)
      .set({
        status: "processing",
        progress: progress || "Processing...",
        startedAt: new Date(),
      })
      .where(eq(asyncJobs.jobId, jobId));
  } catch (err) {
    console.error(`[DbJobQueue] Failed to mark job ${jobId} as processing:`, err);
  }
}

/**
 * Mark job as completed with the result payload.
 */
export async function markJobCompleted(jobId: string, result: unknown, jobType?: string): Promise<void> {
  try {
    const db = await getDb();
    if (!db) return;

    await db.update(asyncJobs)
      .set({
        status: "completed",
        result: result as any,
        progress: "Analysis complete",
        completedAt: new Date(),
      })
      .where(eq(asyncJobs.jobId, jobId));

    // Notify connected clients via SSE
    notifyJobComplete(jobId, jobType || "unknown", "completed");
  } catch (err) {
    console.error(`[DbJobQueue] Failed to mark job ${jobId} as completed:`, err);
  }
}

/**
 * Mark job as failed with an error message.
 */
export async function markJobFailed(jobId: string, error: string, jobType?: string): Promise<void> {
  try {
    const db = await getDb();
    if (!db) return;

    await db.update(asyncJobs)
      .set({
        status: "failed",
        error,
        progress: "Failed",
        completedAt: new Date(),
      })
      .where(eq(asyncJobs.jobId, jobId));

    // Notify connected clients via SSE
    notifyJobComplete(jobId, jobType || "unknown", "failed");
  } catch (err) {
    console.error(`[DbJobQueue] Failed to mark job ${jobId} as failed:`, err);
  }
}

/**
 * Poll a job's current status from the database.
 * This is the endpoint the frontend calls every 3s.
 */
export async function pollDbJob(jobId: string): Promise<JobRecord | null> {
  try {
    const db = await getDb();
    if (!db) return null;

    const rows = await db.select().from(asyncJobs).where(eq(asyncJobs.jobId, jobId)).limit(1);
    if (rows.length === 0) return null;

    const row = rows[0];
    return {
      jobId: row.jobId,
      jobType: row.jobType,
      status: row.status as JobStatus,
      input: row.input as Record<string, unknown> | null,
      result: row.result,
      error: row.error,
      progress: row.progress,
      createdAt: row.createdAt,
      completedAt: row.completedAt,
    };
  } catch (err) {
    console.error(`[DbJobQueue] Failed to poll job ${jobId}:`, err);
    return null;
  }
}

/**
 * Clean up old completed/failed jobs (older than 24 hours).
 * Also recovers stale "processing" jobs that have been stuck.
 */
export async function cleanupOldJobs(): Promise<number> {
  try {
    const db = await getDb();
    if (!db) return 0;

    // 1. Recover stale processing jobs (stuck for > STALE_JOB_THRESHOLD_MS)
    const staleCutoff = new Date(Date.now() - STALE_JOB_THRESHOLD_MS);
    await db.update(asyncJobs)
      .set({
        status: "failed",
        error: "Job timed out — stuck in processing for too long",
        progress: "Timed out",
        completedAt: new Date(),
      })
      .where(
        and(
          eq(asyncJobs.status, "processing"),
          lt(asyncJobs.createdAt, staleCutoff)
        )
      );

    // 2. Clean up old completed/failed jobs (> 24h)
    const cleanupCutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
    await db.delete(asyncJobs)
      .where(
        and(
          inArray(asyncJobs.status, ["completed", "failed"]),
          lt(asyncJobs.completedAt, cleanupCutoff)
        )
      );

    return 0;
  } catch (err) {
    console.error("[DbJobQueue] Cleanup failed:", err);
    return 0;
  }
}

/**
 * Promise-based timeout wrapper.
 * Rejects with a clear error after the specified duration.
 */
function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`[Timeout] ${label} exceeded ${ms / 1000}s limit`));
    }, ms);

    promise
      .then((result) => { clearTimeout(timer); resolve(result); })
      .catch((err) => { clearTimeout(timer); reject(err); });
  });
}

/**
 * Helper: Run an async function as a background job.
 * Creates the job, starts processing, and handles success/failure.
 * 
 * V0.2.18: Added 120s hard timeout to prevent infinite "analyzing" state.
 * 
 * Usage in routers.ts:
 * ```
 * const jobId = await runAsDbJob({
 *   jobType: 'ai-analyze',
 *   input: { category },
 *   userId: ctx.user?.openId,
 *   execute: async (updateProgress) => {
 *     updateProgress("Calling AEGIS-1...");
 *     const result = await invokeLLM({ messages: [...] });
 *     return JSON.parse(result.choices[0].message.content);
 *   }
 * });
 * return { jobId };
 * ```
 */
export async function runAsDbJob(params: {
  jobType: string;
  input: Record<string, unknown>;
  userId?: string;
  execute: (updateProgress: (msg: string) => Promise<void>) => Promise<unknown>;
}): Promise<string> {
  const jobId = await createDbJob({
    jobType: params.jobType,
    input: params.input,
    userId: params.userId,
  });

  // Fire-and-forget: process in background
  setImmediate(async () => {
    const startTime = Date.now();
    try {
      await markJobProcessing(jobId, "Starting analysis...");

      const updateProgress = async (msg: string) => {
        try {
          const db = await getDb();
          if (db) {
            await db.update(asyncJobs)
              .set({ progress: msg })
              .where(eq(asyncJobs.jobId, jobId));
          }
        } catch (err) {
          console.warn(`[DbJobQueue] Failed to update progress for ${jobId}:`, err);
        }
      };

      // Wrap the execute function with a hard timeout
      const result = await withTimeout(
        params.execute(updateProgress),
        JOB_TIMEOUT_MS,
        `Job ${params.jobType}`
      );

      await markJobCompleted(jobId, result, params.jobType);
      
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
      console.log(`[DbJobQueue] Job ${jobId} (${params.jobType}) completed in ${elapsed}s`);
    } catch (err: any) {
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
      const errorMsg = err?.message || "Unknown error during processing";
      console.error(`[DbJobQueue] Job ${jobId} (${params.jobType}) failed after ${elapsed}s:`, errorMsg);
      
      // Ensure we always mark the job as failed, even if markJobFailed itself fails
      try {
        await markJobFailed(jobId, errorMsg, params.jobType);
      } catch (dbErr) {
        console.error(`[DbJobQueue] CRITICAL: Failed to mark job ${jobId} as failed:`, dbErr);
      }
    }
  });

  return jobId;
}

/**
 * Start periodic cleanup of stale/old jobs.
 * Call once at server startup.
 */
export function startJobCleanupInterval(): void {
  // Run cleanup every 5 minutes
  setInterval(() => {
    cleanupOldJobs().catch(err => {
      console.warn("[DbJobQueue] Periodic cleanup error:", err);
    });
  }, 5 * 60 * 1000);

  // Also run immediately on startup to recover any stale jobs from a crash
  cleanupOldJobs().catch(err => {
    console.warn("[DbJobQueue] Initial cleanup error:", err);
  });

  console.log("[DbJobQueue] Periodic cleanup started (every 5min)");
}
