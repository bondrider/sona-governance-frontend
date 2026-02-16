/**
 * SONA Sprint Tracker — Sprint Approval Gate (ST4-APPROVAL)
 *
 * Provides admin-only sprint approval with immutable audit trail.
 * Once a sprint is approved, the approval record cannot be revoked.
 *
 * Architecture:
 * - getApproval(sprintId): Check if a sprint has been approved
 * - approveSprint(sprintId, userId, userName, notes): Create approval record
 * - getAuditLog(sprintId?): Get audit trail for one or all sprints
 * - getApprovalSummary(): Dashboard summary of all approvals
 */

import { getDb } from "./db";
import { sprintApprovals } from "../drizzle/schema";
import { eq, desc } from "drizzle-orm";
import { broadcastNotification } from "./wsServer";
import { createBroadcastNotification } from "./db";

// ═══════════════════════════════════════════════════════
// APPROVAL QUERIES
// ═══════════════════════════════════════════════════════

export interface ApprovalRecord {
  id: number;
  sprintId: string;
  approvedBy: string;
  approvedByUserId: number | null;
  approvedAt: Date;
  notes: string | null;
  auditData: string | null;
  sprintStatus: string | null;
  sprintProgress: number | null;
  totalTasks: number | null;
  completedTasks: number | null;
}

/**
 * Get approval record for a specific sprint.
 * Returns null if the sprint has not been approved.
 */
export async function getApproval(sprintId: string): Promise<ApprovalRecord | null> {
  const db = await getDb();
  if (!db) return null;

  const results = await db
    .select()
    .from(sprintApprovals)
    .where(eq(sprintApprovals.sprintId, sprintId))
    .limit(1);

  return results.length > 0 ? results[0] : null;
}

/**
 * Get all approval records (audit log).
 * Optionally filter by sprintId.
 */
export async function getAuditLog(sprintId?: string): Promise<ApprovalRecord[]> {
  const db = await getDb();
  if (!db) return [];

  if (sprintId) {
    return db
      .select()
      .from(sprintApprovals)
      .where(eq(sprintApprovals.sprintId, sprintId))
      .orderBy(desc(sprintApprovals.approvedAt));
  }

  return db
    .select()
    .from(sprintApprovals)
    .orderBy(desc(sprintApprovals.approvedAt));
}

/**
 * Get summary of all approvals for dashboard display.
 */
export async function getApprovalSummary(): Promise<{
  totalApproved: number;
  approvals: { sprintId: string; approvedBy: string; approvedAt: Date }[];
}> {
  const db = await getDb();
  if (!db) return { totalApproved: 0, approvals: [] };

  const all = await db
    .select({
      sprintId: sprintApprovals.sprintId,
      approvedBy: sprintApprovals.approvedBy,
      approvedAt: sprintApprovals.approvedAt,
    })
    .from(sprintApprovals)
    .orderBy(desc(sprintApprovals.approvedAt));

  return {
    totalApproved: all.length,
    approvals: all,
  };
}

// ═══════════════════════════════════════════════════════
// APPROVAL MUTATION
// ═══════════════════════════════════════════════════════

export interface ApproveSprintInput {
  sprintId: string;
  userId: number;
  userName: string;
  notes?: string;
  /** Sprint state at approval time (passed from the caller) */
  sprintState?: {
    status: string;
    progress: number;
    totalTasks: number;
    completedTasks: number;
  };
}

/**
 * Approve a sprint. Creates an immutable audit record.
 * Throws if the sprint has already been approved.
 */
export async function approveSprint(input: ApproveSprintInput): Promise<ApprovalRecord> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Check if already approved
  const existing = await getApproval(input.sprintId);
  if (existing) {
    throw new Error(`Sprint ${input.sprintId} has already been approved by ${existing.approvedBy} on ${existing.approvedAt.toISOString()}`);
  }

  // Build audit data
  const auditData = JSON.stringify({
    approvedBy: input.userName,
    approvedByUserId: input.userId,
    sprintId: input.sprintId,
    timestamp: new Date().toISOString(),
    sprintState: input.sprintState || null,
    action: "sprint-approved",
    version: "V0.2.46",
  });

  // Insert approval record
  await db.insert(sprintApprovals).values({
    sprintId: input.sprintId,
    approvedBy: input.userName,
    approvedByUserId: input.userId,
    notes: input.notes || null,
    auditData,
    sprintStatus: input.sprintState?.status || null,
    sprintProgress: input.sprintState?.progress ?? null,
    totalTasks: input.sprintState?.totalTasks ?? null,
    completedTasks: input.sprintState?.completedTasks ?? null,
  });

  // Fetch the created record
  const created = await getApproval(input.sprintId);
  if (!created) throw new Error("Failed to create approval record");

  // Send notification
  try {
    await createBroadcastNotification({
      type: "sprint-approved",
      event: `Sprint ${input.sprintId} approved by ${input.userName}`,
      data: {
        sprintId: input.sprintId,
        approvedBy: input.userName,
        notes: input.notes,
        timestamp: Date.now(),
      },
    });

    broadcastNotification({
      type: "sprint-approved",
      payload: {
        sprintId: input.sprintId,
        approvedBy: input.userName,
        notes: input.notes,
        timestamp: Date.now(),
      },
    });
  } catch (err) {
    console.warn("[SprintApproval] Notification failed (non-fatal):", err);
  }

  console.log(`[SprintApproval] Sprint ${input.sprintId} approved by ${input.userName}`);
  return created;
}
