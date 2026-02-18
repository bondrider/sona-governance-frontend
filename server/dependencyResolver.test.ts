import { describe, it, expect } from "vitest";
import {
  detectBlockedChains,
  detectPriorityInversions,
  detectStaleDependencies,
  findBlockedChainPaths,
  resolveDependencies,
  type DependencyConflict,
} from "./dependencyResolver";
import { buildAdjacencyList, type SprintNode } from "./criticalPath";

function makeSprint(
  id: string,
  deps: string[] = [],
  status = "planned",
  progress = 0,
  priority = "medium"
): SprintNode & { priority: string } {
  return {
    id,
    name: `Sprint ${id}`,
    status,
    progress,
    taskCount: 10,
    completedCount: Math.round((progress / 100) * 10),
    dependencies: deps,
    priority,
  };
}

describe("ST1-T9: Cross-Action Dependency Resolver", () => {
  describe("detectBlockedChains", () => {
    it("detects active sprint blocked by incomplete dependency", () => {
      const sprints = [
        makeSprint("S1", [], "active", 50),
        makeSprint("S2", ["S1"], "active", 20),
      ];
      const adj = buildAdjacencyList(sprints);
      const conflicts = detectBlockedChains(sprints, adj);

      expect(conflicts.length).toBe(1);
      expect(conflicts[0].type).toBe("blocked_chain");
      expect(conflicts[0].severity).toBe("critical");
      expect(conflicts[0].sourceSprintId).toBe("S2");
      expect(conflicts[0].targetSprintId).toBe("S1");
    });

    it("does not flag completed dependencies", () => {
      const sprints = [
        makeSprint("S1", [], "completed", 100),
        makeSprint("S2", ["S1"], "active", 20),
      ];
      const adj = buildAdjacencyList(sprints);
      const conflicts = detectBlockedChains(sprints, adj);

      expect(conflicts.length).toBe(0);
    });

    it("detects orphan dependency", () => {
      const sprints = [
        makeSprint("S1", ["NONEXISTENT"], "planned", 0),
      ];
      const adj = buildAdjacencyList(sprints);
      const conflicts = detectBlockedChains(sprints, adj);

      const orphan = conflicts.find(c => c.type === "orphan_dependency");
      expect(orphan).toBeDefined();
      expect(orphan!.targetSprintId).toBe("NONEXISTENT");
    });

    it("planned sprint blocked by incomplete dep gets warning severity", () => {
      const sprints = [
        makeSprint("S1", [], "active", 50),
        makeSprint("S2", ["S1"], "planned", 0),
      ];
      const adj = buildAdjacencyList(sprints);
      const conflicts = detectBlockedChains(sprints, adj);

      const blocked = conflicts.find(c => c.type === "blocked_chain");
      expect(blocked).toBeDefined();
      expect(blocked!.severity).toBe("warning");
    });
  });

  describe("detectPriorityInversions", () => {
    it("detects high-priority sprint blocked by low-priority sprint", () => {
      const sprints = [
        makeSprint("S1", [], "active", 50, "low"),
        makeSprint("S2", ["S1"], "planned", 0, "critical"),
      ];
      const adj = buildAdjacencyList(sprints);
      const conflicts = detectPriorityInversions(sprints, adj);

      expect(conflicts.length).toBe(1);
      expect(conflicts[0].type).toBe("priority_inversion");
      expect(conflicts[0].sourceSprintId).toBe("S2");
    });

    it("does not flag same-priority dependencies", () => {
      const sprints = [
        makeSprint("S1", [], "active", 50, "high"),
        makeSprint("S2", ["S1"], "planned", 0, "high"),
      ];
      const adj = buildAdjacencyList(sprints);
      const conflicts = detectPriorityInversions(sprints, adj);

      expect(conflicts.length).toBe(0);
    });

    it("does not flag when dependency is completed", () => {
      const sprints = [
        makeSprint("S1", [], "completed", 100, "low"),
        makeSprint("S2", ["S1"], "planned", 0, "critical"),
      ];
      const adj = buildAdjacencyList(sprints);
      const conflicts = detectPriorityInversions(sprints, adj);

      expect(conflicts.length).toBe(0);
    });
  });

  describe("detectStaleDependencies", () => {
    it("detects planned sprint with all deps completed", () => {
      const sprints = [
        makeSprint("S1", [], "completed", 100),
        makeSprint("S2", [], "completed", 100),
        makeSprint("S3", ["S1", "S2"], "planned", 0),
      ];
      const adj = buildAdjacencyList(sprints);
      const conflicts = detectStaleDependencies(sprints, adj);

      expect(conflicts.length).toBe(1);
      expect(conflicts[0].type).toBe("stale_dependency");
      expect(conflicts[0].sourceSprintId).toBe("S3");
      expect(conflicts[0].severity).toBe("info");
    });

    it("does not flag active sprints", () => {
      const sprints = [
        makeSprint("S1", [], "completed", 100),
        makeSprint("S2", ["S1"], "active", 30),
      ];
      const adj = buildAdjacencyList(sprints);
      const conflicts = detectStaleDependencies(sprints, adj);

      expect(conflicts.length).toBe(0);
    });

    it("does not flag sprints with no dependencies", () => {
      const sprints = [
        makeSprint("S1", [], "planned", 0),
      ];
      const adj = buildAdjacencyList(sprints);
      const conflicts = detectStaleDependencies(sprints, adj);

      expect(conflicts.length).toBe(0);
    });
  });

  describe("findBlockedChainPaths", () => {
    it("finds chains of blocked sprints", () => {
      const sprints = [
        makeSprint("S1", [], "active", 50),
        makeSprint("S2", ["S1"], "planned", 0),
        makeSprint("S3", ["S1"], "planned", 0),
      ];
      const adj = buildAdjacencyList(sprints);
      const chains = findBlockedChainPaths(sprints, adj);

      expect(chains.length).toBe(1);
      expect(chains[0][0]).toBe("S1");
      expect(chains[0].length).toBeGreaterThanOrEqual(2);
    });
  });

  describe("resolveDependencies (integration)", () => {
    it("returns complete resolution for a healthy DAG", () => {
      const sprints = [
        makeSprint("S1", [], "completed", 100),
        makeSprint("S2", ["S1"], "active", 50),
        makeSprint("S3", ["S1"], "active", 30),
      ];
      const result = resolveDependencies(sprints);

      expect(result.totalDependencies).toBe(2);
      expect(result.resolvedDependencies).toBe(2);
      expect(result.healthScore).toBeGreaterThan(80);
    });

    it("detects circular dependencies", () => {
      const sprints = [
        makeSprint("A", ["C"]),
        makeSprint("B", ["A"]),
        makeSprint("C", ["B"]),
      ];
      const result = resolveDependencies(sprints);

      const circular = result.conflicts.filter(c => c.type === "circular_dependency");
      expect(circular.length).toBeGreaterThan(0);
      expect(result.healthScore).toBeLessThan(50);
    });

    it("works with production-like 20-sprint structure", () => {
      const sprints = [
        makeSprint("S1", [], "active", 86, "critical"),
        makeSprint("S2", ["S1"], "planned", 0, "high"),
        makeSprint("S3", ["S1"], "planned", 0, "high"),
        makeSprint("S4", ["S3"], "planned", 0, "medium"),
        makeSprint("S5", ["S3"], "planned", 0, "medium"),
        makeSprint("S6", ["S1", "S5"], "planned", 0, "medium"),
        makeSprint("S7", ["S4", "S5"], "planned", 0, "low"),
        makeSprint("S8", ["S1"], "planned", 0, "high"),
        makeSprint("S9", ["S8"], "planned", 0, "medium"),
        makeSprint("S10", ["S8"], "planned", 0, "medium"),
        makeSprint("S11", [], "planned", 0, "low"),
        makeSprint("S12", [], "planned", 0, "low"),
        makeSprint("S13", ["S1"], "planned", 0, "medium"),
        makeSprint("S14", ["S12"], "planned", 0, "low"),
        makeSprint("ST1", [], "active", 80, "critical"),
        makeSprint("ST2", ["ST1"], "planned", 0, "high"),
        makeSprint("ST3", ["ST1"], "planned", 0, "high"),
        makeSprint("ST4", ["ST2", "ST3"], "planned", 0, "medium"),
        makeSprint("SA1", [], "planned", 0, "medium"),
        makeSprint("SA2", ["SA1"], "planned", 0, "medium"),
      ];
      const result = resolveDependencies(sprints);

      expect(result.conflicts.length).toBeGreaterThan(0);
      expect(result.totalDependencies).toBeGreaterThan(10);
      expect(result.healthScore).toBeGreaterThanOrEqual(0);
      expect(result.healthScore).toBeLessThanOrEqual(100);
    });

    it("calculates health score correctly", () => {
      // All healthy — no conflicts
      const healthySprints = [
        makeSprint("S1", [], "completed", 100),
        makeSprint("S2", ["S1"], "completed", 100),
      ];
      const healthyResult = resolveDependencies(healthySprints);
      expect(healthyResult.healthScore).toBe(100);

      // Unhealthy — multiple critical conflicts
      const unhealthySprints = [
        makeSprint("S1", [], "active", 10),
        makeSprint("S2", ["S1"], "active", 20),
        makeSprint("S3", ["S1"], "active", 30),
        makeSprint("S4", ["S2", "S3"], "active", 5),
      ];
      const unhealthyResult = resolveDependencies(unhealthySprints);
      expect(unhealthyResult.healthScore).toBeLessThan(healthyResult.healthScore);
    });
  });
});
