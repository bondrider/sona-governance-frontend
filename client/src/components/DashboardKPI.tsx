import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useSprintData } from "@/hooks/useSprintData";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import {
  Activity, AlertTriangle, BarChart3, CheckCircle2,
  FileText, Layers, ListTodo,
  Package, Rocket, TrendingDown, TrendingUp, Zap, Brain, Database
} from "lucide-react";
import { useMemo } from "react";

/** Tooltip content for each KPI — non-tech + tech + dynamic reading */
interface KPITooltipData {
  nonTech: string;
  tech: string;
  dynamicReading: string;
  status: 'good' | 'warning' | 'critical' | 'neutral';
}

interface KPICardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  trendLabel?: string;
  color?: string;
  tooltip?: KPITooltipData;
}

function KPICard({ title, value, subtitle, icon, trend, trendLabel, color = 'text-primary', tooltip }: KPICardProps) {
  const statusColors = {
    good: 'border-emerald-500/60 !bg-[#0a1f1a] shadow-lg shadow-emerald-900/30',
    warning: 'border-amber-500/60 !bg-[#1a1708] shadow-lg shadow-amber-900/30',
    critical: 'border-red-500/60 !bg-[#1a0a0a] shadow-lg shadow-red-900/30',
    neutral: 'border-border/60 !bg-[#0d1117] shadow-lg shadow-black/40',
  };

  const card = (
    <div className="glass-panel rounded-lg p-4 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground uppercase tracking-wider">{title}</span>
        <div className={cn("w-8 h-8 rounded-md flex items-center justify-center cursor-help", color === 'text-primary' ? 'bg-primary/10' : 'bg-white/5')}>
          {icon}
        </div>
      </div>
      <div className={cn("text-2xl font-mono font-bold", color)}>{value}</div>
      <div className="flex items-center gap-2">
        {trend && (
          <span className={cn("flex items-center gap-0.5 text-xs",
            trend === 'up' ? 'text-green-400' : trend === 'down' ? 'text-red-400' : 'text-muted-foreground'
          )}>
            {trend === 'up' ? <TrendingUp className="w-3 h-3" /> : trend === 'down' ? <TrendingDown className="w-3 h-3" /> : null}
            {trendLabel}
          </span>
        )}
        {subtitle && <span className="text-xs text-muted-foreground">{subtitle}</span>}
      </div>
    </div>
  );

  if (!tooltip) return card;

  return (
    <Tooltip delayDuration={200}>
      <TooltipTrigger asChild>
        {card}
      </TooltipTrigger>
      <TooltipContent side="bottom" className={cn("max-w-[340px] p-4 space-y-3 text-sm border-2 backdrop-blur-none", statusColors[tooltip.status])} style={{ backgroundColor: tooltip.status === 'good' ? '#0a1f1a' : tooltip.status === 'warning' ? '#1a1708' : tooltip.status === 'critical' ? '#1a0a0a' : '#0d1117', opacity: 1 }}>
        <div>
          <p className="font-semibold text-white mb-1 text-[15px]">What does this mean?</p>
          <p className="text-gray-300 leading-relaxed text-[14px]">{tooltip.nonTech}</p>
        </div>
        <div className="border-t border-border/30 pt-2">
          <p className="font-semibold text-white mb-1 text-[15px]">Technical Detail</p>
          <p className="text-gray-400 leading-relaxed font-mono text-[13px]">{tooltip.tech}</p>
        </div>
        <div className="border-t border-border/30 pt-2">
          <p className="font-semibold text-white mb-1 text-[15px]">Current Reading</p>
          <p className={cn("leading-relaxed font-medium",
            tooltip.status === 'good' ? 'text-emerald-400' :
            tooltip.status === 'warning' ? 'text-amber-400' :
            tooltip.status === 'critical' ? 'text-red-400' : 'text-muted-foreground'
          )}>{tooltip.dynamicReading}</p>
        </div>
      </TooltipContent>
    </Tooltip>
  );
}

export function DashboardKPI() {
  const { sprints, metrics: serverMetrics, isLoading } = useSprintData();

  // Compute dynamic metrics from DB-driven sprint data
  const dynamic = useMemo(() => {
    const allTasks = sprints.flatMap(s =>
      s.tasks.map(t => ({
        ...t,
        sprintId: s.id,
        horizon: s.horizon,
      }))
    );

    const totalTasks = allTasks.length;
    const completedTasks = allTasks.filter(t => t.status === 'completed').length;
    const blockedTasks = allTasks.filter(t => t.status === 'blocked').length;
    const inProgressTasks = allTasks.filter(t => t.status === 'in-progress').length;
    const taskProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const horizonMetrics = (['stabilization', 'consolidation', 'evolution'] as const).map(horizon => {
      const tasks = allTasks.filter(t => t.horizon === horizon);
      const completed = tasks.filter(t => t.status === 'completed').length;
      const total = tasks.length;
      return { horizon, completed, total, pct: total > 0 ? Math.round((completed / total) * 100) : 0 };
    });

    // Sprint completion: a sprint is "done" only when ALL its tasks are completed
    const completedSprints = sprints.filter(s => {
      if (s.tasks.length === 0) return false;
      return s.tasks.every(t => t.status === 'completed');
    }).length;
    const totalSprints = sprints.length;
    const sprintProgress = totalSprints > 0 ? Math.round((completedSprints / totalSprints) * 100) : 0;

    const criticalSprints = sprints.filter(s => s.priority === 'critical').length;
    const highSprints = sprints.filter(s => s.priority === 'high').length;

    return {
      totalTasks, completedTasks, blockedTasks, inProgressTasks,
      taskProgress, sprintProgress, horizonMetrics, completedSprints,
      criticalSprints, highSprints,
      totalSprints,
    };
  }, [sprints]);

  // Fetch bucket list data
  const { data: bucketItems } = trpc.bucketList.list.useQuery({ status: undefined });
  const { data: versions } = trpc.versions.list.useQuery();
  const { data: documents } = trpc.documents.list.useQuery({ status: undefined });
  const { data: latestSnapshot } = trpc.context.latest.useQuery();

  const bucketMetrics = useMemo(() => {
    if (!bucketItems) return { total: 0, pending: 0, accepted: 0, stale: 0 };
    const total = bucketItems.length;
    const pending = bucketItems.filter((b: any) => b.status === 'new' || b.status === 'under-review').length;
    const accepted = bucketItems.filter((b: any) => b.status === 'accepted' || b.status === 'promoted').length;
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const stale = bucketItems.filter((b: any) => b.status === 'new' && new Date(b.createdAt) < sevenDaysAgo).length;
    return { total, pending, accepted, stale };
  }, [bucketItems]);

  const versionMetrics = useMemo(() => {
    if (!versions) return { total: 0, released: 0, inProgress: 0, planned: 0 };
    const total = versions.length;
    const released = versions.filter((v: any) => v.status === 'released').length;
    const inProgress = versions.filter((v: any) => v.status === 'in-progress').length;
    const planned = versions.filter((v: any) => v.status === 'planned').length;
    return { total, released, inProgress, planned };
  }, [versions]);

  const docMetrics = useMemo(() => {
    if (!documents) return { total: 0, current: 0, archived: 0 };
    const total = documents.length;
    const current = documents.filter((d: any) => d.status === 'current').length;
    const archived = documents.filter((d: any) => d.status === 'archived').length;
    return { total, current, archived };
  }, [documents]);

  // ============================================================
  // HEALTH SCORE CALCULATION — weighted composite metric
  // ============================================================
  const healthScore = useMemo(() => {
    if (sprints.length === 0) return null;

    // Weight factors (total = 100)
    const W_TASK_COMPLETION = 30;   // Task completion rate
    const W_BLOCKED = 15;           // Blocked tasks penalty
    const W_STABILIZATION = 20;     // Stabilization horizon progress (critical path)
    const W_SPRINT_PROGRESS = 15;   // Sprint-level completion
    const W_SCOPE_CONTROL = 10;     // Scope expansion control (new vs original tasks)
    const W_DOCS = 10;              // Documentation health

    // 1. Task completion rate (0-100)
    const taskCompletionScore = dynamic.totalTasks > 0
      ? (dynamic.completedTasks / dynamic.totalTasks) * 100
      : 0;

    // 2. Blocked tasks penalty (100 = no blocked, 0 = >10% blocked)
    const blockedRatio = dynamic.totalTasks > 0 ? dynamic.blockedTasks / dynamic.totalTasks : 0;
    const blockedScore = Math.max(0, 100 - (blockedRatio * 1000)); // 10% blocked = 0 score

    // 3. Stabilization progress (critical path — must be done first)
    const stabHorizon = dynamic.horizonMetrics.find(h => h.horizon === 'stabilization');
    const stabilizationScore = stabHorizon ? stabHorizon.pct : 0;

    // 4. Sprint progress
    const sprintScore = dynamic.sprintProgress;

    // 5. Scope control: ratio of original tasks to total (more original = better control)
    const allTasks = sprints.flatMap(s => s.tasks);
    const originalTasks = allTasks.filter(t => !t.source).length;
    const scopeRatio = dynamic.totalTasks > 0 ? originalTasks / dynamic.totalTasks : 1;
    const scopeScore = scopeRatio * 100; // 100% original = perfect scope control

    // 6. Documentation health
    const docScore = docMetrics.total > 0
      ? (docMetrics.current / docMetrics.total) * 100
      : 50; // neutral if no docs

    // Weighted composite
    const raw = (
      (taskCompletionScore * W_TASK_COMPLETION) +
      (blockedScore * W_BLOCKED) +
      (stabilizationScore * W_STABILIZATION) +
      (sprintScore * W_SPRINT_PROGRESS) +
      (scopeScore * W_SCOPE_CONTROL) +
      (docScore * W_DOCS)
    ) / 100;

    return Math.round(Math.max(0, Math.min(100, raw)));
  }, [sprints, dynamic, docMetrics]);

  // ============================================================
  // TOOLTIP DATA — non-tech + tech + dynamic reading per KPI
  // ============================================================
  const tooltips = useMemo((): Record<string, KPITooltipData> => {
    const taskPct = dynamic.taskProgress;
    const blockedCount = dynamic.blockedTasks;
    const critCount = dynamic.criticalSprints + dynamic.highSprints;

    return {
      sprintProgress: {
        nonTech: 'Shows how many complete sprints (work packages) are finished. A sprint is only "done" when every single task inside it is completed.',
        tech: `completedSprints / totalSprints = ${dynamic.completedSprints}/${dynamic.totalSprints}. Sprint status derived from tasks_dynamic.status aggregation per sprintId.`,
        dynamicReading: dynamic.completedSprints > 0
          ? `${dynamic.completedSprints} sprint(s) fully completed. ${dynamic.totalSprints - dynamic.completedSprints} remaining.`
          : 'No sprints fully completed yet. Focus on closing all tasks in the active sprint first.',
        status: dynamic.sprintProgress >= 25 ? 'good' : dynamic.sprintProgress > 0 ? 'warning' : 'neutral',
      },
      tasksDone: {
        nonTech: 'Tracks individual task completion across all sprints. Each task represents a concrete deliverable — code, document, or configuration change.',
        tech: `COUNT(status='completed') / COUNT(*) from tasks_dynamic. In-progress: ${dynamic.inProgressTasks}. Blocked: ${blockedCount}. Pending: ${dynamic.totalTasks - dynamic.completedTasks - dynamic.inProgressTasks - blockedCount}.`,
        dynamicReading: taskPct >= 50
          ? `Strong progress at ${taskPct}%. ${dynamic.totalTasks - dynamic.completedTasks} tasks remaining.`
          : taskPct >= 25
          ? `Moderate progress at ${taskPct}%. Prioritize stabilization horizon tasks.`
          : `Early stage at ${taskPct}%. ${dynamic.inProgressTasks} tasks actively being worked on.`,
        status: taskPct >= 50 ? 'good' : taskPct >= 25 ? 'warning' : 'neutral',
      },
      blockedTasks: {
        nonTech: 'Tasks that cannot proceed due to dependencies, missing resources, or external blockers. Zero blocked tasks means the development pipeline is flowing freely.',
        tech: `COUNT(status='blocked') from tasks_dynamic. Blocked ratio: ${dynamic.totalTasks > 0 ? ((blockedCount / dynamic.totalTasks) * 100).toFixed(1) : 0}%. Threshold: >5% triggers alert.`,
        dynamicReading: blockedCount === 0
          ? 'All clear — no blocked tasks. Development pipeline is unobstructed.'
          : blockedCount <= 3
          ? `${blockedCount} task(s) blocked. Review dependencies and unblock promptly.`
          : `${blockedCount} blocked tasks — this is impacting velocity. Immediate intervention needed.`,
        status: blockedCount === 0 ? 'good' : blockedCount <= 3 ? 'warning' : 'critical',
      },
      criticalPriority: {
        nonTech: 'Count of sprints marked as Critical or High priority. These represent the most important work packages that must be completed to maintain project integrity.',
        tech: `COUNT(priority IN ('critical','high')) from sprints_dynamic. Critical: ${dynamic.criticalSprints}, High: ${dynamic.highSprints}. These sprints should be scheduled before medium/low.`,
        dynamicReading: critCount <= 5
          ? `${critCount} high-priority sprints — manageable workload.`
          : critCount <= 10
          ? `${critCount} high-priority sprints — significant commitment. Ensure resources are allocated.`
          : `${critCount} high-priority sprints — heavy load. Consider re-prioritizing or splitting sprints.`,
        status: critCount <= 5 ? 'good' : critCount <= 10 ? 'warning' : 'critical',
      },
      bucketList: {
        nonTech: 'The Bucket List collects ideas, suggestions, and improvements from both humans and AI agents. Items are triaged, prioritized, and promoted to objectives when approved.',
        tech: `Total items in bucket_list table. Statuses: new, under-review, accepted, promoted, rejected. Stale = new items older than 7 days without triage.`,
        dynamicReading: bucketMetrics.stale > 0
          ? `${bucketMetrics.stale} stale item(s) need triage. ${bucketMetrics.accepted} accepted and ready for promotion.`
          : `Healthy — all items triaged. ${bucketMetrics.accepted} accepted, ${bucketMetrics.pending} pending review.`,
        status: bucketMetrics.stale > 0 ? 'warning' : 'good',
      },
      versions: {
        nonTech: 'Tracks all version releases and planned milestones. Each version groups objectives, features, and dependencies into a coherent release package.',
        tech: `Total entries in versions table. Statuses: planned, in-progress, released. Active = in-progress versions currently being developed.`,
        dynamicReading: `${versionMetrics.released} released, ${versionMetrics.inProgress} actively in development, ${versionMetrics.planned} planned.`,
        status: versionMetrics.inProgress > 0 ? 'good' : 'neutral',
      },
      documents: {
        nonTech: 'The document library stores all project documentation — RFCs, architecture decisions, audit reports, and technical specifications. Current documents are actively referenced.',
        tech: `Total entries in documents table. Statuses: current (active reference), archived (historical). Archived docs should be reviewed periodically for relevance.`,
        dynamicReading: docMetrics.archived > 0
          ? `${docMetrics.current} current docs, ${docMetrics.archived} archived. Review archived docs for potential updates.`
          : `${docMetrics.current} current documents. All documentation is up to date.`,
        status: docMetrics.current > 10 ? 'good' : docMetrics.current > 0 ? 'neutral' : 'warning',
      },
      healthScore: {
        nonTech: 'A composite score reflecting overall project health. Combines task completion, blocked tasks, stabilization progress, sprint completion, scope control, and documentation quality.',
        tech: `Weighted formula: TaskCompletion(30%) + BlockedPenalty(15%) + StabilizationProgress(20%) + SprintProgress(15%) + ScopeControl(10%) + DocHealth(10%). Range: 0-100.`,
        dynamicReading: healthScore !== null
          ? healthScore >= 70
            ? `Score: ${healthScore}% — Project is in good health. Continue current trajectory.`
            : healthScore >= 40
            ? `Score: ${healthScore}% — Fair condition. Focus on completing stabilization tasks and reducing blocked items.`
            : `Score: ${healthScore}% — At risk. Immediate attention needed on blocked tasks and critical path items.`
          : 'Score not yet calculated. Waiting for sufficient data.',
        status: healthScore !== null ? (healthScore >= 70 ? 'good' : healthScore >= 40 ? 'warning' : 'critical') : 'neutral',
      },
    };
  }, [dynamic, bucketMetrics, versionMetrics, docMetrics, healthScore]);

  return (
    <TooltipProvider>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-display font-bold flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-primary" />
            Aggregated KPIs
          </h2>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-[10px] font-mono border-emerald-500/30 text-emerald-400 gap-1">
              <Database className="w-3 h-3" />
              100% DB
            </Badge>
            <Badge variant="outline" className="text-[10px] font-mono border-primary/30 text-primary">
              LIVE
            </Badge>
          </div>
        </div>

        {/* Row 1: Sprint Execution */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <KPICard
            title="Sprint Progress"
            value={`${dynamic.sprintProgress}%`}
            icon={<Activity className="w-4 h-4 text-primary" />}
            trend={dynamic.completedSprints > 0 ? 'up' : 'neutral'}
            trendLabel={`${dynamic.completedSprints}/${dynamic.totalSprints} sprints done`}
            color="text-primary"
            tooltip={tooltips.sprintProgress}
          />
          <KPICard
            title="Tasks Done"
            value={`${dynamic.completedTasks}/${dynamic.totalTasks}`}
            icon={<CheckCircle2 className="w-4 h-4 text-green-400" />}
            trend={dynamic.taskProgress > 10 ? 'up' : 'neutral'}
            trendLabel={`${dynamic.taskProgress}% complete`}
            subtitle={`${dynamic.inProgressTasks} in progress`}
            color="text-green-400"
            tooltip={tooltips.tasksDone}
          />
          <KPICard
            title="Blocked Tasks"
            value={dynamic.blockedTasks}
            icon={<AlertTriangle className="w-4 h-4 text-red-400" />}
            trend={dynamic.blockedTasks > 3 ? 'down' : 'neutral'}
            trendLabel={dynamic.blockedTasks > 0 ? 'Needs attention' : 'Clear'}
            color={dynamic.blockedTasks > 0 ? "text-red-400" : "text-green-400"}
            tooltip={tooltips.blockedTasks}
          />
          <KPICard
            title="Critical Priority"
            value={dynamic.criticalSprints + dynamic.highSprints}
            icon={<Zap className="w-4 h-4 text-amber-400" />}
            subtitle={`${dynamic.criticalSprints} critical, ${dynamic.highSprints} high`}
            color="text-amber-400"
            tooltip={tooltips.criticalPriority}
          />
        </div>

        {/* Row 2: Ecosystem Health */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <KPICard
            title="Bucket List"
            value={bucketMetrics.total}
            icon={<ListTodo className="w-4 h-4 text-cyan-400" />}
            subtitle={`${bucketMetrics.pending} pending, ${bucketMetrics.accepted} accepted`}
            trend={bucketMetrics.stale > 0 ? 'down' : 'neutral'}
            trendLabel={bucketMetrics.stale > 0 ? `${bucketMetrics.stale} stale` : 'Healthy'}
            color="text-cyan-400"
            tooltip={tooltips.bucketList}
          />
          <KPICard
            title="Versions"
            value={versionMetrics.total}
            icon={<Package className="w-4 h-4 text-purple-400" />}
            subtitle={`${versionMetrics.released} released, ${versionMetrics.inProgress} active`}
            color="text-purple-400"
            tooltip={tooltips.versions}
          />
          <KPICard
            title="Documents"
            value={docMetrics.total}
            icon={<FileText className="w-4 h-4 text-blue-400" />}
            subtitle={`${docMetrics.current} current, ${docMetrics.archived} archived`}
            color="text-blue-400"
            tooltip={tooltips.documents}
          />
          <KPICard
            title="Health Score"
            value={healthScore !== null ? `${healthScore}%` : '—'}
            icon={<Brain className="w-4 h-4 text-emerald-400" />}
            trend={healthScore !== null ? (healthScore >= 70 ? 'up' : healthScore >= 40 ? 'neutral' : 'down') : undefined}
            trendLabel={healthScore !== null ? (healthScore >= 70 ? 'Good' : healthScore >= 40 ? 'Fair' : 'At risk') : 'Calculating...'}
            color={healthScore !== null ? (healthScore >= 70 ? 'text-emerald-400' : healthScore >= 40 ? 'text-amber-400' : 'text-red-400') : 'text-muted-foreground'}
            tooltip={tooltips.healthScore}
          />
        </div>

        {/* Row 3: Horizon Progress Bars */}
        <div className="glass-panel rounded-lg p-4 space-y-3">
          <h3 className="text-xs text-muted-foreground uppercase tracking-wider">Horizon Progress</h3>
          {[
            { name: 'Stabilization', horizon: 'stabilization' as const, color: 'bg-red-500', textColor: 'text-red-400', icon: <Zap className="w-3.5 h-3.5" /> },
            { name: 'Consolidation', horizon: 'consolidation' as const, color: 'bg-amber-500', textColor: 'text-amber-400', icon: <Layers className="w-3.5 h-3.5" /> },
            { name: 'Evolution', horizon: 'evolution' as const, color: 'bg-emerald-500', textColor: 'text-emerald-400', icon: <Rocket className="w-3.5 h-3.5" /> },
          ].map(h => {
            const horizonData = dynamic.horizonMetrics.find(hm => hm.horizon === h.horizon);
            const completed = horizonData?.completed ?? 0;
            const total = horizonData?.total ?? 0;
            const pct = horizonData?.pct ?? 0;
            return (
              <div key={h.horizon} className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className={cn("text-xs font-bold flex items-center gap-1.5", h.textColor)}>
                    {h.icon}
                    {h.name}
                  </span>
                  <span className="text-xs font-mono text-muted-foreground">{completed}/{total} ({pct}%)</span>
                </div>
                <div className="h-1.5 bg-muted/30 rounded-full overflow-hidden">
                  <div className={cn("h-full rounded-full transition-all", h.color)} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </TooltipProvider>
  );
}
