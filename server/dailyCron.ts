/**
 * SONA Sprint Tracker — Daily Progress Cron Job
 * 
 * Calculates daily progress metrics from the database (sprints_dynamic + tasks_dynamic)
 * and saves a snapshot to daily_progress_log for AI quality evaluation deltas.
 * 
 * Runs:
 * - On server startup (first boot seed)
 * - Every 24 hours via setInterval
 * 
 * The DynamicHeroText component reads the latest snapshot to display
 * progress-since-last-cycle badges.
 */

import { getDb } from "./db";
import { sprintsDynamic, tasksDynamic, taskStatusOverrides, dailyProgressLog } from "../drizzle/schema";
import { eq, desc, count, sql } from "drizzle-orm";
import { seedSprintsToDatabase } from "./seedSprints";
import { runAutoEscalation } from "./staleAlerts";

const CRON_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24 hours
let cronTimer: ReturnType<typeof setInterval> | null = null;

/**
 * Calculate current progress metrics from the database.
 * Merges tasks_dynamic statuses with task_status_overrides.
 */
async function calculateProgressMetrics() {
  const db = await getDb();
  if (!db) return null;

  // Get all dynamic tasks
  const allTasks = await db.select().from(tasksDynamic);
  
  // Get all status overrides (these take precedence)
  const overrides = await db.select().from(taskStatusOverrides);
  const overrideMap = new Map(overrides.map(o => [o.taskId, o.status]));

  // Merge: override status takes precedence
  const mergedTasks = allTasks.map(t => ({
    ...t,
    effectiveStatus: overrideMap.get(t.taskId) || t.status || 'pending',
  }));

  const totalTasks = mergedTasks.length;
  const completedTasks = mergedTasks.filter(t => t.effectiveStatus === 'completed').length;
  const inProgressTasks = mergedTasks.filter(t => t.effectiveStatus === 'in-progress').length;
  const blockedTasks = mergedTasks.filter(t => t.effectiveStatus === 'blocked').length;
  const overallProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // Get all dynamic sprints
  const allSprints = await db.select().from(sprintsDynamic);
  const activeSprints = allSprints.filter(s => s.status === 'active').length;
  const completedSprints = allSprints.filter(s => s.status === 'completed').length;

  return {
    totalSprints: allSprints.length,
    activeSprints,
    completedSprints,
    completedTasks,
    inProgressTasks,
    blockedTasks,
    totalTasks,
    overallProgress,
    overrideCount: overrides.length,
  };
}

/**
 * Save a daily progress snapshot to the database.
 * Uses today's date as the key (upsert semantics).
 */
export async function saveDailySnapshot(): Promise<{
  success: boolean;
  date: string;
  metrics: Record<string, number> | null;
  isNew: boolean;
}> {
  const db = await getDb();
  if (!db) return { success: false, date: '', metrics: null, isNew: false };

  const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  const metrics = await calculateProgressMetrics();
  if (!metrics) return { success: false, date: today, metrics: null, isNew: false };

  // Check if today's snapshot already exists
  const existing = await db.select().from(dailyProgressLog)
    .where(eq(dailyProgressLog.date, today)).limit(1);

  if (existing.length > 0) {
    // Update existing snapshot
    await db.update(dailyProgressLog).set({
      completedTasks: metrics.completedTasks,
      inProgressTasks: metrics.inProgressTasks,
      blockedTasks: metrics.blockedTasks,
      totalTasks: metrics.totalTasks,
      overallProgress: metrics.overallProgress,
      overrideCount: metrics.overrideCount,
      notes: `Auto-updated at ${new Date().toISOString()} | ${metrics.activeSprints} active sprints, ${metrics.completedSprints} completed`,
    }).where(eq(dailyProgressLog.date, today));

    return { success: true, date: today, metrics, isNew: false };
  }

  // Insert new snapshot
  await db.insert(dailyProgressLog).values({
    date: today,
    completedTasks: metrics.completedTasks,
    inProgressTasks: metrics.inProgressTasks,
    blockedTasks: metrics.blockedTasks,
    totalTasks: metrics.totalTasks,
    overallProgress: metrics.overallProgress,
    overrideCount: metrics.overrideCount,
    notes: `Daily snapshot | ${metrics.activeSprints} active sprints, ${metrics.completedSprints} completed`,
  });

  return { success: true, date: today, metrics, isNew: true };
}

/**
 * Initialize the daily cron job.
 * Called from server startup.
 */
export async function initDailyCron() {
  console.log('[DailyCron] Initializing daily progress cron job...');

  // First: ensure sprints are seeded
  try {
    const seedResult = await seedSprintsToDatabase();
    console.log(`[DailyCron] Seed: ${seedResult.sprintsUpserted} sprints, ${seedResult.tasksUpserted} tasks synced (${seedResult.totalSprints} sprints, ${seedResult.totalTasks} tasks in SSOT)`);
  } catch (err) {
    console.warn('[DailyCron] Seed failed (non-fatal):', err);
  }

  // Second: save today's snapshot
  try {
    const snapshot = await saveDailySnapshot();
    console.log(`[DailyCron] Snapshot for ${snapshot.date}: ${snapshot.isNew ? 'NEW' : 'UPDATED'} | Progress: ${snapshot.metrics?.overallProgress}%`);
  } catch (err) {
    console.warn('[DailyCron] Snapshot failed (non-fatal):', err);
  }

  // Third: run stale bucket list alerts
  try {
    const escalation = await runAutoEscalation();
    console.log(`[DailyCron] Stale alerts: ${escalation.totalStale} stale items, ${escalation.notificationsSent} notifications sent`);
  } catch (err) {
    console.warn('[DailyCron] Stale alerts failed (non-fatal):', err);
  }

  // Fourth: schedule recurring job every 24h
  if (cronTimer) clearInterval(cronTimer);
  cronTimer = setInterval(async () => {
    try {
      const snapshot = await saveDailySnapshot();
      console.log(`[DailyCron] Daily snapshot: ${snapshot.date} | Progress: ${snapshot.metrics?.overallProgress}%`);
      // Run stale alerts in recurring cycle too
      const escalation = await runAutoEscalation();
      if (escalation.totalStale > 0) {
        console.log(`[DailyCron] Stale alerts: ${escalation.totalStale} stale, ${escalation.notificationsSent} notifications`);
      }
    } catch (err) {
      console.warn('[DailyCron] Scheduled job failed:', err);
    }
  }, CRON_INTERVAL_MS);

  console.log(`[DailyCron] Scheduled: next snapshot in ${CRON_INTERVAL_MS / 3600000}h`);
}

/**
 * Stop the cron job (for graceful shutdown).
 */
export function stopDailyCron() {
  if (cronTimer) {
    clearInterval(cronTimer);
    cronTimer = null;
    console.log('[DailyCron] Stopped');
  }
}
