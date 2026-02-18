import { desc, eq, and, or, sql, gte, lte } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser, users,
  aiInsightsHistory, InsertAIInsightsHistory,
  objectives, InsertObjective,
  bucketList, InsertBucketListItem,
  versions, InsertVersion,
  documents, InsertDocument,
  contextSnapshots, InsertContextSnapshot,
  promptTemplates, InsertPromptTemplate,
  taskStatusOverrides, InsertTaskStatusOverride,
  sprintsDynamic, InsertSprintDynamic,
  tasksDynamic, InsertTaskDynamic,
  dailyProgressLog, InsertDailyProgressLog,
  taskComments, InsertTaskComment,
  notifications, InsertNotification,
  errorLogs, InsertErrorLog,
  errorLogArchives, InsertErrorLogArchive,
  promptEvolutionVersions, InsertPromptEvolutionVersion,
  promptFeedback, InsertPromptFeedbackRecord,
  uatDefinitions, InsertUATDefinition,
  uatSubmissions, InsertUATSubmission,
} from "../drizzle/schema";
import { staticSprints } from "@shared/sprintSeedData";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ==================== Users ====================

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) { console.warn("[Database] Cannot upsert user: database not available"); return; }
  try {
    const values: InsertUser = { openId: user.openId };
    const updateSet: Record<string, unknown> = {};
    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];
    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };
    textFields.forEach(assignNullable);
    if (user.lastSignedIn !== undefined) { values.lastSignedIn = user.lastSignedIn; updateSet.lastSignedIn = user.lastSignedIn; }
    if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
    else if (user.openId === ENV.ownerOpenId) { values.role = 'admin'; updateSet.role = 'admin'; }
    if (!values.lastSignedIn) values.lastSignedIn = new Date();
    if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
    await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
  } catch (error) { console.error("[Database] Failed to upsert user:", error); throw error; }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ==================== AI Insights History ====================

export async function saveAIInsight(insight: InsertAIInsightsHistory) {
  const db = await getDb();
  if (!db) return null;
  return db.insert(aiInsightsHistory).values(insight);
}

export async function getAIInsightsHistory(limit = 20) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(aiInsightsHistory).orderBy(desc(aiInsightsHistory.createdAt)).limit(limit);
}

export async function getLatestAIInsight(analysisType: string) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(aiInsightsHistory)
    .where(eq(aiInsightsHistory.analysisType, analysisType))
    .orderBy(desc(aiInsightsHistory.createdAt)).limit(1);
  return result.length > 0 ? result[0] : null;
}

// ==================== Strategic Objectives ====================

export async function saveObjective(obj: InsertObjective) {
  const db = await getDb();
  if (!db) return null;
  return db.insert(objectives).values(obj);
}

export async function getObjectives(status = 'active') {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(objectives).where(eq(objectives.status, status));
}

export async function getObjectivesByVersion(versionId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(objectives).where(
    and(eq(objectives.versionId, versionId), eq(objectives.status, 'active'))
  );
}

export async function updateObjective(externalId: string, updates: Partial<InsertObjective>) {
  const db = await getDb();
  if (!db) return null;
  return db.update(objectives).set(updates).where(eq(objectives.externalId, externalId));
}

export async function deleteObjective(externalId: string) {
  const db = await getDb();
  if (!db) return null;
  return db.update(objectives).set({ status: 'archived' }).where(eq(objectives.externalId, externalId));
}

// ==================== Bucket List ====================

export async function saveBucketItem(item: InsertBucketListItem) {
  const db = await getDb();
  if (!db) return null;
  return db.insert(bucketList).values(item);
}

export async function getBucketList(status?: string) {
  const db = await getDb();
  if (!db) return [];
  if (status) {
    return db.select().from(bucketList).where(eq(bucketList.status, status)).orderBy(desc(bucketList.createdAt));
  }
  return db.select().from(bucketList).orderBy(desc(bucketList.createdAt));
}

export async function updateBucketItem(externalId: string, updates: Partial<InsertBucketListItem>) {
  const db = await getDb();
  if (!db) return null;
  return db.update(bucketList).set(updates).where(eq(bucketList.externalId, externalId));
}

export async function deleteBucketItem(externalId: string) {
  const db = await getDb();
  if (!db) return null;
  return db.update(bucketList).set({ status: 'rejected' }).where(eq(bucketList.externalId, externalId));
}

export async function voteBucketItem(externalId: string) {
  const db = await getDb();
  if (!db) return null;
  return db.update(bucketList).set({ votes: sql`${bucketList.votes} + 1` }).where(eq(bucketList.externalId, externalId));
}

// ==================== Versions ====================

export async function saveVersion(version: InsertVersion) {
  const db = await getDb();
  if (!db) return null;
  return db.insert(versions).values(version);
}

export async function getVersions() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(versions).orderBy(versions.sortOrder);
}

export async function getVersionByTag(versionTag: string) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(versions).where(eq(versions.versionTag, versionTag)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function updateVersion(versionTag: string, updates: Partial<InsertVersion>) {
  const db = await getDb();
  if (!db) return null;
  return db.update(versions).set(updates).where(eq(versions.versionTag, versionTag));
}

export async function deleteVersion(versionTag: string) {
  const db = await getDb();
  if (!db) return null;
  return db.update(versions).set({ status: 'deprecated' }).where(eq(versions.versionTag, versionTag));
}

// ==================== Documents ====================

export async function saveDocument(doc: InsertDocument) {
  const db = await getDb();
  if (!db) return null;
  return db.insert(documents).values(doc);
}

export async function getDocuments(status?: string) {
  const db = await getDb();
  if (!db) return [];
  if (status) {
    return db.select().from(documents).where(eq(documents.status, status)).orderBy(desc(documents.updatedAt));
  }
  return db.select().from(documents).orderBy(desc(documents.updatedAt));
}

export async function updateDocument(externalId: string, updates: Partial<InsertDocument>) {
  const db = await getDb();
  if (!db) return null;
  return db.update(documents).set(updates).where(eq(documents.externalId, externalId));
}

export async function getDocumentByExternalId(externalId: string) {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(documents).where(eq(documents.externalId, externalId)).limit(1);
  return rows[0] || null;
}

export async function updateDocumentContent(externalId: string, content: string) {
  const db = await getDb();
  if (!db) return null;
  return db.update(documents).set({ content, contentGeneratedAt: new Date() }).where(eq(documents.externalId, externalId));
}

export async function archiveDocument(externalId: string, supersededBy?: string) {
  const db = await getDb();
  if (!db) return null;
  return db.update(documents).set({ status: 'archived', supersededBy: supersededBy || null }).where(eq(documents.externalId, externalId));
}

// ==================== Context Snapshots ====================

export async function saveContextSnapshot(snapshot: InsertContextSnapshot) {
  const db = await getDb();
  if (!db) return null;
  return db.insert(contextSnapshots).values(snapshot);
}

export async function getContextSnapshots(limit = 20) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(contextSnapshots).orderBy(desc(contextSnapshots.createdAt)).limit(limit);
}

export async function getLatestSnapshot() {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(contextSnapshots).orderBy(desc(contextSnapshots.createdAt)).limit(1);
  return result.length > 0 ? result[0] : null;
}

// ==================== Prompt Templates ====================

export async function savePromptTemplate(template: InsertPromptTemplate) {
  const db = await getDb();
  if (!db) return null;
  return db.insert(promptTemplates).values(template);
}

export async function getPromptTemplates(category?: string) {
  const db = await getDb();
  if (!db) return [];
  if (category) {
    return db.select().from(promptTemplates).where(eq(promptTemplates.category, category)).orderBy(desc(promptTemplates.updatedAt));
  }
  return db.select().from(promptTemplates).orderBy(desc(promptTemplates.updatedAt));
}

export async function updatePromptTemplate(externalId: string, updates: Partial<InsertPromptTemplate>) {
  const db = await getDb();
  if (!db) return null;
  return db.update(promptTemplates).set(updates).where(eq(promptTemplates.externalId, externalId));
}

export async function incrementPromptUsage(externalId: string) {
  const db = await getDb();
  if (!db) return null;
  return db.update(promptTemplates).set({
    usageCount: sql`${promptTemplates.usageCount} + 1`,
    lastUsedAt: new Date(),
  }).where(eq(promptTemplates.externalId, externalId));
}

export async function deletePromptTemplate(externalId: string) {
  const db = await getDb();
  if (!db) return null;
  return db.delete(promptTemplates).where(eq(promptTemplates.externalId, externalId));
}

// ==================== Task Status Overrides ====================

export async function getTaskStatusOverrides() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(taskStatusOverrides);
}

export async function getTaskStatusOverridesBySprintId(sprintId: string) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(taskStatusOverrides).where(eq(taskStatusOverrides.sprintId, sprintId));
}

export async function upsertTaskStatusOverride(override: InsertTaskStatusOverride) {
  const db = await getDb();
  if (!db) return null;
  return db.insert(taskStatusOverrides).values(override).onDuplicateKeyUpdate({
    set: {
      status: override.status,
      previousStatus: override.previousStatus,
      updatedBy: override.updatedBy,
    },
  });
}

export async function deleteTaskStatusOverride(taskId: string) {
  const db = await getDb();
  if (!db) return null;
  return db.delete(taskStatusOverrides).where(eq(taskStatusOverrides.taskId, taskId));
}

// ==================== Prompt History ====================

import { promptHistory, InsertPromptHistoryItem, versionSnapshots, InsertVersionSnapshot } from "../drizzle/schema";

export async function savePromptHistoryItem(item: InsertPromptHistoryItem) {
  const db = await getDb();
  if (!db) return null;
  return db.insert(promptHistory).values(item);
}

export async function getPromptHistory(gapId?: string, sprintId?: string, limit = 50) {
  const db = await getDb();
  if (!db) return [];
  if (gapId && sprintId) {
    return db.select().from(promptHistory)
      .where(and(eq(promptHistory.gapId, gapId), eq(promptHistory.sprintId, sprintId)))
      .orderBy(desc(promptHistory.createdAt)).limit(limit);
  }
  if (gapId) {
    return db.select().from(promptHistory)
      .where(eq(promptHistory.gapId, gapId))
      .orderBy(desc(promptHistory.createdAt)).limit(limit);
  }
  if (sprintId) {
    return db.select().from(promptHistory)
      .where(eq(promptHistory.sprintId, sprintId))
      .orderBy(desc(promptHistory.createdAt)).limit(limit);
  }
  return db.select().from(promptHistory).orderBy(desc(promptHistory.createdAt)).limit(limit);
}

export async function updatePromptHistoryStatus(id: number, status: string, notes?: string) {
  const db = await getDb();
  if (!db) return null;
  const updates: Record<string, unknown> = { executionStatus: status };
  if (notes !== undefined) updates.executionNotes = notes;
  return db.update(promptHistory).set(updates).where(eq(promptHistory.id, id));
}

export async function getPromptHistoryStats() {
  const db = await getDb();
  if (!db) return { total: 0, generated: 0, copied: 0, executed: 0, verified: 0, failed: 0 };
  const all = await db.select().from(promptHistory);
  return {
    total: all.length,
    generated: all.filter(p => p.executionStatus === 'generated').length,
    copied: all.filter(p => p.executionStatus === 'copied').length,
    executed: all.filter(p => p.executionStatus === 'executed').length,
    verified: all.filter(p => p.executionStatus === 'verified').length,
    failed: all.filter(p => p.executionStatus === 'failed').length,
  };
}

// ==================== Version Snapshots ====================

export async function saveVersionSnapshot(snapshot: InsertVersionSnapshot) {
  const db = await getDb();
  if (!db) return null;
  return db.insert(versionSnapshots).values(snapshot);
}

export async function getVersionSnapshots(limit = 50) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(versionSnapshots).orderBy(desc(versionSnapshots.createdAt)).limit(limit);
}

export async function getVersionSnapshotByTag(versionTag: string) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(versionSnapshots).where(eq(versionSnapshots.versionTag, versionTag)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getVersionSnapshotPair(tagA: string, tagB: string) {
  const db = await getDb();
  if (!db) return { snapshotA: null, snapshotB: null };
  const [resultA, resultB] = await Promise.all([
    db.select().from(versionSnapshots).where(eq(versionSnapshots.versionTag, tagA)).limit(1),
    db.select().from(versionSnapshots).where(eq(versionSnapshots.versionTag, tagB)).limit(1),
  ]);
  return {
    snapshotA: resultA.length > 0 ? resultA[0] : null,
    snapshotB: resultB.length > 0 ? resultB[0] : null,
  };
}

// ==================== Dynamic Sprints ====================

export async function getDynamicSprints() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(sprintsDynamic).orderBy(sprintsDynamic.sprintId);
}

export async function getDynamicSprintById(sprintId: string) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(sprintsDynamic).where(eq(sprintsDynamic.sprintId, sprintId)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function createDynamicSprint(sprint: InsertSprintDynamic) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(sprintsDynamic).values(sprint);
  return getDynamicSprintById(sprint.sprintId);
}

export async function updateDynamicSprint(sprintId: string, updates: Partial<InsertSprintDynamic>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(sprintsDynamic).set(updates).where(eq(sprintsDynamic.sprintId, sprintId));
  return getDynamicSprintById(sprintId);
}

export async function deleteDynamicSprint(sprintId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(sprintsDynamic).where(eq(sprintsDynamic.sprintId, sprintId));
  return { success: true };
}

// ==================== Dynamic Tasks ====================

export async function getDynamicTasks(sprintId?: string) {
  const db = await getDb();
  if (!db) return [];
  if (sprintId) {
    return db.select().from(tasksDynamic).where(eq(tasksDynamic.sprintId, sprintId)).orderBy(tasksDynamic.taskId);
  }
  return db.select().from(tasksDynamic).orderBy(tasksDynamic.taskId);
}

export async function getDynamicTaskById(taskId: string) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(tasksDynamic).where(eq(tasksDynamic.taskId, taskId)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function createDynamicTask(task: InsertTaskDynamic) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(tasksDynamic).values(task);
  return getDynamicTaskById(task.taskId);
}

export async function updateDynamicTask(taskId: string, updates: Partial<InsertTaskDynamic>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(tasksDynamic).set(updates).where(eq(tasksDynamic.taskId, taskId));
  return getDynamicTaskById(taskId);
}

export async function deleteDynamicTask(taskId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(tasksDynamic).where(eq(tasksDynamic.taskId, taskId));
  return { success: true };
}

// ==================== Daily Progress Log ====================

export async function saveDailyProgress(entry: InsertDailyProgressLog) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  // Upsert by date
  const existing = await db.select().from(dailyProgressLog).where(eq(dailyProgressLog.date, entry.date!)).limit(1);
  if (existing.length > 0) {
    await db.update(dailyProgressLog).set(entry).where(eq(dailyProgressLog.date, entry.date!));
  } else {
    await db.insert(dailyProgressLog).values(entry);
  }
  return entry;
}

export async function getDailyProgressHistory(limit = 30) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(dailyProgressLog).orderBy(desc(dailyProgressLog.date)).limit(limit);
}

export async function getLatestDailyProgress() {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(dailyProgressLog).orderBy(desc(dailyProgressLog.date)).limit(1);
  return result.length > 0 ? result[0] : null;
}

// ==================== Unified Sprint Data (100% DB-driven) ====================

/**
 * Returns the complete Sprint[] array from the database, merging:
 * 1. sprints_dynamic — sprint definitions (20 sprints)
 * 2. tasks_dynamic — task definitions (113 tasks)
 * 3. task_status_overrides — live task status updates
 *
 * This replaces the static `sprints` array from sprints.ts.
 * The returned shape matches the Sprint interface exactly.
 */
export async function getFullSprintData(): Promise<{ sprints: typeof staticSprints; isFallback: boolean }> {
  const db = await getDb();
  if (!db) return { sprints: staticSprints, isFallback: true }; // Fallback to static data if no DB

  // Fetch all three tables in parallel
  const [dbSprints, dbTasks, dbOverrides] = await Promise.all([
    db.select().from(sprintsDynamic).orderBy(sprintsDynamic.sprintId),
    db.select().from(tasksDynamic).orderBy(tasksDynamic.taskId),
    db.select().from(taskStatusOverrides),
  ]);

  // FALLBACK: If DB tables are empty, return static sprint data
  if (dbSprints.length === 0) {
    return { sprints: staticSprints, isFallback: true };
  }

  // Build override map: taskId → overridden status
  const overrideMap = new Map<string, string>();
  for (const o of dbOverrides) {
    overrideMap.set(o.taskId, o.status);
  }

  // Group tasks by sprintId
  const tasksBySprintId = new Map<string, typeof dbTasks>();
  for (const task of dbTasks) {
    const existing = tasksBySprintId.get(task.sprintId) || [];
    existing.push(task);
    tasksBySprintId.set(task.sprintId, existing);
  }

  // Build Sprint[] with merged task statuses
  const sprints = dbSprints.map(sprint => {
    const sprintTasks = tasksBySprintId.get(sprint.sprintId) || [];

    const tasks = sprintTasks.map(t => ({
      id: t.taskId,
      title: t.title,
      status: (overrideMap.get(t.taskId) ?? t.status ?? 'pending') as 'pending' | 'new' | 'in-progress' | 'completed' | 'blocked',
      assignee: t.assignee ?? undefined,
      source: t.source ?? undefined,
    }));

    // Compute progress from effective task statuses
    const completedCount = tasks.filter(t => t.status === 'completed').length;
    const progress = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

    return {
      id: sprint.sprintId,
      name: sprint.name,
      focus: sprint.focus ?? '',
      gapsResolved: (sprint.gapsResolved as string[]) ?? [],
      status: (sprint.status ?? 'planned') as 'planned' | 'active' | 'completed',
      startDate: sprint.startDate ?? undefined,
      endDate: sprint.endDate ?? undefined,
      tasks,
      progress,
      horizon: (sprint.horizon ?? 'evolution') as 'stabilization' | 'consolidation' | 'evolution',
      priority: (sprint.priority ?? 'medium') as 'critical' | 'high' | 'medium' | 'low',
      dependencies: (sprint.dependencies as string[]) ?? [],
      productLine: (sprint.productLine ?? 'sonamusic') as 'sonamusic' | 'quantum-tracker',
    };
  });

  return { sprints, isFallback: false };
}

// ─── Task Comments CRUD ─────────────────────────────────────────────────────

/**
 * Get all comments for a specific task within a sprint.
 * Returns comments ordered by creation date (newest first).
 */
export async function getCommentsByTask(taskId: string, sprintId: string) {
  const db = await getDb();
  return db!
    .select()
    .from(taskComments)
    .where(and(eq(taskComments.taskId, taskId), eq(taskComments.sprintId, sprintId)))
    .orderBy(desc(taskComments.createdAt));
}

/**
 * Get comment count per task for a sprint (for badge display).
 */
export async function getCommentCountsBySprint(sprintId: string) {
  const db = await getDb();
  const rows = await db!
    .select({
      taskId: taskComments.taskId,
      count: sql<number>`COUNT(*)`.as("count"),
    })
    .from(taskComments)
    .where(eq(taskComments.sprintId, sprintId))
    .groupBy(taskComments.taskId);
  return rows;
}

/**
 * Create a new comment on a task.
 */
export async function createComment(data: InsertTaskComment) {
  const db = await getDb();
  const [result] = await db!.insert(taskComments).values(data);
  return { id: result.insertId };
}

/**
 * Delete a comment (only by the author or admin).
 */
export async function deleteComment(commentId: number) {
  const db = await getDb();
  await db!.delete(taskComments).where(eq(taskComments.id, commentId));
}

/**
 * Get a single comment by ID (for ownership verification).
 */
export async function getCommentById(commentId: number) {
  const db = await getDb();
  const [comment] = await db!
    .select()
    .from(taskComments)
    .where(eq(taskComments.id, commentId))
    .limit(1);
  return comment ?? null;
}

/**
 * Get recent comments across all tasks (for activity feed).
 */
export async function getRecentComments(limit: number = 20) {
  const db = await getDb();
  return db!
    .select()
    .from(taskComments)
    .orderBy(desc(taskComments.createdAt))
    .limit(limit);
}

// ==================== Notifications ====================

export async function createNotification(data: InsertNotification) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(notifications).values(data);
  return result;
}

export async function createBroadcastNotification(data: Omit<InsertNotification, 'userId'>) {
  const db = await getDb();
  if (!db) return null;
  // userId = 0 means broadcast to all users
  const result = await db.insert(notifications).values({ ...data, userId: 0 });
  return result;
}

export async function getNotifications(userId: number, limit = 50) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(notifications)
    .where(or(eq(notifications.userId, userId), eq(notifications.userId, 0)))
    .orderBy(desc(notifications.createdAt))
    .limit(limit);
}

export async function getUnreadNotificationCount(userId: number) {
  const db = await getDb();
  if (!db) return 0;
  const result = await db
    .select({ count: sql<number>`count(*)` })
    .from(notifications)
    .where(
      and(
        or(eq(notifications.userId, userId), eq(notifications.userId, 0)),
        eq(notifications.isRead, 0)
      )
    );
  return result[0]?.count ?? 0;
}

export async function markNotificationRead(notificationId: number) {
  const db = await getDb();
  if (!db) return;
  await db
    .update(notifications)
    .set({ isRead: 1 })
    .where(eq(notifications.id, notificationId));
}

export async function markAllNotificationsRead(userId: number) {
  const db = await getDb();
  if (!db) return;
  await db
    .update(notifications)
    .set({ isRead: 1 })
    .where(
      and(
        or(eq(notifications.userId, userId), eq(notifications.userId, 0)),
        eq(notifications.isRead, 0)
      )
    );
}


// ─── Sprint Data Seeding ────────────────────────────────────────────────────

/**
 * Seed the database with static sprint data from sprints.ts.
 * This is idempotent — it only inserts sprints/tasks that don't already exist.
 * Returns the count of sprints and tasks inserted.
 */
export async function seedSprintDataFromStatic() {
  const db = await getDb();
  if (!db) throw new Error('Database not available');

  let sprintsInserted = 0;
  let tasksInserted = 0;

  for (const sprint of staticSprints) {
    // Check if sprint already exists
    const existing = await db.select({ id: sprintsDynamic.id })
      .from(sprintsDynamic)
      .where(eq(sprintsDynamic.sprintId, sprint.id))
      .limit(1);

    if (existing.length === 0) {
      await db.insert(sprintsDynamic).values({
        sprintId: sprint.id,
        name: sprint.name,
        focus: sprint.focus,
        productLine: sprint.productLine,
        horizon: sprint.horizon,
        priority: sprint.priority,
        status: sprint.status,
        startDate: sprint.startDate ?? null,
        endDate: sprint.endDate ?? null,
        progress: sprint.progress,
        gapsResolved: sprint.gapsResolved,
        dependencies: sprint.dependencies ?? [],
      });
      sprintsInserted++;
    }

    // Insert tasks for this sprint
    for (const task of sprint.tasks) {
      const existingTask = await db.select({ id: tasksDynamic.id })
        .from(tasksDynamic)
        .where(eq(tasksDynamic.taskId, task.id))
        .limit(1);

      if (existingTask.length === 0) {
        await db.insert(tasksDynamic).values({
          taskId: task.id,
          sprintId: sprint.id,
          title: task.title,
          status: task.status,
          assignee: task.assignee ?? null,
          source: task.source ?? null,
        });
        tasksInserted++;
      }
    }
  }

  return { sprintsInserted, tasksInserted, totalStaticSprints: staticSprints.length };
}


// ─── Error Logs CRUD ───────────────────────────────────────────────────────

/**
 * Create a new error log entry.
 */
export async function createErrorLog(data: InsertErrorLog) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(errorLogs).values(data);
  return result[0].insertId;
}

/**
 * Get all error logs, ordered by most recent first.
 * Supports optional filters by status and severity.
 */
export async function getErrorLogs(filters?: { status?: string; severity?: string; sprintId?: string; source?: string; dateFrom?: Date; dateTo?: Date }) {
  const db = await getDb();
  if (!db) return [];
  const conditions: ReturnType<typeof eq>[] = [];
  if (filters?.status) conditions.push(eq(errorLogs.status, filters.status as any));
  if (filters?.severity) conditions.push(eq(errorLogs.severity, filters.severity as any));
  if (filters?.sprintId) conditions.push(eq(errorLogs.sprintId, filters.sprintId));
  if (filters?.source) conditions.push(eq(errorLogs.source, filters.source as any));
  if (filters?.dateFrom) conditions.push(gte(errorLogs.createdAt, filters.dateFrom));
  if (filters?.dateTo) conditions.push(lte(errorLogs.createdAt, filters.dateTo));
  if (conditions.length > 0) {
    return db.select().from(errorLogs).where(and(...conditions)).orderBy(desc(errorLogs.createdAt));
  }
  return db.select().from(errorLogs).orderBy(desc(errorLogs.createdAt));
}

/**
 * Get a single error log by ID.
 */
export async function getErrorLogById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(errorLogs).where(eq(errorLogs.id, id));
  return rows[0] ?? null;
}

/**
 * Update an error log (e.g., after AI analysis or status change).
 */
export async function updateErrorLog(id: number, data: Partial<InsertErrorLog>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(errorLogs).set(data).where(eq(errorLogs.id, id));
}

/**
 * Delete an error log entry permanently.
 */
export async function deleteErrorLog(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(errorLogs).where(eq(errorLogs.id, id));
}

export async function clearAllErrorLogs() {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  await db.delete(errorLogs);
  return { cleared: true };
}

/**
 * V0.2.19: Archive all current error logs before clearing.
 * Creates a snapshot in error_log_archives table.
 */
export async function archiveErrorLogs(archivedBy?: string): Promise<{ archiveId: number; errorCount: number }> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');

  // Get all current errors
  const allErrors = await db.select().from(errorLogs).orderBy(desc(errorLogs.createdAt));
  if (allErrors.length === 0) {
    throw new Error('No errors to archive');
  }

  const now = new Date();
  const archiveName = `Archive ${now.toISOString().replace('T', ' ').substring(0, 19)}`;

  const result = await db.insert(errorLogArchives).values({
    archiveName,
    errorCount: allErrors.length,
    payload: allErrors,
    archivedBy: archivedBy || 'system',
  });

  return { archiveId: Number(result[0].insertId), errorCount: allErrors.length };
}

/**
 * V0.2.19: Get all error log archives (metadata only, not the full payload).
 */
export async function getErrorLogArchives() {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    id: errorLogArchives.id,
    archiveName: errorLogArchives.archiveName,
    errorCount: errorLogArchives.errorCount,
    archivedBy: errorLogArchives.archivedBy,
    createdAt: errorLogArchives.createdAt,
  }).from(errorLogArchives).orderBy(desc(errorLogArchives.createdAt));
}

/**
 * V0.2.19: Get a specific archive with full payload.
 */
export async function getErrorLogArchiveById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(errorLogArchives).where(eq(errorLogArchives.id, id));
  return rows[0] || null;
}

/**
 * V0.2.19: Delete a specific archive.
 */
export async function deleteErrorLogArchive(id: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  await db.delete(errorLogArchives).where(eq(errorLogArchives.id, id));
}

/**
 * Get error log counts by status (for dashboard stats).
 */
export async function getErrorLogStats() {
  const db = await getDb();
  if (!db) return { total: 0, new: 0, analyzing: 0, analyzed: 0, resolved: 0 };
  const all = await db.select().from(errorLogs);
  return {
    total: all.length,
    new: all.filter(e => e.status === 'new').length,
    analyzing: all.filter(e => e.status === 'analyzing').length,
    analyzed: all.filter(e => e.status === 'analyzed').length,
    resolved: all.filter(e => e.status === 'resolved').length,
  };
}

// ==================== Prompt Evolution ====================

/**
 * Get the active prompt version for a given template ID.
 * Returns the latest active version, or null if none exists.
 */
export async function getActivePromptVersion(templateId: string) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(promptEvolutionVersions)
    .where(and(eq(promptEvolutionVersions.templateId, templateId), eq(promptEvolutionVersions.active, 1)))
    .orderBy(desc(promptEvolutionVersions.version))
    .limit(1);
  return result.length > 0 ? result[0] : null;
}

/**
 * Get all prompt versions for a template (evolution history).
 */
export async function getPromptVersionHistory(templateId: string) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(promptEvolutionVersions)
    .where(eq(promptEvolutionVersions.templateId, templateId))
    .orderBy(desc(promptEvolutionVersions.version));
}

/**
 * Create a new prompt version. Deactivates previous active version.
 */
export async function createPromptVersion(data: InsertPromptEvolutionVersion) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  // Deactivate previous active version
  await db.update(promptEvolutionVersions)
    .set({ active: 0 })
    .where(and(eq(promptEvolutionVersions.templateId, data.templateId), eq(promptEvolutionVersions.active, 1)));
  // Insert new version
  return db.insert(promptEvolutionVersions).values(data);
}

/**
 * Record feedback for a prompt-generated suggestion.
 */
export async function recordPromptFeedback(data: InsertPromptFeedbackRecord) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  return db.insert(promptFeedback).values(data);
}

/**
 * Get aggregated feedback metrics for a prompt version.
 * Returns accept/reject/modify counts and rates.
 */
export async function getPromptFeedbackMetrics(templateId: string, promptVersionId?: number) {
  const db = await getDb();
  if (!db) return { total: 0, accepted: 0, rejected: 0, modified: 0, acceptRate: 0 };
  const conditions = [eq(promptFeedback.templateId, templateId)];
  if (promptVersionId !== undefined) {
    conditions.push(eq(promptFeedback.promptVersionId, promptVersionId));
  }
  const all = await db.select().from(promptFeedback).where(and(...conditions));
  const accepted = all.filter(f => f.outcome === 'accepted').length;
  const rejected = all.filter(f => f.outcome === 'rejected').length;
  const modified = all.filter(f => f.outcome === 'modified').length;
  const total = all.length;
  return { total, accepted, rejected, modified, acceptRate: total > 0 ? Math.round((accepted / total) * 100) : 0 };
}

/**
 * Get recent feedback entries for a template (for evolution analysis).
 */
export async function getRecentFeedback(templateId: string, limit = 20) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(promptFeedback)
    .where(eq(promptFeedback.templateId, templateId))
    .orderBy(desc(promptFeedback.createdAt))
    .limit(limit);
}

/**
 * Count feedback since last evolution for a template.
 * Used to determine if evolution threshold (10) has been reached.
 */
export async function countFeedbackSinceLastEvolution(templateId: string): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  // Get the latest version's creation date
  const latestVersion = await getActivePromptVersion(templateId);
  if (!latestVersion) return 0;
  const all = await db.select().from(promptFeedback)
    .where(and(
      eq(promptFeedback.templateId, templateId),
      gte(promptFeedback.createdAt, latestVersion.createdAt)
    ));
  return all.length;
}


// ==================== UAT Definitions ====================

export async function getUATDefinitions(sprintId: string) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(uatDefinitions)
    .where(eq(uatDefinitions.sprintId, sprintId))
    .orderBy(uatDefinitions.sortOrder);
}

export async function createUATDefinition(def: InsertUATDefinition) {
  const db = await getDb();
  if (!db) return null;
  return db.insert(uatDefinitions).values(def);
}

export async function updateUATDefinition(id: number, updates: Partial<InsertUATDefinition>) {
  const db = await getDb();
  if (!db) return null;
  return db.update(uatDefinitions).set(updates).where(eq(uatDefinitions.id, id));
}

export async function deleteUATDefinition(id: number) {
  const db = await getDb();
  if (!db) return null;
  return db.delete(uatDefinitions).where(eq(uatDefinitions.id, id));
}

// ==================== UAT Submissions ====================

export async function getUATSubmissions(sprintId: string) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(uatSubmissions)
    .where(eq(uatSubmissions.sprintId, sprintId))
    .orderBy(desc(uatSubmissions.createdAt));
}

export async function getUATSubmissionsByUatId(uatId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(uatSubmissions)
    .where(eq(uatSubmissions.uatId, uatId))
    .orderBy(desc(uatSubmissions.createdAt));
}

export async function createUATSubmission(sub: InsertUATSubmission) {
  const db = await getDb();
  if (!db) return null;
  return db.insert(uatSubmissions).values(sub);
}

export async function updateUATSubmission(id: number, updates: Partial<InsertUATSubmission>) {
  const db = await getDb();
  if (!db) return null;
  return db.update(uatSubmissions).set(updates).where(eq(uatSubmissions.id, id));
}
