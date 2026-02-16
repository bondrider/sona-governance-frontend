/**
 * ST1-T9: Cross-Action Dependency Resolver
 * 
 * Detects conflicts when sprint tasks depend on tasks in other sprints,
 * identifies ordering violations, and suggests resolution strategies.
 * 
 * Uses the adjacency list from criticalPath.ts to detect:
 * 1. Blocked chains: dependent sprint has active tasks but prerequisite sprint is incomplete
 * 2. Circular dependencies at the task level
 * 3. Stale dependencies: prerequisite sprint completed but dependent sprint hasn't started
 * 4. Priority inversions: low-priority sprint blocks high-priority sprint
 */

import { buildAdjacencyList, topologicalSort, type SprintNode, type AdjacencyList } from "./criticalPath";

// ── Types ────────────────────────────────────────────────────

export type ConflictSeverity = 'critical' | 'warning' | 'info';
export type ConflictType = 'blocked_chain' | 'circular_dependency' | 'stale_dependency' | 'priority_inversion' | 'orphan_dependency';

export interface DependencyConflict {
  type: ConflictType;
  severity: ConflictSeverity;
  sourceSprintId: string;
  targetSprintId: string;
  description: string;
  suggestion: string;
}

export interface DependencyResolution {
  conflicts: DependencyConflict[];
  healthScore: number;        // 0-100, higher = healthier
  totalDependencies: number;
  resolvedDependencies: number;
  blockedChains: string[][];  // chains of sprint IDs that are blocked
}

// ── Priority Map ─────────────────────────────────────────────

const PRIORITY_RANK: Record<string, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

function getPriorityRank(priority?: string): number {
  return PRIORITY_RANK[(priority || 'medium').toLowerCase()] || 2;
}

// ── Status Helpers ───────────────────────────────────────────

function isCompleted(sprint: SprintNode): boolean {
  return sprint.status === 'completed' || sprint.status === 'done' || sprint.progress >= 100;
}

function isActive(sprint: SprintNode): boolean {
  return sprint.status === 'active' || sprint.status === 'in-progress';
}

function isPlanned(sprint: SprintNode): boolean {
  return sprint.status === 'planned' || sprint.status === 'pending' || sprint.status === 'new';
}

// ── Conflict Detection ───────────────────────────────────────

export function detectBlockedChains(
  sprints: SprintNode[],
  adj: AdjacencyList
): DependencyConflict[] {
  const conflicts: DependencyConflict[] = [];
  const sprintMap = new Map(sprints.map(s => [s.id, s]));

  for (const sprint of sprints) {
    if (isCompleted(sprint)) continue;

    for (const depId of sprint.dependencies) {
      const dep = sprintMap.get(depId);
      if (!dep) {
        // Orphan dependency — references a non-existent sprint
        conflicts.push({
          type: 'orphan_dependency',
          severity: 'warning',
          sourceSprintId: sprint.id,
          targetSprintId: depId,
          description: `${sprint.id} depends on ${depId} which does not exist in the roadmap`,
          suggestion: `Remove the dependency on ${depId} or add the missing sprint to the roadmap`,
        });
        continue;
      }

      // Blocked chain: sprint is active/planned but prerequisite is not completed
      if ((isActive(sprint) || isPlanned(sprint)) && !isCompleted(dep)) {
        const severity: ConflictSeverity = isActive(sprint) ? 'critical' : 'warning';
        conflicts.push({
          type: 'blocked_chain',
          severity,
          sourceSprintId: sprint.id,
          targetSprintId: depId,
          description: `${sprint.id} (${sprint.status}, ${sprint.progress}%) depends on ${depId} (${dep.status}, ${dep.progress}%) which is not yet completed`,
          suggestion: `Prioritize completing ${depId} before advancing ${sprint.id}, or remove the dependency if it's no longer required`,
        });
      }
    }
  }

  return conflicts;
}

export function detectPriorityInversions(
  sprints: SprintNode[],
  adj: AdjacencyList
): DependencyConflict[] {
  const conflicts: DependencyConflict[] = [];
  const sprintMap = new Map(sprints.map(s => [s.id, s]));

  for (const sprint of sprints) {
    for (const depId of sprint.dependencies) {
      const dep = sprintMap.get(depId);
      if (!dep) continue;

      // Priority inversion: high-priority sprint depends on lower-priority sprint
      const sprintPriority = getPriorityRank((sprint as any).priority);
      const depPriority = getPriorityRank((dep as any).priority);

      if (sprintPriority > depPriority && !isCompleted(dep)) {
        conflicts.push({
          type: 'priority_inversion',
          severity: 'warning',
          sourceSprintId: sprint.id,
          targetSprintId: depId,
          description: `${sprint.id} (priority: ${sprintPriority}) is blocked by ${depId} (priority: ${depPriority}) — priority inversion detected`,
          suggestion: `Elevate ${depId} priority to match ${sprint.id}, or decouple the dependency`,
        });
      }
    }
  }

  return conflicts;
}

export function detectStaleDependencies(
  sprints: SprintNode[],
  adj: AdjacencyList
): DependencyConflict[] {
  const conflicts: DependencyConflict[] = [];
  const sprintMap = new Map(sprints.map(s => [s.id, s]));

  for (const sprint of sprints) {
    if (!isPlanned(sprint)) continue;

    // All dependencies completed but sprint hasn't started
    const allDepsCompleted = sprint.dependencies.every(depId => {
      const dep = sprintMap.get(depId);
      return dep && isCompleted(dep);
    });

    if (allDepsCompleted && sprint.dependencies.length > 0) {
      conflicts.push({
        type: 'stale_dependency',
        severity: 'info',
        sourceSprintId: sprint.id,
        targetSprintId: sprint.dependencies[0],
        description: `${sprint.id} has all dependencies completed but is still in '${sprint.status}' status`,
        suggestion: `Activate ${sprint.id} — all prerequisite sprints are completed`,
      });
    }
  }

  return conflicts;
}

export function findBlockedChainPaths(
  sprints: SprintNode[],
  adj: AdjacencyList
): string[][] {
  const sprintMap = new Map(sprints.map(s => [s.id, s]));
  const chains: string[][] = [];

  // Find chains where multiple sprints are blocked in sequence
  for (const sprint of sprints) {
    if (!isActive(sprint)) continue;

    const chain: string[] = [sprint.id];
    let current = sprint;

    // Walk forward through dependents
    for (const dependentId of (adj.forward[current.id] || [])) {
      const dependent = sprintMap.get(dependentId);
      if (dependent && !isCompleted(dependent)) {
        chain.push(dependentId);
      }
    }

    if (chain.length > 1) {
      chains.push(chain);
    }
  }

  return chains;
}

// ── Main Pipeline ────────────────────────────────────────────

export function resolveDependencies(sprints: SprintNode[]): DependencyResolution {
  const adj = buildAdjacencyList(sprints);
  const { hasCycle, cycleMembers } = topologicalSort(adj);

  const conflicts: DependencyConflict[] = [];

  // 1. Detect circular dependencies
  if (hasCycle) {
    for (let i = 0; i < cycleMembers.length; i++) {
      const next = cycleMembers[(i + 1) % cycleMembers.length];
      conflicts.push({
        type: 'circular_dependency',
        severity: 'critical',
        sourceSprintId: cycleMembers[i],
        targetSprintId: next,
        description: `Circular dependency detected: ${cycleMembers.join(' → ')} → ${cycleMembers[0]}`,
        suggestion: `Break the cycle by removing one dependency in the chain: ${cycleMembers.join(' → ')}`,
      });
    }
  }

  // 2. Detect blocked chains
  conflicts.push(...detectBlockedChains(sprints, adj));

  // 3. Detect priority inversions
  conflicts.push(...detectPriorityInversions(sprints, adj));

  // 4. Detect stale dependencies
  conflicts.push(...detectStaleDependencies(sprints, adj));

  // 5. Find blocked chain paths
  const blockedChains = findBlockedChainPaths(sprints, adj);

  // Calculate health score
  const totalDeps = sprints.reduce((sum, s) => sum + s.dependencies.length, 0);
  const resolvedDeps = sprints.reduce((sum, s) => {
    const sprintMap = new Map(sprints.map(sp => [sp.id, sp]));
    return sum + s.dependencies.filter(d => {
      const dep = sprintMap.get(d);
      return dep && isCompleted(dep);
    }).length;
  }, 0);

  const criticalCount = conflicts.filter(c => c.severity === 'critical').length;
  const warningCount = conflicts.filter(c => c.severity === 'warning').length;
  const healthScore = Math.max(0, Math.min(100,
    100 - (criticalCount * 15) - (warningCount * 5) - (conflicts.length * 2)
  ));

  return {
    conflicts,
    healthScore,
    totalDependencies: totalDeps,
    resolvedDependencies: resolvedDeps,
    blockedChains,
  };
}
