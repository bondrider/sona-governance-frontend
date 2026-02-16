/**
 * ST1-T49: Dependency Adjacency List + Critical Path Detection
 * 
 * Implements:
 * 1. Adjacency list builder from sprint dependency data
 * 2. Topological sort (Kahn's algorithm) with cycle detection
 * 3. Critical path detection (longest path in DAG)
 * 4. Bottleneck identification (nodes with most dependents)
 * 
 * Based on: CPM (Critical Path Method) — DuPont/Remington Rand, 1957
 * Enhanced with: Graph theory (Dijkstra, Tarjan), Complexity theory (Kauffman NK model)
 */

// ── Types ────────────────────────────────────────────────────

export interface SprintNode {
  id: string;
  name: string;
  status: string;
  progress: number;          // 0-100
  taskCount: number;
  completedCount: number;
  dependencies: string[];    // IDs of sprints this depends on
  horizon?: string;
}

export interface AdjacencyList {
  /** Forward edges: sprintId → [dependents that depend on it] */
  forward: Record<string, string[]>;
  /** Reverse edges: sprintId → [dependencies it depends on] */
  reverse: Record<string, string[]>;
  /** In-degree count per node */
  inDegree: Record<string, number>;
  /** All node IDs */
  nodes: string[];
}

export interface CriticalPathResult {
  /** Ordered list of sprint IDs on the critical path */
  path: string[];
  /** Total estimated duration (sum of remaining work units) */
  totalWeight: number;
  /** Bottleneck nodes: sprints with most dependents */
  bottlenecks: { id: string; dependentCount: number }[];
  /** Topological order of all sprints */
  topologicalOrder: string[];
  /** Whether a cycle was detected (invalid DAG) */
  hasCycle: boolean;
  /** Cycle members if detected */
  cycleMembers: string[];
}

// ── Adjacency List Builder ───────────────────────────────────

export function buildAdjacencyList(sprints: SprintNode[]): AdjacencyList {
  const forward: Record<string, string[]> = {};
  const reverse: Record<string, string[]> = {};
  const inDegree: Record<string, number> = {};
  const nodes: string[] = [];

  // Initialize all nodes
  for (const sprint of sprints) {
    nodes.push(sprint.id);
    forward[sprint.id] = [];
    reverse[sprint.id] = sprint.dependencies || [];
    inDegree[sprint.id] = 0;
  }

  // Build forward edges and compute in-degrees
  for (const sprint of sprints) {
    const deps = sprint.dependencies || [];
    inDegree[sprint.id] = deps.length;

    for (const depId of deps) {
      if (forward[depId]) {
        forward[depId].push(sprint.id);
      }
      // If dependency references a non-existent sprint, skip silently
    }
  }

  return { forward, reverse, inDegree, nodes };
}

// ── Topological Sort (Kahn's Algorithm) ──────────────────────

export function topologicalSort(adj: AdjacencyList): { order: string[]; hasCycle: boolean; cycleMembers: string[] } {
  const inDeg = { ...adj.inDegree };
  const queue: string[] = [];
  const order: string[] = [];

  // Seed queue with zero in-degree nodes
  for (const node of adj.nodes) {
    if (inDeg[node] === 0) {
      queue.push(node);
    }
  }

  while (queue.length > 0) {
    const current = queue.shift()!;
    order.push(current);

    for (const neighbor of (adj.forward[current] || [])) {
      inDeg[neighbor]--;
      if (inDeg[neighbor] === 0) {
        queue.push(neighbor);
      }
    }
  }

  const hasCycle = order.length < adj.nodes.length;
  const cycleMembers = hasCycle
    ? adj.nodes.filter(n => !order.includes(n))
    : [];

  return { order, hasCycle, cycleMembers };
}

// ── Critical Path Detection (Longest Path in DAG) ────────────

export function computeWeight(sprint: SprintNode): number {
  // Weight = remaining work units (tasks not yet completed)
  // Minimum weight of 1 to ensure all nodes contribute to path length
  const remaining = sprint.taskCount - sprint.completedCount;
  return Math.max(remaining, 1);
}

export function findCriticalPath(
  sprints: SprintNode[],
  adj: AdjacencyList,
  topoOrder: string[]
): { path: string[]; totalWeight: number } {
  const sprintMap = new Map(sprints.map(s => [s.id, s]));
  const dist: Record<string, number> = {};
  const prev: Record<string, string | null> = {};

  // Initialize distances
  for (const node of adj.nodes) {
    dist[node] = 0;
    prev[node] = null;
  }

  // Forward pass: compute longest path distances
  for (const u of topoOrder) {
    const uWeight = computeWeight(sprintMap.get(u)!);
    for (const v of (adj.forward[u] || [])) {
      const newDist = dist[u] + uWeight;
      if (newDist > dist[v]) {
        dist[v] = newDist;
        prev[v] = u;
      }
    }
  }

  // Find the node with maximum distance (end of critical path)
  let maxDist = -1;
  let endNode = topoOrder[0] || '';
  for (const node of adj.nodes) {
    const totalDist = dist[node] + computeWeight(sprintMap.get(node)!);
    if (totalDist > maxDist) {
      maxDist = totalDist;
      endNode = node;
    }
  }

  // Backtrack to find the full critical path
  const path: string[] = [];
  let current: string | null = endNode;
  while (current !== null) {
    path.unshift(current);
    current = prev[current];
  }

  return { path, totalWeight: maxDist };
}

// ── Bottleneck Detection ─────────────────────────────────────

export function findBottlenecks(adj: AdjacencyList, topK: number = 5): { id: string; dependentCount: number }[] {
  const bottlenecks = adj.nodes.map(id => ({
    id,
    dependentCount: (adj.forward[id] || []).length,
  }));

  bottlenecks.sort((a, b) => b.dependentCount - a.dependentCount);
  return bottlenecks.slice(0, topK);
}

// ── Main Pipeline ────────────────────────────────────────────

export function analyzeCriticalPath(sprints: SprintNode[]): CriticalPathResult {
  const adj = buildAdjacencyList(sprints);
  const { order, hasCycle, cycleMembers } = topologicalSort(adj);

  if (hasCycle) {
    return {
      path: [],
      totalWeight: 0,
      bottlenecks: findBottlenecks(adj),
      topologicalOrder: order,
      hasCycle: true,
      cycleMembers,
    };
  }

  const { path, totalWeight } = findCriticalPath(sprints, adj, order);
  const bottlenecks = findBottlenecks(adj);

  return {
    path,
    totalWeight,
    bottlenecks,
    topologicalOrder: order,
    hasCycle: false,
    cycleMembers: [],
  };
}
