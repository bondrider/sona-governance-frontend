import { describe, it, expect } from "vitest";
import {
  buildAdjacencyList,
  topologicalSort,
  findCriticalPath,
  findBottlenecks,
  analyzeCriticalPath,
  computeWeight,
  type SprintNode,
} from "./criticalPath";

function makeSprint(id: string, deps: string[] = [], taskCount = 10, completedCount = 0): SprintNode {
  return { id, name: `Sprint ${id}`, status: "active", progress: 0, taskCount, completedCount, dependencies: deps };
}

describe("ST1-T49: Dependency Adjacency List + Critical Path Detection", () => {
  describe("buildAdjacencyList", () => {
    it("builds correct forward and reverse edges for a simple chain", () => {
      const sprints = [makeSprint("A"), makeSprint("B", ["A"]), makeSprint("C", ["B"])];
      const adj = buildAdjacencyList(sprints);
      expect(adj.forward["A"]).toEqual(["B"]);
      expect(adj.forward["B"]).toEqual(["C"]);
      expect(adj.forward["C"]).toEqual([]);
      expect(adj.reverse["A"]).toEqual([]);
      expect(adj.reverse["B"]).toEqual(["A"]);
      expect(adj.reverse["C"]).toEqual(["B"]);
    });

    it("computes correct in-degrees", () => {
      const sprints = [makeSprint("A"), makeSprint("B", ["A"]), makeSprint("C", ["A", "B"])];
      const adj = buildAdjacencyList(sprints);
      expect(adj.inDegree["A"]).toBe(0);
      expect(adj.inDegree["B"]).toBe(1);
      expect(adj.inDegree["C"]).toBe(2);
    });

    it("handles isolated nodes with no dependencies", () => {
      const sprints = [makeSprint("X"), makeSprint("Y"), makeSprint("Z")];
      const adj = buildAdjacencyList(sprints);
      expect(adj.nodes).toHaveLength(3);
      expect(adj.inDegree["X"]).toBe(0);
      expect(adj.inDegree["Y"]).toBe(0);
      expect(adj.inDegree["Z"]).toBe(0);
    });

    it("handles diamond dependency pattern", () => {
      const sprints = [
        makeSprint("A"),
        makeSprint("B", ["A"]),
        makeSprint("C", ["A"]),
        makeSprint("D", ["B", "C"]),
      ];
      const adj = buildAdjacencyList(sprints);
      expect(adj.forward["A"].sort()).toEqual(["B", "C"]);
      expect(adj.forward["B"]).toEqual(["D"]);
      expect(adj.forward["C"]).toEqual(["D"]);
      expect(adj.inDegree["D"]).toBe(2);
    });
  });

  describe("topologicalSort", () => {
    it("produces valid topological order for a chain", () => {
      const sprints = [makeSprint("A"), makeSprint("B", ["A"]), makeSprint("C", ["B"])];
      const adj = buildAdjacencyList(sprints);
      const { order, hasCycle } = topologicalSort(adj);
      expect(hasCycle).toBe(false);
      expect(order).toEqual(["A", "B", "C"]);
    });

    it("detects cycles in the dependency graph", () => {
      const sprints = [
        makeSprint("A", ["C"]),
        makeSprint("B", ["A"]),
        makeSprint("C", ["B"]),
      ];
      const adj = buildAdjacencyList(sprints);
      const { hasCycle, cycleMembers } = topologicalSort(adj);
      expect(hasCycle).toBe(true);
      expect(cycleMembers.sort()).toEqual(["A", "B", "C"]);
    });

    it("handles multiple independent chains", () => {
      const sprints = [
        makeSprint("A1"), makeSprint("A2", ["A1"]),
        makeSprint("B1"), makeSprint("B2", ["B1"]),
      ];
      const adj = buildAdjacencyList(sprints);
      const { order, hasCycle } = topologicalSort(adj);
      expect(hasCycle).toBe(false);
      expect(order).toHaveLength(4);
      expect(order.indexOf("A1")).toBeLessThan(order.indexOf("A2"));
      expect(order.indexOf("B1")).toBeLessThan(order.indexOf("B2"));
    });
  });

  describe("computeWeight", () => {
    it("returns remaining tasks as weight", () => {
      expect(computeWeight(makeSprint("A", [], 10, 3))).toBe(7);
    });

    it("returns minimum weight of 1 for fully completed sprints", () => {
      expect(computeWeight(makeSprint("A", [], 10, 10))).toBe(1);
    });

    it("returns minimum weight of 1 for zero-task sprints", () => {
      expect(computeWeight(makeSprint("A", [], 0, 0))).toBe(1);
    });
  });

  describe("findCriticalPath", () => {
    it("finds the longest path in a simple chain", () => {
      const sprints = [
        makeSprint("A", [], 10, 0),
        makeSprint("B", ["A"], 5, 0),
        makeSprint("C", ["B"], 8, 0),
      ];
      const adj = buildAdjacencyList(sprints);
      const { order } = topologicalSort(adj);
      const { path, totalWeight } = findCriticalPath(sprints, adj, order);
      expect(path).toEqual(["A", "B", "C"]);
      expect(totalWeight).toBe(10 + 5 + 8);
    });

    it("selects the heavier branch in a diamond", () => {
      const sprints = [
        makeSprint("A", [], 2, 0),
        makeSprint("B", ["A"], 10, 0),
        makeSprint("C", ["A"], 3, 0),
        makeSprint("D", ["B", "C"], 1, 0),
      ];
      const adj = buildAdjacencyList(sprints);
      const { order } = topologicalSort(adj);
      const { path } = findCriticalPath(sprints, adj, order);
      expect(path).toContain("A");
      expect(path).toContain("B");
      expect(path).toContain("D");
    });
  });

  describe("findBottlenecks", () => {
    it("identifies the node with most dependents", () => {
      const sprints = [
        makeSprint("A"), makeSprint("B", ["A"]),
        makeSprint("C", ["A"]), makeSprint("D", ["A"]),
      ];
      const adj = buildAdjacencyList(sprints);
      const bottlenecks = findBottlenecks(adj, 3);
      expect(bottlenecks[0].id).toBe("A");
      expect(bottlenecks[0].dependentCount).toBe(3);
    });

    it("returns top-K bottlenecks sorted by dependent count", () => {
      const sprints = [
        makeSprint("A"), makeSprint("B", ["A"]),
        makeSprint("C", ["A"]), makeSprint("D", ["B"]),
        makeSprint("E", ["B"]),
      ];
      const adj = buildAdjacencyList(sprints);
      const bottlenecks = findBottlenecks(adj, 2);
      expect(bottlenecks).toHaveLength(2);
      expect(bottlenecks[0].dependentCount).toBe(2);
      expect(bottlenecks[1].dependentCount).toBe(2);
    });
  });

  describe("analyzeCriticalPath", () => {
    it("returns complete analysis for a valid DAG", () => {
      const sprints = [
        makeSprint("S1", [], 14, 12),
        makeSprint("S2", ["S1"], 10, 0),
        makeSprint("S3", ["S1"], 8, 4),
        makeSprint("S4", ["S2", "S3"], 6, 0),
      ];
      const result = analyzeCriticalPath(sprints);
      expect(result.hasCycle).toBe(false);
      expect(result.cycleMembers).toEqual([]);
      expect(result.topologicalOrder).toHaveLength(4);
      expect(result.path.length).toBeGreaterThanOrEqual(2);
      expect(result.totalWeight).toBeGreaterThan(0);
      expect(result.bottlenecks.length).toBeGreaterThan(0);
    });

    it("handles cycle gracefully with empty critical path", () => {
      const sprints = [
        makeSprint("A", ["C"]),
        makeSprint("B", ["A"]),
        makeSprint("C", ["B"]),
      ];
      const result = analyzeCriticalPath(sprints);
      expect(result.hasCycle).toBe(true);
      expect(result.path).toEqual([]);
      expect(result.totalWeight).toBe(0);
      expect(result.cycleMembers).toHaveLength(3);
    });

    it("works with the production-like sprint structure (20 sprints)", () => {
      const sprints = [
        makeSprint("S1", [], 14, 12),
        makeSprint("S2", ["S1"], 10, 0),
        makeSprint("S3", ["S1"], 8, 4),
        makeSprint("S4", ["S3"], 6, 0),
        makeSprint("S5", ["S3"], 5, 0),
        makeSprint("S6", ["S1", "S5"], 7, 0),
        makeSprint("S7", ["S4", "S5"], 4, 0),
        makeSprint("S8", ["S1"], 8, 0),
        makeSprint("S9", ["S8"], 6, 0),
        makeSprint("S10", ["S8"], 5, 0),
        makeSprint("S11", [], 4, 0),
        makeSprint("S12", [], 3, 0),
        makeSprint("S13", ["S1"], 5, 0),
        makeSprint("S14", ["S12"], 4, 0),
        makeSprint("ST1", [], 52, 41),
        makeSprint("ST2", ["ST1"], 15, 0),
        makeSprint("ST3", ["ST1"], 10, 0),
        makeSprint("ST4", ["ST2", "ST3"], 8, 0),
        makeSprint("SA1", [], 6, 0),
        makeSprint("SA2", ["SA1"], 4, 0),
      ];
      const result = analyzeCriticalPath(sprints);
      expect(result.hasCycle).toBe(false);
      expect(result.topologicalOrder).toHaveLength(20);
      expect(result.path.length).toBeGreaterThanOrEqual(3);
      expect(result.bottlenecks[0].dependentCount).toBeGreaterThanOrEqual(2);
    });
  });
});
