/**
 * GitHub Sync Module — Outbound (Tracker → GitHub)
 * 
 * When a task status changes in the Quantum Tracker UI, this module
 * automatically updates the corresponding GitHub issue:
 *   - completed → close issue
 *   - in-progress/pending → reopen issue (if closed)
 *   - blocked → reopen + add "status:blocked" label
 *   - Any status → update status labels
 * 
 * Loop Prevention:
 *   Changes originating from GitHub webhook (updatedBy starts with "github:")
 *   are NOT synced back to GitHub to prevent infinite loops.
 * 
 * Issue Discovery:
 *   Uses GitHub Search API to find issues by title pattern "[taskId]"
 *   in the appropriate repository based on the sprint's product line.
 * 
 * Sprint: ST4 — Collaboration & Notifications
 * Task: ST4-T14 — Bidirectional GitHub webhook
 * Version: V0.2.17
 */

import { ENV } from "./_core/env";

// ── Types ──

interface GitHubIssue {
  number: number;
  title: string;
  state: string;
  labels: Array<{ name: string; color: string }>;
  html_url: string;
  repository_url: string;
}

interface SyncResult {
  synced: boolean;
  taskId: string;
  issueNumber?: number;
  action?: string;
  message: string;
  repo?: string;
}

// ── Constants ──

const REPO_MAP: Record<string, string> = {
  'sonamusic': 'bondrider/sonamusic',
  'quantum-tracker': 'bondrider/sona-governance-frontend',
};

// Sprint prefix → product line mapping
const SPRINT_PREFIX_MAP: Record<string, string> = {
  'S': 'sonamusic',
  'ST': 'quantum-tracker',
};

const STATUS_LABELS = ['status:new', 'status:pending', 'status:in-progress', 'status:completed', 'status:blocked'];

const GITHUB_API_BASE = 'https://api.github.com';

// ── Helpers ──

function getProductLineFromSprintId(sprintId: string): string {
  if (sprintId.startsWith('ST')) return 'quantum-tracker';
  if (sprintId.startsWith('S')) return 'sonamusic';
  return 'sonamusic'; // default
}

function getRepoFromSprintId(sprintId: string): string {
  const productLine = getProductLineFromSprintId(sprintId);
  return REPO_MAP[productLine] || REPO_MAP['sonamusic'];
}

async function githubRequest(
  endpoint: string,
  method: string = 'GET',
  body?: any
): Promise<any> {
  const token = ENV.githubToken;
  if (!token) {
    throw new Error('GITHUB_TOKEN not configured');
  }

  const url = endpoint.startsWith('http') ? endpoint : `${GITHUB_API_BASE}${endpoint}`;
  
  const headers: Record<string, string> = {
    'Authorization': `Bearer ${token}`,
    'Accept': 'application/vnd.github.v3+json',
    'User-Agent': 'Quantum-Tracker/0.2.17',
    'X-GitHub-Api-Version': '2022-11-28',
  };

  if (body) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`GitHub API ${method} ${endpoint} failed: ${response.status} ${errorText}`);
  }

  // Some endpoints (204 No Content) don't return JSON
  if (response.status === 204) return null;
  
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

// ── Issue Discovery ──

/**
 * Find the GitHub issue that corresponds to a task ID.
 * Uses the GitHub Search API to find issues with title containing "[taskId]".
 */
async function findIssueByTaskId(taskId: string, repo: string): Promise<GitHubIssue | null> {
  try {
    // Search for issues with the task ID in the title
    const query = encodeURIComponent(`repo:${repo} "[${taskId}]" in:title`);
    const result = await githubRequest(`/search/issues?q=${query}&per_page=5`);
    
    if (!result.items || result.items.length === 0) {
      return null;
    }

    // Find the exact match (title starts with [taskId])
    const exactMatch = result.items.find((issue: any) => 
      issue.title.startsWith(`[${taskId}]`)
    );

    return exactMatch || result.items[0];
  } catch (err: any) {
    console.error(`[GitHubSync] Failed to find issue for ${taskId} in ${repo}:`, err.message);
    return null;
  }
}

// ── Issue Update Operations ──

/**
 * Close a GitHub issue (task completed).
 */
async function closeIssue(repo: string, issueNumber: number): Promise<void> {
  await githubRequest(`/repos/${repo}/issues/${issueNumber}`, 'PATCH', {
    state: 'closed',
    state_reason: 'completed',
  });
}

/**
 * Reopen a GitHub issue (task back to in-progress/pending).
 */
async function reopenIssue(repo: string, issueNumber: number): Promise<void> {
  await githubRequest(`/repos/${repo}/issues/${issueNumber}`, 'PATCH', {
    state: 'open',
  });
}

/**
 * Update status labels on a GitHub issue.
 * Removes all existing status labels and adds the new one.
 */
async function updateStatusLabels(
  repo: string,
  issueNumber: number,
  newStatus: string
): Promise<void> {
  const newLabel = `status:${newStatus}`;

  // Get current labels
  const issue = await githubRequest(`/repos/${repo}/issues/${issueNumber}`);
  const currentLabels: string[] = issue.labels.map((l: any) => l.name);

  // Remove old status labels, add new one
  const updatedLabels = currentLabels
    .filter((label: string) => !STATUS_LABELS.includes(label))
    .concat(newLabel);

  // Only update if labels actually changed
  const sortedCurrent = [...currentLabels].sort();
  const sortedUpdated = [...updatedLabels].sort();
  if (JSON.stringify(sortedCurrent) === JSON.stringify(sortedUpdated)) {
    return; // No change needed
  }

  await githubRequest(`/repos/${repo}/issues/${issueNumber}`, 'PATCH', {
    labels: updatedLabels,
  });
}

// ── Main Sync Function ──

/**
 * Sync a task status change to the corresponding GitHub issue.
 * 
 * @param taskId - The task ID (e.g., "S1-T1", "ST4-T12")
 * @param sprintId - The sprint ID (e.g., "S1", "ST4")
 * @param newStatus - The new task status
 * @param previousStatus - The previous task status (optional)
 * @param updatedBy - Who made the change (used for loop prevention)
 * @returns SyncResult with details of what was done
 */
export async function syncTaskStatusToGitHub(
  taskId: string,
  sprintId: string,
  newStatus: string,
  previousStatus?: string,
  updatedBy?: string
): Promise<SyncResult> {
  // ── Loop Prevention ──
  // If the change came from GitHub webhook, do NOT sync back
  if (updatedBy && updatedBy.startsWith('github:')) {
    return {
      synced: false,
      taskId,
      message: `Skipped: change originated from GitHub (${updatedBy}), loop prevention active`,
    };
  }

  // ── Token Check ──
  if (!ENV.githubToken) {
    return {
      synced: false,
      taskId,
      message: 'Skipped: GITHUB_TOKEN not configured',
    };
  }

  const repo = getRepoFromSprintId(sprintId);

  try {
    // ── Find the corresponding issue ──
    const issue = await findIssueByTaskId(taskId, repo);

    if (!issue) {
      return {
        synced: false,
        taskId,
        repo,
        message: `No GitHub issue found for task ${taskId} in ${repo}`,
      };
    }

    const actions: string[] = [];

    // ── Close/Reopen based on status ──
    if (newStatus === 'completed' && issue.state === 'open') {
      await closeIssue(repo, issue.number);
      actions.push('closed');
    } else if (newStatus !== 'completed' && issue.state === 'closed') {
      await reopenIssue(repo, issue.number);
      actions.push('reopened');
    }

    // ── Update status labels ──
    await updateStatusLabels(repo, issue.number, newStatus);
    actions.push(`labeled:status:${newStatus}`);

    const actionStr = actions.join(', ');

    console.log(
      `[GitHubSync] Task ${taskId} → issue #${issue.number} in ${repo}: ${actionStr} ` +
      `(status: ${previousStatus || '?'} → ${newStatus}, by: ${updatedBy || 'unknown'})`
    );

    return {
      synced: true,
      taskId,
      issueNumber: issue.number,
      action: actionStr,
      repo,
      message: `Issue #${issue.number} updated: ${actionStr}`,
    };
  } catch (err: any) {
    console.error(`[GitHubSync] Failed to sync ${taskId} to GitHub:`, err.message);
    return {
      synced: false,
      taskId,
      repo,
      message: `Sync failed: ${err.message}`,
    };
  }
}

/**
 * Batch sync multiple task status changes to GitHub.
 * Used for bulk operations like applying AI suggestions.
 */
export async function batchSyncToGitHub(
  tasks: Array<{
    taskId: string;
    sprintId: string;
    newStatus: string;
    previousStatus?: string;
    updatedBy?: string;
  }>
): Promise<SyncResult[]> {
  const results: SyncResult[] = [];
  
  for (const task of tasks) {
    // Add a small delay between API calls to avoid rate limiting
    if (results.length > 0) {
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    const result = await syncTaskStatusToGitHub(
      task.taskId,
      task.sprintId,
      task.newStatus,
      task.previousStatus,
      task.updatedBy
    );
    results.push(result);
  }

  const synced = results.filter(r => r.synced).length;
  const skipped = results.filter(r => !r.synced).length;
  console.log(`[GitHubSync] Batch sync complete: ${synced} synced, ${skipped} skipped`);

  return results;
}
