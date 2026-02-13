import { Badge } from "@/components/ui/badge";
import { sprints, getTotalMetrics, type TaskStatus } from "@/lib/sprints";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import {
  Activity, AlertTriangle, BarChart3, CheckCircle2,
  FileText, Layers, ListTodo,
  Package, Rocket, TrendingDown, TrendingUp, Zap, Brain, Database
} from "lucide-react";
import { useMemo } from "react";

interface KPICardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  trendLabel?: string;
  color?: string;
}

function KPICard({ title, value, subtitle, icon, trend, trendLabel, color = 'text-primary' }: KPICardProps) {
  return (
    <div className="glass-panel rounded-lg p-4 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground uppercase tracking-wider">{title}</span>
        <div className={cn("w-8 h-8 rounded-md flex items-center justify-center", color === 'text-primary' ? 'bg-primary/10' : 'bg-white/5')}>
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
}

/**
 * Merges static SSOT sprint data with DB task status overrides
 * to produce real-time, dynamic KPI metrics.
 */
function useDynamicMetrics() {
  const { data: overrides } = trpc.taskStatus.list.useQuery();

  return useMemo(() => {
    // Build override map: taskId → overridden status
    const overrideMap = new Map<string, TaskStatus>();
    if (overrides) {
      for (const o of overrides) {
        overrideMap.set(o.taskId, o.status as TaskStatus);
      }
    }

    // Compute effective task statuses by merging static + DB overrides
    const allTasks = sprints.flatMap(s =>
      s.tasks.map(t => ({
        ...t,
        sprintId: s.id,
        horizon: s.horizon,
        effectiveStatus: overrideMap.get(t.id) ?? t.status,
      }))
    );

    const totalTasks = allTasks.length;
    const completedTasks = allTasks.filter(t => t.effectiveStatus === 'completed').length;
    const blockedTasks = allTasks.filter(t => t.effectiveStatus === 'blocked').length;
    const inProgressTasks = allTasks.filter(t => t.effectiveStatus === 'in-progress').length;
    const pendingTasks = allTasks.filter(t => t.effectiveStatus === 'pending').length;

    const overallProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    // Horizon-level metrics
    const horizonMetrics = (['stabilization', 'consolidation', 'evolution'] as const).map(horizon => {
      const tasks = allTasks.filter(t => t.horizon === horizon);
      const completed = tasks.filter(t => t.effectiveStatus === 'completed').length;
      const total = tasks.length;
      return { horizon, completed, total, pct: total > 0 ? Math.round((completed / total) * 100) : 0 };
    });

    // Sprint completion: a sprint is "done" if all its tasks are completed
    const completedSprints = sprints.filter(s => {
      if (s.tasks.length === 0) return false;
      return s.tasks.every(t => (overrideMap.get(t.id) ?? t.status) === 'completed');
    }).length;

    const criticalSprints = sprints.filter(s => s.priority === 'critical').length;
    const highSprints = sprints.filter(s => s.priority === 'high').length;

    const hasOverrides = overrideMap.size > 0;

    return {
      totalTasks, completedTasks, blockedTasks, inProgressTasks, pendingTasks,
      overallProgress, horizonMetrics, completedSprints,
      criticalSprints, highSprints, hasOverrides, overrideCount: overrideMap.size,
    };
  }, [overrides]);
}

export function DashboardKPI() {
  const metrics = useMemo(() => getTotalMetrics(), []);
  const dynamic = useDynamicMetrics();

  // Fetch bucket list data
  const { data: bucketItems } = trpc.bucketList.list.useQuery({ status: undefined });
  // Fetch versions data
  const { data: versions } = trpc.versions.list.useQuery();
  // Fetch documents data
  const { data: documents } = trpc.documents.list.useQuery({ status: undefined });
  // Fetch latest context snapshot
  const { data: latestSnapshot } = trpc.context.latest.useQuery();

  // Compute bucket list metrics
  const bucketMetrics = useMemo(() => {
    if (!bucketItems) return { total: 0, pending: 0, accepted: 0, stale: 0 };
    const total = bucketItems.length;
    const pending = bucketItems.filter((b: any) => b.status === 'new' || b.status === 'under-review').length;
    const accepted = bucketItems.filter((b: any) => b.status === 'accepted' || b.status === 'promoted').length;
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const stale = bucketItems.filter((b: any) => b.status === 'new' && new Date(b.createdAt) < sevenDaysAgo).length;
    return { total, pending, accepted, stale };
  }, [bucketItems]);

  // Compute version metrics
  const versionMetrics = useMemo(() => {
    if (!versions) return { total: 0, released: 0, inProgress: 0, planned: 0 };
    const total = versions.length;
    const released = versions.filter((v: any) => v.status === 'released').length;
    const inProgress = versions.filter((v: any) => v.status === 'in-progress').length;
    const planned = versions.filter((v: any) => v.status === 'planned').length;
    return { total, released, inProgress, planned };
  }, [versions]);

  // Compute document metrics
  const docMetrics = useMemo(() => {
    if (!documents) return { total: 0, current: 0, archived: 0 };
    const total = documents.length;
    const current = documents.filter((d: any) => d.status === 'current').length;
    const archived = documents.filter((d: any) => d.status === 'archived').length;
    return { total, current, archived };
  }, [documents]);

  // Health score from latest snapshot
  const healthScore = latestSnapshot?.healthScore ?? null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-display font-bold flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-primary" />
          Aggregated KPIs
        </h2>
        <div className="flex items-center gap-2">
          {dynamic.hasOverrides && (
            <Badge variant="outline" className="text-[10px] font-mono border-emerald-500/30 text-emerald-400 gap-1">
              <Database className="w-3 h-3" />
              {dynamic.overrideCount} DB overrides
            </Badge>
          )}
          <Badge variant="outline" className="text-[10px] font-mono border-primary/30 text-primary">
            LIVE
          </Badge>
        </div>
      </div>

      {/* Row 1: Sprint Execution (DYNAMIC — uses DB overrides) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KPICard
          title="Sprint Progress"
          value={`${dynamic.overallProgress}%`}
          icon={<Activity className="w-4 h-4 text-primary" />}
          trend={dynamic.overallProgress > 10 ? 'up' : 'neutral'}
          trendLabel={`${dynamic.completedSprints}/${metrics.totalSprints} sprints done`}
          color="text-primary"
        />
        <KPICard
          title="Tasks Done"
          value={`${dynamic.completedTasks}/${dynamic.totalTasks}`}
          icon={<CheckCircle2 className="w-4 h-4 text-green-400" />}
          subtitle={`${dynamic.inProgressTasks} in progress`}
          color="text-green-400"
        />
        <KPICard
          title="Blocked Tasks"
          value={dynamic.blockedTasks}
          icon={<AlertTriangle className="w-4 h-4 text-red-400" />}
          trend={dynamic.blockedTasks > 3 ? 'down' : 'neutral'}
          trendLabel={dynamic.blockedTasks > 0 ? 'Needs attention' : 'Clear'}
          color={dynamic.blockedTasks > 0 ? "text-red-400" : "text-green-400"}
        />
        <KPICard
          title="Critical Priority"
          value={dynamic.criticalSprints + dynamic.highSprints}
          icon={<Zap className="w-4 h-4 text-amber-400" />}
          subtitle={`${dynamic.criticalSprints} critical, ${dynamic.highSprints} high`}
          color="text-amber-400"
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
        />
        <KPICard
          title="Versions"
          value={versionMetrics.total}
          icon={<Package className="w-4 h-4 text-purple-400" />}
          subtitle={`${versionMetrics.released} released, ${versionMetrics.inProgress} active`}
          color="text-purple-400"
        />
        <KPICard
          title="Documents"
          value={docMetrics.total}
          icon={<FileText className="w-4 h-4 text-blue-400" />}
          subtitle={`${docMetrics.current} current, ${docMetrics.archived} archived`}
          color="text-blue-400"
        />
        <KPICard
          title="Health Score"
          value={healthScore !== null ? `${healthScore}%` : '—'}
          icon={<Brain className="w-4 h-4 text-emerald-400" />}
          trend={healthScore !== null ? (healthScore >= 70 ? 'up' : healthScore >= 40 ? 'neutral' : 'down') : undefined}
          trendLabel={healthScore !== null ? (healthScore >= 70 ? 'Good' : healthScore >= 40 ? 'Fair' : 'At risk') : 'No snapshot'}
          color={healthScore !== null ? (healthScore >= 70 ? 'text-emerald-400' : healthScore >= 40 ? 'text-amber-400' : 'text-red-400') : 'text-muted-foreground'}
        />
      </div>

      {/* Row 3: Horizon Progress Bars (DYNAMIC — uses DB overrides) */}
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
  );
}
