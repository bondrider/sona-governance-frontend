/**
 * SONA Sprint Tracker — Stale Bucket List Alerts & Auto-Escalation
 *
 * Sprint: ST4-T6 — Stale bucket list item alerts with auto-escalation
 *
 * Architecture:
 * - Identifies bucket list items exceeding configurable staleness thresholds
 * - 3-tier escalation: owner (30d) → squad lead (45d) → product owner (60d)
 * - Integrates with existing notification system (broadcastNotification + DB persistence)
 * - Runs as part of dailyCron for automated scanning
 *
 * Scientific Basis:
 * - Neuroscience: Predictive processing (Friston) — proactive alerts reduce surprise
 * - Cybernetics: Feedback loops enable auto-escalation (Wiener)
 * - CAS Theory: Stale items are emergent signals of system entropy
 */

import { getDb } from "./db";
import { bucketList, notifications } from "../drizzle/schema";
import { eq, and, lt, notInArray, sql } from "drizzle-orm";
import { broadcastNotification, type WsNotification } from "./wsServer";
import { createNotification, createBroadcastNotification } from "./db";

// ═══════════════════════════════════════════════════════
// CONFIGURATION
// ═══════════════════════════════════════════════════════

export interface StaleAlertConfig {
  /** Days without update before item is considered stale (default: 30) */
  stalenessThresholdDays: number;
  /** Days before escalation to squad lead (default: 45) */
  squadLeadEscalationDays: number;
  /** Days before escalation to product owner (default: 60) */
  productOwnerEscalationDays: number;
  /** Whether auto-escalation is enabled */
  autoEscalationEnabled: boolean;
  /** Statuses to exclude from staleness checks */
  excludedStatuses: string[];
}

const DEFAULT_CONFIG: StaleAlertConfig = {
  stalenessThresholdDays: 30,
  squadLeadEscalationDays: 45,
  productOwnerEscalationDays: 60,
  autoEscalationEnabled: true,
  excludedStatuses: ['rejected', 'promoted', 'completed'],
};

// In-memory config (persisted per server lifecycle; could be DB-backed later)
let currentConfig: StaleAlertConfig = { ...DEFAULT_CONFIG };

export function getStaleAlertConfig(): StaleAlertConfig {
  return { ...currentConfig };
}

export function updateStaleAlertConfig(partial: Partial<StaleAlertConfig>): StaleAlertConfig {
  currentConfig = { ...currentConfig, ...partial };
  return { ...currentConfig };
}

// ═══════════════════════════════════════════════════════
// STALENESS DETECTION
// ═══════════════════════════════════════════════════════

export interface StaleItem {
  id: number;
  externalId: string;
  title: string;
  status: string | null;
  priority: string | null;
  category: string | null;
  source: string;
  createdBy: string | null;
  updatedAt: Date;
  daysSinceUpdate: number;
  escalationLevel: 'none' | 'owner' | 'squad-lead' | 'product-owner';
}

/**
 * Calculate the escalation level based on days since last update.
 */
export function getEscalationLevel(
  daysSinceUpdate: number,
  config: StaleAlertConfig = currentConfig
): 'none' | 'owner' | 'squad-lead' | 'product-owner' {
  if (daysSinceUpdate >= config.productOwnerEscalationDays) return 'product-owner';
  if (daysSinceUpdate >= config.squadLeadEscalationDays) return 'squad-lead';
  if (daysSinceUpdate >= config.stalenessThresholdDays) return 'owner';
  return 'none';
}

/**
 * Scan bucket list for stale items.
 * Returns items that haven't been updated within the staleness threshold.
 */
export async function scanStaleItems(
  config: StaleAlertConfig = currentConfig
): Promise<{ staleItems: StaleItem[]; totalScanned: number; scannedAt: string }> {
  const db = await getDb();
  if (!db) {
    return { staleItems: [], totalScanned: 0, scannedAt: new Date().toISOString() };
  }

  try {
    // Calculate the cutoff date
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - config.stalenessThresholdDays);

    // Fetch all bucket list items that are not in excluded statuses
    const allItems = await db
      .select()
      .from(bucketList)
      .where(
        notInArray(bucketList.status, config.excludedStatuses)
      );

    const totalScanned = allItems.length;

    // Filter stale items (updatedAt older than cutoff)
    const staleItems: StaleItem[] = allItems
      .filter((item) => {
        const updatedAt = item.updatedAt ? new Date(item.updatedAt) : new Date(item.createdAt);
        return updatedAt < cutoffDate;
      })
      .map((item) => {
        const updatedAt = item.updatedAt ? new Date(item.updatedAt) : new Date(item.createdAt);
        const daysSinceUpdate = Math.floor(
          (Date.now() - updatedAt.getTime()) / (1000 * 60 * 60 * 24)
        );
        return {
          id: item.id,
          externalId: item.externalId,
          title: item.title,
          status: item.status,
          priority: item.priority,
          category: item.category,
          source: item.source,
          createdBy: item.createdBy,
          updatedAt,
          daysSinceUpdate,
          escalationLevel: getEscalationLevel(daysSinceUpdate, config),
        };
      })
      .sort((a, b) => b.daysSinceUpdate - a.daysSinceUpdate); // Most stale first

    return {
      staleItems,
      totalScanned,
      scannedAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error("[StaleAlerts] Scan failed:", error);
    return { staleItems: [], totalScanned: 0, scannedAt: new Date().toISOString() };
  }
}

// ═══════════════════════════════════════════════════════
// AUTO-ESCALATION ENGINE
// ═══════════════════════════════════════════════════════

export interface EscalationAction {
  itemId: number;
  externalId: string;
  title: string;
  escalationLevel: 'owner' | 'squad-lead' | 'product-owner';
  daysSinceUpdate: number;
  notificationSent: boolean;
}

/**
 * Run auto-escalation: scan stale items and generate notifications.
 * Called from dailyCron for automated daily scanning.
 */
export async function runAutoEscalation(
  config: StaleAlertConfig = currentConfig
): Promise<{
  actions: EscalationAction[];
  totalStale: number;
  notificationsSent: number;
  scannedAt: string;
}> {
  if (!config.autoEscalationEnabled) {
    return { actions: [], totalStale: 0, notificationsSent: 0, scannedAt: new Date().toISOString() };
  }

  const { staleItems, scannedAt } = await scanStaleItems(config);
  const actions: EscalationAction[] = [];
  let notificationsSent = 0;

  for (const item of staleItems) {
    if (item.escalationLevel === 'none') continue;

    const action: EscalationAction = {
      itemId: item.id,
      externalId: item.externalId,
      title: item.title,
      escalationLevel: item.escalationLevel,
      daysSinceUpdate: item.daysSinceUpdate,
      notificationSent: false,
    };

    try {
      // Generate notification based on escalation level
      const notifEvent = buildEscalationNotification(item);

      // Persist notification to DB (broadcast to all users)
      const notifType = `stale-alert-${item.escalationLevel}` as const;
      await createBroadcastNotification({
        type: notifType,
        event: notifEvent.event,
        data: notifEvent.data,
      });

      // Broadcast via WebSocket for real-time delivery
      broadcastNotification({
        type: notifType as WsNotification['type'],
        payload: notifEvent.data as WsNotification['payload'],
      });

      action.notificationSent = true;
      notificationsSent++;
    } catch (error) {
      console.error(`[StaleAlerts] Failed to send notification for item ${item.externalId}:`, error);
    }

    actions.push(action);
  }

  if (actions.length > 0) {
    console.log(
      `[StaleAlerts] Escalation complete: ${actions.length} stale items, ${notificationsSent} notifications sent`
    );
  }

  return {
    actions,
    totalStale: staleItems.length,
    notificationsSent,
    scannedAt,
  };
}

/**
 * Build a notification payload for a stale item based on its escalation level.
 */
function buildEscalationNotification(item: StaleItem): {
  event: string;
  data: Record<string, unknown>;
} {
  const levelLabels: Record<string, string> = {
    'owner': '⚠️ Stale Item Alert',
    'squad-lead': '🔶 Stale Item Escalation (Squad Lead)',
    'product-owner': '🔴 Critical Stale Item (Product Owner)',
  };

  const levelDescriptions: Record<string, string> = {
    'owner': `Bucket list item "${item.title}" has not been updated for ${item.daysSinceUpdate} days. Please review and update.`,
    'squad-lead': `Bucket list item "${item.title}" has been stale for ${item.daysSinceUpdate} days. Escalated to squad lead for attention.`,
    'product-owner': `CRITICAL: Bucket list item "${item.title}" has been stale for ${item.daysSinceUpdate} days. Requires product owner intervention.`,
  };

  return {
    event: levelLabels[item.escalationLevel] || 'Stale Item Alert',
    data: {
      itemId: item.id,
      externalId: item.externalId,
      title: item.title,
      status: item.status,
      priority: item.priority,
      category: item.category,
      daysSinceUpdate: item.daysSinceUpdate,
      escalationLevel: item.escalationLevel,
      description: levelDescriptions[item.escalationLevel] || '',
      source: 'stale-alert-engine',
      timestamp: new Date().toISOString(),
    },
  };
}

// ═══════════════════════════════════════════════════════
// STALENESS SUMMARY (for Dashboard KPI)
// ═══════════════════════════════════════════════════════

export interface StaleSummary {
  totalItems: number;
  staleCount: number;
  ownerLevel: number;
  squadLeadLevel: number;
  productOwnerLevel: number;
  oldestStaleDays: number;
  averageStaleDays: number;
}

export async function getStaleSummary(
  config: StaleAlertConfig = currentConfig
): Promise<StaleSummary> {
  const { staleItems, totalScanned } = await scanStaleItems(config);

  const ownerLevel = staleItems.filter((i) => i.escalationLevel === 'owner').length;
  const squadLeadLevel = staleItems.filter((i) => i.escalationLevel === 'squad-lead').length;
  const productOwnerLevel = staleItems.filter((i) => i.escalationLevel === 'product-owner').length;
  const oldestStaleDays = staleItems.length > 0 ? staleItems[0].daysSinceUpdate : 0;
  const averageStaleDays =
    staleItems.length > 0
      ? Math.round(staleItems.reduce((sum, i) => sum + i.daysSinceUpdate, 0) / staleItems.length)
      : 0;

  return {
    totalItems: totalScanned,
    staleCount: staleItems.length,
    ownerLevel,
    squadLeadLevel,
    productOwnerLevel,
    oldestStaleDays,
    averageStaleDays,
  };
}
