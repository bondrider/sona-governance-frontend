import { Badge } from "@/components/ui/badge";
import { sprints, type TaskStatus } from "@/lib/sprints";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown, Minus, Sparkles, RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";

/**
 * DynamicHeroText — Replaces the static hero subtitle with real-time data.
 *
 * Reads task_status_overrides from the database and computes:
 * - Dynamic sprint/task/horizon counts
 * - Progress delta since last daily cycle (midnight)
 * - AI quality evaluation badge
 *
 * Neuroscience-inspired: Uses colour-coded progress indicators
 * to trigger dopamine reward signals on positive progress,
 * and urgency signals (red) on regression — leveraging the
 * brain's loss-aversion bias (Kahneman & Tversky, 1979).
 */
export function DynamicHeroText() {
  const { data: overrides } = trpc.taskStatus.list.useQuery();
  const { data: latestSnapshot } = trpc.context.latest.useQuery();

  const metrics = useMemo(() => {
    // Build override map
    const overrideMap = new Map<string, TaskStatus>();
    if (overrides) {
      for (const o of overrides) {
        overrideMap.set(o.taskId, o.status as TaskStatus);
      }
    }

    // Compute effective statuses
    const allTasks = sprints.flatMap(s =>
      s.tasks.map(t => ({
        ...t,
        sprintId: s.id,
        horizon: s.horizon,
        effectiveStatus: overrideMap.get(t.id) ?? t.status,
      }))
    );

    const totalSprints = sprints.length;
    const totalTasks = allTasks.length;
    const completedTasks = allTasks.filter(t => t.effectiveStatus === "completed").length;
    const inProgressTasks = allTasks.filter(t => t.effectiveStatus === "in-progress").length;
    const blockedTasks = allTasks.filter(t => t.effectiveStatus === "blocked").length;
    const overallProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    // Horizon counts
    const horizons = new Set(sprints.map(s => s.horizon));

    // Compute delta from last snapshot (daily cycle proxy)
    let progressDelta = 0;
    let previousCompleted = 0;
    if (latestSnapshot?.sprintStates) {
      const states = latestSnapshot.sprintStates as any[];
      if (Array.isArray(states)) {
        previousCompleted = states.reduce((acc: number, s: any) => acc + (s.completedCount ?? 0), 0);
      }
      progressDelta = completedTasks - previousCompleted;
    }

    // Quality evaluation
    let qualityLevel: "excellent" | "good" | "fair" | "at-risk" | "critical";
    let qualityColor: string;
    let qualityLabel: string;

    if (overallProgress >= 50) {
      qualityLevel = "excellent";
      qualityColor = "text-green-400 border-green-500/30";
      qualityLabel = "Excellent Progress";
    } else if (overallProgress >= 30) {
      qualityLevel = "good";
      qualityColor = "text-emerald-400 border-emerald-500/30";
      qualityLabel = "Good Momentum";
    } else if (overallProgress >= 15) {
      qualityLevel = "fair";
      qualityColor = "text-amber-400 border-amber-500/30";
      qualityLabel = "Building Momentum";
    } else if (overallProgress >= 5) {
      qualityLevel = "at-risk";
      qualityColor = "text-orange-400 border-orange-500/30";
      qualityLabel = "Early Stage";
    } else {
      qualityLevel = "critical";
      qualityColor = "text-red-400 border-red-500/30";
      qualityLabel = "Initializing";
    }

    return {
      totalSprints,
      totalTasks,
      completedTasks,
      inProgressTasks,
      blockedTasks,
      overallProgress,
      horizonCount: horizons.size,
      progressDelta,
      previousCompleted,
      qualityLevel,
      qualityColor,
      qualityLabel,
      hasSnapshot: !!latestSnapshot,
      overrideCount: overrideMap.size,
    };
  }, [overrides, latestSnapshot]);

  return (
    <div className="space-y-2">
      {/* Dynamic subtitle */}
      <p className="text-sm sm:text-base lg:text-lg text-muted-foreground max-w-2xl">
        Live tracking of{" "}
        <span className="text-primary font-semibold">{metrics.totalSprints} strategic sprints</span>{" "}
        across{" "}
        <span className="text-purple-400 font-semibold">{metrics.horizonCount} horizons</span>{" "}
        —{" "}
        <span className="text-cyan-400 font-semibold">{metrics.totalTasks} tasks</span>{" "}
        to restore and evolve the SONA Collective.
      </p>

      {/* Progress evaluation row */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Quality badge */}
        <Badge
          variant="outline"
          className={cn("text-[10px] font-mono gap-1", metrics.qualityColor)}
        >
          <Sparkles className="w-3 h-3" />
          {metrics.qualityLabel}
        </Badge>

        {/* Overall progress */}
        <Badge
          variant="outline"
          className="text-[10px] font-mono border-primary/30 text-primary gap-1"
        >
          {metrics.overallProgress}% complete
        </Badge>

        {/* Delta since last cycle */}
        {metrics.hasSnapshot && (
          <Badge
            variant="outline"
            className={cn(
              "text-[10px] font-mono gap-1",
              metrics.progressDelta > 0
                ? "border-green-500/30 text-green-400"
                : metrics.progressDelta < 0
                ? "border-red-500/30 text-red-400"
                : "border-white/10 text-muted-foreground"
            )}
          >
            {metrics.progressDelta > 0 ? (
              <TrendingUp className="w-3 h-3" />
            ) : metrics.progressDelta < 0 ? (
              <TrendingDown className="w-3 h-3" />
            ) : (
              <Minus className="w-3 h-3" />
            )}
            {metrics.progressDelta > 0 ? "+" : ""}
            {metrics.progressDelta} tasks since last cycle
          </Badge>
        )}

        {/* In-progress indicator */}
        {metrics.inProgressTasks > 0 && (
          <Badge
            variant="outline"
            className="text-[10px] font-mono border-blue-500/30 text-blue-400 gap-1"
          >
            <RefreshCw className="w-3 h-3" />
            {metrics.inProgressTasks} in progress
          </Badge>
        )}

        {/* Blocked warning */}
        {metrics.blockedTasks > 0 && (
          <Badge
            variant="outline"
            className="text-[10px] font-mono border-red-500/30 text-red-400 gap-1"
          >
            {metrics.blockedTasks} blocked
          </Badge>
        )}
      </div>
    </div>
  );
}
