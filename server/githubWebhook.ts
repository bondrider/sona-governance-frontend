/**
 * GitHub Webhook Handler
 * 
 * Receives GitHub events and automatically updates task status
 * in the SONA Sprint Tracker via the taskStatusOverrides table.
 * 
 * Event mapping:
 *   - issue.closed → task status = 'completed'
 *   - issue.reopened → task status = 'in-progress'
 *   - issue.labeled (with status labels) → task status = label value
 *   - push (commit messages) → parse "Closes [S1-T1]" / "Fixes [S1-T1]" / "Resolves [S1-T1]"
 * 
 * Security: HMAC SHA-256 signature verification using GITHUB_WEBHOOK_SECRET.
 * 
 * Issue title pattern: "[S1-T1] Task title" → extracts taskId = "S1-T1"
 * Commit message pattern: "Closes [S1-T1]" → marks task as completed
 * Milestone title pattern: "S1 — Sprint Name" → extracts sprintId = "S1"
 * 
 * Sprint: ST4 — Collaboration & Notifications
 * Task: ST4-T12 — GitHub Webhook auto-update
 * Version: V0.2.16 (push-to-task added V0.2.28)
 */

import type { Express, Request, Response } from "express";
import { createHmac, timingSafeEqual } from "crypto";
import { upsertTaskStatusOverride, getTaskStatusOverrides } from "./db";
import { broadcastNotification, broadcastEvent } from "./sseServer";

// ── Types ──

interface GitHubIssueEvent {
  action: string;
  issue: {
    number: number;
    title: string;
    state: string;
    labels: Array<{ name: string; color: string }>;
    milestone?: {
      title: string;
      number: number;
    };
    user: {
      login: string;
    };
  };
  repository: {
    full_name: string;
    name: string;
  };
  sender: {
    login: string;
  };
}

interface GitHubMilestoneEvent {
  action: string;
  milestone: {
    title: string;
    number: number;
    state: string;
    description: string | null;
  };
  repository: {
    full_name: string;
  };
}

interface GitHubPushEvent {
  ref: string;
  before: string;
  after: string;
  commits: Array<{
    id: string;
    message: string;
    timestamp: string;
    author: {
      name: string;
      email: string;
      username: string;
    };
    url: string;
    added: string[];
    removed: string[];
    modified: string[];
  }>;
  repository: {
    full_name: string;
    name: string;
  };
  pusher: {
    name: string;
    email: string;
  };
  sender: {
    login: string;
  };
}

// ── Constants ──

const TASK_ID_REGEX = /^\[(S\d+-T\d+|ST\d+-T\d+)\]/;
const SPRINT_ID_REGEX = /^(S\d+|ST\d+)\s*[—–-]/;

/**
 * Regex to extract task IDs from commit messages.
 * Matches patterns like:
 *   - Closes [S1-T1]
 *   - Fixes [ST4-T3]
 *   - Resolves [S2-T5]
 *   - closes [s1-t1] (case-insensitive)
 *   - Completes [S1-T1]
 */
const COMMIT_TASK_REGEX = /(?:closes|fixes|resolves|completes)\s*\[(S\d+-T\d+|ST\d+-T\d+)\]/gi;

const STATUS_LABEL_MAP: Record<string, string> = {
  'status:pending': 'pending',
  'status:in-progress': 'in-progress',
  'status:completed': 'completed',
  'status:blocked': 'blocked',
};

// ── Signature Verification ──

function verifySignature(payload: string, signature: string | undefined, secret: string): boolean {
  if (!signature) return false;

  const expectedSig = `sha256=${createHmac("sha256", secret).update(payload).digest("hex")}`;

  try {
    const sigBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expectedSig);

    if (sigBuffer.length !== expectedBuffer.length) return false;
    return timingSafeEqual(sigBuffer, expectedBuffer);
  } catch {
    return false;
  }
}

// ── Task ID Extraction ──

function extractTaskId(issueTitle: string): string | null {
  const match = issueTitle.match(TASK_ID_REGEX);
  return match ? match[1] : null;
}

function extractSprintId(milestoneTitle: string): string | null {
  const match = milestoneTitle.match(SPRINT_ID_REGEX);
  return match ? match[1] : null;
}

// ── Status Mapping ──

function mapIssueActionToStatus(action: string, issue: GitHubIssueEvent['issue']): string | null {
  switch (action) {
    case 'closed':
      return 'completed';
    case 'reopened':
      return 'in-progress';
    case 'labeled':
    case 'unlabeled':
      // Check for status labels
      for (const label of issue.labels) {
        if (STATUS_LABEL_MAP[label.name]) {
          return STATUS_LABEL_MAP[label.name];
        }
      }
      return null;
    default:
      return null;
  }
}

// ── Event Handlers ──

async function handleIssueEvent(event: GitHubIssueEvent): Promise<{
  processed: boolean;
  taskId?: string;
  newStatus?: string;
  message: string;
}> {
  const taskId = extractTaskId(event.issue.title);

  if (!taskId) {
    return {
      processed: false,
      message: `Issue #${event.issue.number} title does not match task pattern: "${event.issue.title}"`,
    };
  }

  const newStatus = mapIssueActionToStatus(event.action, event.issue);

  if (!newStatus) {
    return {
      processed: false,
      taskId,
      message: `Action '${event.action}' does not trigger a status change for ${taskId}`,
    };
  }

  // Extract sprintId from milestone or taskId
  let sprintId: string;
  if (event.issue.milestone) {
    const milestoneSprintId = extractSprintId(event.issue.milestone.title);
    sprintId = milestoneSprintId || taskId.replace(/-T\d+$/, '');
  } else {
    sprintId = taskId.replace(/-T\d+$/, '');
  }

  // Get current status for previousStatus tracking
  const overrides = await getTaskStatusOverrides();
  const existing = overrides.find(o => o.taskId === taskId);
  const previousStatus = existing?.status || 'pending';

  // Skip if status hasn't changed
  if (previousStatus === newStatus) {
    return {
      processed: false,
      taskId,
      newStatus,
      message: `Task ${taskId} already has status '${newStatus}', no change needed`,
    };
  }

  // Update task status in DB
  await upsertTaskStatusOverride({
    taskId,
    sprintId,
    status: newStatus,
    previousStatus,
    updatedBy: `github:${event.sender.login}`,
  });

  // Broadcast real-time notification via SSE
  broadcastNotification({
    type: 'task-status-changed',
    payload: {
      sprintId,
      taskId,
      userName: `GitHub (${event.sender.login})`,
      newStatus,
      previousStatus,
      timestamp: Date.now(),
    },
  });

  // Also broadcast a specific webhook event for the frontend
  broadcastEvent('github-webhook', {
    type: 'task-status-changed',
    taskId,
    sprintId,
    newStatus,
    previousStatus,
    source: event.repository.full_name,
    issueNumber: event.issue.number,
    sender: event.sender.login,
    timestamp: Date.now(),
  });

  console.log(
    `[GitHubWebhook] Task ${taskId} status updated: ${previousStatus} → ${newStatus} ` +
    `(issue #${event.issue.number}, repo: ${event.repository.full_name}, by: ${event.sender.login})`
  );

  return {
    processed: true,
    taskId,
    newStatus,
    message: `Task ${taskId} updated: ${previousStatus} → ${newStatus}`,
  };
}

// ── Push Event Handler ──

async function handlePushEvent(event: GitHubPushEvent): Promise<{
  processed: boolean;
  tasksUpdated: Array<{ taskId: string; newStatus: string; commitId: string }>;
  message: string;
}> {
  const tasksUpdated: Array<{ taskId: string; newStatus: string; commitId: string }> = [];

  for (const commit of event.commits) {
    // Reset regex lastIndex for each commit (global flag)
    COMMIT_TASK_REGEX.lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = COMMIT_TASK_REGEX.exec(commit.message)) !== null) {
      const taskId = match[1].toUpperCase();
      const sprintId = taskId.replace(/-T\d+$/, '');

      // Get current status
      const overrides = await getTaskStatusOverrides();
      const existing = overrides.find(o => o.taskId === taskId);
      const previousStatus = existing?.status || 'pending';

      // Skip if already completed
      if (previousStatus === 'completed') {
        console.log(`[GitHubWebhook:Push] Task ${taskId} already completed, skipping (commit: ${commit.id.slice(0, 7)})`);
        continue;
      }

      // Update task status to completed
      await upsertTaskStatusOverride({
        taskId,
        sprintId,
        status: 'completed',
        previousStatus,
        updatedBy: `github-push:${commit.author.username || event.pusher.name}`,
      });

      // Broadcast real-time notification
      broadcastNotification({
        type: 'task-status-changed',
        payload: {
          sprintId,
          taskId,
          userName: `GitHub Push (${commit.author.username || event.pusher.name})`,
          newStatus: 'completed',
          previousStatus,
          timestamp: Date.now(),
        },
      });

      // Broadcast webhook event
      broadcastEvent('github-webhook', {
        type: 'push-task-completed',
        taskId,
        sprintId,
        newStatus: 'completed',
        previousStatus,
        source: event.repository.full_name,
        commitId: commit.id,
        commitMessage: commit.message.split('\n')[0], // First line only
        sender: commit.author.username || event.pusher.name,
        timestamp: Date.now(),
      });

      console.log(
        `[GitHubWebhook:Push] Task ${taskId} completed via commit ${commit.id.slice(0, 7)}: ` +
        `"${commit.message.split('\n')[0]}" (repo: ${event.repository.full_name}, by: ${commit.author.username || event.pusher.name})`
      );

      tasksUpdated.push({
        taskId,
        newStatus: 'completed',
        commitId: commit.id,
      });
    }
  }

  return {
    processed: tasksUpdated.length > 0,
    tasksUpdated,
    message: tasksUpdated.length > 0
      ? `${tasksUpdated.length} task(s) updated from ${event.commits.length} commit(s): ${tasksUpdated.map(t => t.taskId).join(', ')}`
      : `No task references found in ${event.commits.length} commit(s)`,
  };
}

// ── Express Route Registration ──

/**
 * Register the GitHub webhook endpoint on the Express app.
 * 
 * IMPORTANT: This must be registered BEFORE express.json() middleware
 * because we need the raw body for HMAC signature verification.
 * 
 * Endpoint: POST /api/webhooks/github
 */
export function registerGitHubWebhook(app: Express): void {
  const webhookSecret = process.env.GITHUB_WEBHOOK_SECRET;

  app.post(
    "/api/webhooks/github",
    // Use raw body parser for this route only (HMAC needs raw bytes)
    (req: Request, res: Response) => {
      let rawBody = '';
      req.setEncoding('utf8');
      req.on('data', (chunk) => { rawBody += chunk; });
      req.on('end', async () => {
        try {
          // Verify signature if secret is configured
          if (webhookSecret) {
            const signature = req.headers['x-hub-signature-256'] as string | undefined;
            if (!verifySignature(rawBody, signature, webhookSecret)) {
              console.warn('[GitHubWebhook] Invalid signature — rejecting request');
              res.status(401).json({ error: 'Invalid signature' });
              return;
            }
          } else {
            console.warn('[GitHubWebhook] No GITHUB_WEBHOOK_SECRET configured — accepting without verification');
          }

          const event = req.headers['x-github-event'] as string;
          const deliveryId = req.headers['x-github-delivery'] as string;

          console.log(`[GitHubWebhook] Received event: ${event} (delivery: ${deliveryId})`);

          // Parse the body
          let payload: any;
          try {
            payload = JSON.parse(rawBody);
          } catch (parseErr) {
            console.error('[GitHubWebhook] Failed to parse JSON body');
            res.status(400).json({ error: 'Invalid JSON body' });
            return;
          }

          // Handle different event types
          switch (event) {
            case 'issues': {
              const result = await handleIssueEvent(payload as GitHubIssueEvent);
              res.status(200).json(result);
              break;
            }

            case 'ping': {
              console.log(`[GitHubWebhook] Ping received from ${payload.repository?.full_name || 'unknown'}`);
              res.status(200).json({
                processed: true,
                message: 'Pong! Webhook is active.',
                zen: payload.zen,
              });
              break;
            }

            case 'push': {
              const pushResult = await handlePushEvent(payload as GitHubPushEvent);
              console.log(`[GitHubWebhook:Push] ${pushResult.message}`);
              res.status(200).json(pushResult);
              break;
            }

            default: {
              console.log(`[GitHubWebhook] Ignoring event type: ${event}`);
              res.status(200).json({
                processed: false,
                message: `Event type '${event}' is not handled`,
              });
            }
          }
        } catch (err: any) {
          console.error('[GitHubWebhook] Error processing webhook:', err);
          res.status(500).json({
            error: 'Internal server error',
            message: err.message,
          });
        }
      });
    }
  );

  console.log(`[GitHubWebhook] Registered endpoint: POST /api/webhooks/github (secret: ${webhookSecret ? 'configured' : 'NOT SET'})`);
}
