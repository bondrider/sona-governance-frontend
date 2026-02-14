/**
 * useSprintData — Central hook for all sprint data from the database.
 * 
 * Replaces all imports from "@/lib/sprints" with a single tRPC-powered hook.
 * All components should use this hook instead of importing the static sprints array.
 * 
 * The hook provides:
 * - sprints: Sprint[] — the full array of sprints with merged task statuses
 * - metrics: SprintMetrics — pre-computed aggregate metrics
 * - Helper functions: getSprintsByHorizon, getSprintsByProductLine, etc.
 * - Loading/error states for proper UI handling
 */

import { trpc } from "@/lib/trpc";
import { useMemo } from "react";
import type { Sprint, SprintHorizon, ProductLine, SprintMetrics } from "@shared/sprintTypes";

export type { Sprint, SprintHorizon, ProductLine, SprintMetrics };
export type { TaskStatus, Task } from "@shared/sprintTypes";

export function useSprintData() {
  const { data, isLoading, error, refetch } = trpc.sprintData.getAll.useQuery(undefined, {
    staleTime: 30_000, // 30s — fresh enough for a dashboard
    refetchInterval: 60_000, // Auto-refresh every 60s
  });

  const sprints = data?.sprints ?? [];
  const metrics = data?.metrics ?? null;
  const isFallback = data?.isFallback ?? false;

  // Helper functions that mirror the old sprints.ts exports
  const helpers = useMemo(() => ({
    getSprintsByHorizon: (horizon: SprintHorizon, productLine?: ProductLine): Sprint[] =>
      sprints.filter(s => s.horizon === horizon && (!productLine || s.productLine === productLine)),

    getSprintsByProductLine: (productLine: ProductLine): Sprint[] =>
      sprints.filter(s => s.productLine === productLine),

    getSprintDependencies: (sprintId: string): Sprint[] => {
      const sprint = sprints.find(s => s.id === sprintId);
      if (!sprint?.dependencies) return [];
      return sprints.filter(s => sprint.dependencies!.includes(s.id));
    },

    getCriticalPath: (): Sprint[] =>
      sprints.filter(s => s.priority === 'critical'),

    getTotalMetrics: (productLine?: ProductLine) => {
      const filtered = productLine ? sprints.filter(s => s.productLine === productLine) : sprints;
      const totalTasks = filtered.reduce((acc, s) => acc + s.tasks.length, 0);
      const completedTasks = filtered.reduce((acc, s) => acc + s.tasks.filter(t => t.status === 'completed').length, 0);
      const newTasks = filtered.reduce((acc, s) => acc + s.tasks.filter(t => t.source).length, 0);
      const blockedTasks = filtered.reduce((acc, s) => acc + s.tasks.filter(t => t.status === 'blocked').length, 0);
      return {
        totalSprints: filtered.length,
        totalTasks,
        completedTasks,
        newTasks,
        blockedTasks,
        overallProgress: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
        horizonBreakdown: {
          stabilization: sprints.filter(s => s.horizon === 'stabilization' && (!productLine || s.productLine === productLine)).length,
          consolidation: sprints.filter(s => s.horizon === 'consolidation' && (!productLine || s.productLine === productLine)).length,
          evolution: sprints.filter(s => s.horizon === 'evolution' && (!productLine || s.productLine === productLine)).length,
        },
        productLineBreakdown: {
          'sona-music': sprints.filter(s => s.productLine === 'sona-music').length,
          'sona-tracker': sprints.filter(s => s.productLine === 'sona-tracker').length,
        },
      };
    },
  }), [sprints]);

  return {
    sprints,
    metrics,
    isFallback,
    isLoading,
    error,
    refetch,
    ...helpers,
  };
}
