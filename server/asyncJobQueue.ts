/**
 * Async Job Queue — In-memory job queue for long-running LLM calls.
 *
 * Problem: Manus.space proxy has ~30s timeout. LLM calls take 10-60s.
 * Proxy returns "Service Unavailable" before Express can respond.
 *
 * Solution: Submit → Process in background → Poll for result (or SSE push).
 *
 * Architecture:
 *   1. Client calls mutation → server creates job, returns jobId immediately (<2s)
 *   2. Server processes LLM call in background (no HTTP timeout pressure)
 *   3. Client polls job status every 3s via query endpoint
 *   4. When job completes, SSE pushes result for instant notification
 *
 * Design: In-memory Map (no Redis/Bull needed for single-instance deployment).
 * Jobs auto-expire after 10 minutes to prevent memory leaks.
 *
 * Sprint: S10 — Quality, Observability & Hardening
 * V0.2.11: Async job pattern for proxy timeout resilience
 */

import { broadcastEvent } from "./sseServer";

// ── Types ──

export type JobStatus = "pending" | "processing" | "completed" | "failed";

export interface AsyncJob<T = any> {
  id: string;
  status: JobStatus;
  result: T | null;
  error: string | null;
  createdAt: number;
  startedAt: number | null;
  completedAt: number | null;
  type: string; // e.g. "aiInsights.analyze", "gapAnalysis.analyzeVersion"
  progress?: string; // optional progress message
}

// ── State ──

const jobs = new Map<string, AsyncJob>();
const JOB_TTL_MS = 10 * 60 * 1000; // 10 minutes
const CLEANUP_INTERVAL_MS = 60 * 1000; // Clean up every 60s

// ── Job ID Generator ──

let jobCounter = 0;

function generateJobId(): string {
  jobCounter++;
  const timestamp = Date.now().toString(36);
  const counter = jobCounter.toString(36).padStart(4, "0");
  const random = Math.random().toString(36).substring(2, 6);
  return `job_${timestamp}_${counter}_${random}`;
}

// ── Core API ──

/**
 * Create a new async job and start processing immediately.
 * Returns the jobId so the client can poll for results.
 *
 * @param type - Job type identifier (e.g. "aiInsights.analyze")
 * @param processor - Async function that does the actual work (LLM call)
 * @returns jobId string
 */
export function createJob<T>(
  type: string,
  processor: () => Promise<T>
): string {
  const id = generateJobId();

  const job: AsyncJob<T> = {
    id,
    status: "pending",
    result: null,
    error: null,
    createdAt: Date.now(),
    startedAt: null,
    completedAt: null,
    type,
    progress: "Queued for processing...",
  };

  jobs.set(id, job);

  // Process in background (fire-and-forget from HTTP perspective)
  processJob(id, processor);

  return id;
}

/**
 * Get the current state of a job.
 * Returns null if job doesn't exist or has expired.
 */
export function getJob(id: string): AsyncJob | null {
  const job = jobs.get(id);
  if (!job) return null;

  // Check if expired
  if (Date.now() - job.createdAt > JOB_TTL_MS) {
    jobs.delete(id);
    return null;
  }

  return { ...job }; // Return a copy
}

/**
 * Get all active jobs (for monitoring)
 */
export function getActiveJobs(): AsyncJob[] {
  const now = Date.now();
  const active: AsyncJob[] = [];

  Array.from(jobs.entries()).forEach(([id, job]) => {
    if (now - job.createdAt > JOB_TTL_MS) {
      jobs.delete(id);
      return;
    }
    active.push({ ...job });
  });

  return active;
}

// ── Internal Processing ──

async function processJob<T>(
  id: string,
  processor: () => Promise<T>
): Promise<void> {
  const job = jobs.get(id);
  if (!job) return;

  // Mark as processing
  job.status = "processing";
  job.startedAt = Date.now();
  job.progress = "Processing LLM request...";

  try {
    const result = await processor();

    // Mark as completed
    job.status = "completed";
    job.result = result;
    job.completedAt = Date.now();
    job.progress = "Completed";

    console.log(
      `[AsyncJob] ${job.type} completed in ${job.completedAt - job.startedAt!}ms (job: ${id})`
    );

    // Push result via SSE for instant notification
    try {
      broadcastEvent("job-completed", {
        jobId: id,
        type: job.type,
        status: "completed",
        duration: job.completedAt - job.startedAt!,
      });
    } catch {
      // SSE broadcast is best-effort
    }
  } catch (error: any) {
    // Mark as failed
    job.status = "failed";
    job.error = error.message || "Unknown error";
    job.completedAt = Date.now();
    job.progress = "Failed";

    console.error(
      `[AsyncJob] ${job.type} failed after ${Date.now() - job.startedAt!}ms (job: ${id}):`,
      error.message
    );

    // Push failure via SSE
    try {
      broadcastEvent("job-completed", {
        jobId: id,
        type: job.type,
        status: "failed",
        error: error.message,
      });
    } catch {
      // SSE broadcast is best-effort
    }
  }
}

// ── Cleanup ──

/**
 * Remove expired jobs from memory
 */
function cleanupExpiredJobs(): void {
  const now = Date.now();
  let cleaned = 0;

  Array.from(jobs.entries()).forEach(([id, job]) => {
    if (now - job.createdAt > JOB_TTL_MS) {
      jobs.delete(id);
      cleaned++;
    }
  });

  if (cleaned > 0) {
    console.log(`[AsyncJob] Cleaned up ${cleaned} expired jobs (active: ${jobs.size})`);
  }
}

// Start cleanup interval
setInterval(cleanupExpiredJobs, CLEANUP_INTERVAL_MS);

/**
 * Get queue stats for monitoring
 */
export function getQueueStats(): {
  total: number;
  pending: number;
  processing: number;
  completed: number;
  failed: number;
} {
  let pending = 0;
  let processing = 0;
  let completed = 0;
  let failed = 0;

  jobs.forEach((job) => {
    switch (job.status) {
      case "pending":
        pending++;
        break;
      case "processing":
        processing++;
        break;
      case "completed":
        completed++;
        break;
      case "failed":
        failed++;
        break;
    }
  });

  return { total: jobs.size, pending, processing, completed, failed };
}
