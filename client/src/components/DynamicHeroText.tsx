import { Badge } from "@/components/ui/badge";
import { useSprintData } from "@/hooks/useSprintData";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown, Minus, Sparkles, RefreshCw } from "lucide-react";
import { useMemo } from "react";

/**
 * DynamicHeroText — Replaces the static hero subtitle with real-time data.
 *
 * Reads all sprint/task data from the database via sprintData.getAll
 * and computes dynamic counts + AI quality evaluation.
 *
 * Includes a 7-day sparkline visualization using daily_progress_log data
 * and a delta percentage vs. previous day.
 *
 * Neuroscience-inspired: Uses colour-coded progress indicators
 * to trigger dopamine reward signals on positive progress,
 * and urgency signals (red) on regression — leveraging the
 * brain's loss-aversion bias (Kahneman & Tversky, 1979).
 */

/** Inline SVG sparkline — 7 data points, 120x28px */
function Sparkline({ data, color }: { data: number[]; color: string }) {
  if (data.length < 2) return null;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const w = 120;
  const h = 28;
  const padding = 2;
  const innerH = h - padding * 2;
  const innerW = w - padding * 2;

  const points = data.map((v, i) => {
    const x = padding + (i / (data.length - 1)) * innerW;
    const y = padding + innerH - ((v - min) / range) * innerH;
    return `${x},${y}`;
  });

  const pathD = points.map((p, i) => (i === 0 ? `M${p}` : `L${p}`)).join(" ");

  // Fill area under the line
  const lastPoint = points[points.length - 1];
  const firstPoint = points[0];
  const fillD = `${pathD} L${padding + innerW},${h - padding} L${padding},${h - padding} Z`;

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="inline-block">
      {/* Gradient fill */}
      <defs>
        <linearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path d={fillD} fill="url(#sparkFill)" />
      <path d={pathD} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      {/* Dot on latest point */}
      {data.length > 0 && (() => {
        const lastX = padding + ((data.length - 1) / (data.length - 1)) * innerW;
        const lastY = padding + innerH - ((data[data.length - 1] - min) / range) * innerH;
        return <circle cx={lastX} cy={lastY} r="2.5" fill={color} />;
      })()}
    </svg>
  );
}

export function DynamicHeroText() {
  const { sprints } = useSprintData();
  const { data: latestSnapshot } = trpc.context.latest.useQuery();
  const { data: dailyHistory } = trpc.dailyProgress.history.useQuery({ limit: 7 });

  const metrics = useMemo(() => {
    const totalSprints = sprints.length;
    const allTasks = sprints.flatMap(s => s.tasks);
    const totalTasks = allTasks.length;
    const completedTasks = allTasks.filter(t => t.status === "completed").length;
    const inProgressTasks = allTasks.filter(t => t.status === "in-progress").length;
    const blockedTasks = allTasks.filter(t => t.status === "blocked").length;
    const overallProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    const horizons = new Set(sprints.map(s => s.horizon));

    // Compute delta from daily progress log (yesterday vs today)
    let progressDelta = 0;
    let previousProgress = 0;
    let deltaPercent = 0;
    if (dailyHistory && dailyHistory.length >= 2) {
      const today = dailyHistory[0];
      const yesterday = dailyHistory[1];
      const previousCompleted = yesterday.completedTasks ?? 0;
      previousProgress = yesterday.overallProgress ?? 0;
      progressDelta = completedTasks - previousCompleted;
      deltaPercent = overallProgress - previousProgress;
    } else if (latestSnapshot?.sprintStates) {
      const states = latestSnapshot.sprintStates as any[];
      if (Array.isArray(states)) {
        const previousCompleted = states.reduce((acc: number, s: any) => acc + (s.completedCount ?? 0), 0);
        progressDelta = completedTasks - previousCompleted;
      }
    }

    // Build sparkline data from daily history (oldest to newest)
    const sparklineData: number[] = [];
    if (dailyHistory && dailyHistory.length > 0) {
      // dailyHistory is newest-first, reverse for sparkline
      const reversed = [...dailyHistory].reverse();
      reversed.forEach(d => sparklineData.push(d.overallProgress ?? 0));
      // Ensure current progress is the last point
      if (sparklineData.length > 0) {
        sparklineData[sparklineData.length - 1] = overallProgress;
      }
    }

    // Quality evaluation
    let qualityColor: string;
    let qualityLabel: string;

    if (overallProgress >= 50) {
      qualityColor = "text-green-400 border-green-500/30";
      qualityLabel = "Excellent Progress";
    } else if (overallProgress >= 30) {
      qualityColor = "text-emerald-400 border-emerald-500/30";
      qualityLabel = "Good Momentum";
    } else if (overallProgress >= 15) {
      qualityColor = "text-amber-400 border-amber-500/30";
      qualityLabel = "Building Momentum";
    } else if (overallProgress >= 5) {
      qualityColor = "text-orange-400 border-orange-500/30";
      qualityLabel = "Early Stage";
    } else {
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
      deltaPercent,
      previousProgress,
      qualityColor,
      qualityLabel,
      sparklineData,
      hasSnapshot: !!(dailyHistory && dailyHistory.length >= 2) || !!latestSnapshot,
      hasDailyHistory: !!(dailyHistory && dailyHistory.length >= 2),
    };
  }, [sprints, latestSnapshot, dailyHistory]);

  // Sparkline colour based on trend
  const sparkColor = metrics.deltaPercent > 0
    ? "rgb(74, 222, 128)"   // green
    : metrics.deltaPercent < 0
    ? "rgb(248, 113, 113)"  // red
    : "rgb(0, 212, 212)";   // cyan (neutral)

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

        {/* Delta percentage */}
        {metrics.hasDailyHistory && (
          <Badge
            variant="outline"
            className={cn(
              "text-[10px] font-mono gap-1",
              metrics.deltaPercent > 0
                ? "border-green-500/30 text-green-400"
                : metrics.deltaPercent < 0
                ? "border-red-500/30 text-red-400"
                : "border-white/10 text-muted-foreground"
            )}
          >
            {metrics.deltaPercent > 0 ? "+" : ""}
            {metrics.deltaPercent}% vs yesterday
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

      {/* 7-day sparkline */}
      {metrics.sparklineData.length >= 2 && (
        <div className="flex items-center gap-3 pt-1">
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-mono">
            7-day trend
          </span>
          <Sparkline data={metrics.sparklineData} color={sparkColor} />
          <span className="text-[10px] font-mono text-muted-foreground">
            {metrics.sparklineData[0]}% → {metrics.sparklineData[metrics.sparklineData.length - 1]}%
          </span>
        </div>
      )}
    </div>
  );
}
