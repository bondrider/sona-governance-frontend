import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { sprints, getTotalMetrics } from "@/lib/sprints";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import {
  Activity, AlertTriangle, BarChart3, CheckCircle2,
  Clock, FileText, Layers, ListTodo, Loader2,
  Package, Rocket, Target, TrendingDown, TrendingUp, Zap, Brain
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

export function DashboardKPI() {
  const metrics = useMemo(() => getTotalMetrics(), []);

  // Fetch bucket list data
  const { data: bucketItems } = trpc.bucketList.list.useQuery({ status: undefined });
  // Fetch versions data
  const { data: versions } = trpc.versions.list.useQuery();
  // Fetch documents data
  const { data: documents } = trpc.documents.list.useQuery({ status: undefined });
  // Fetch latest context snapshot
  const { data: latestSnapshot } = trpc.context.latest.useQuery();

  // Compute sprint metrics
  const sprintMetrics = useMemo(() => {
    const completed = sprints.filter(s => s.status === 'completed').length;
    const active = sprints.filter(s => s.status === 'active').length;
    const blocked = sprints.flatMap(s => s.tasks).filter(t => t.status === 'blocked').length;
    const completedTasks = sprints.flatMap(s => s.tasks).filter(t => t.status === 'completed').length;
    const totalTasks = sprints.flatMap(s => s.tasks).length;
    const criticalSprints = sprints.filter(s => s.priority === 'critical').length;
    const highSprints = sprints.filter(s => s.priority === 'high').length;
    return { completed, active, blocked, completedTasks, totalTasks, criticalSprints, highSprints };
  }, []);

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
        <Badge variant="outline" className="text-[10px] font-mono border-primary/30 text-primary">
          LIVE
        </Badge>
      </div>

      {/* Row 1: Sprint Execution */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KPICard
          title="Sprint Progress"
          value={`${metrics.overallProgress}%`}
          icon={<Activity className="w-4 h-4 text-primary" />}
          trend={metrics.overallProgress > 10 ? 'up' : 'neutral'}
          trendLabel={`${sprintMetrics.completed}/${metrics.totalSprints} done`}
          color="text-primary"
        />
        <KPICard
          title="Tasks Done"
          value={`${sprintMetrics.completedTasks}/${sprintMetrics.totalTasks}`}
          icon={<CheckCircle2 className="w-4 h-4 text-green-400" />}
          subtitle={`${Math.round((sprintMetrics.completedTasks / sprintMetrics.totalTasks) * 100)}% completion`}
          color="text-green-400"
        />
        <KPICard
          title="Blocked Tasks"
          value={sprintMetrics.blocked}
          icon={<AlertTriangle className="w-4 h-4 text-red-400" />}
          trend={sprintMetrics.blocked > 3 ? 'down' : 'neutral'}
          trendLabel={sprintMetrics.blocked > 0 ? 'Needs attention' : 'Clear'}
          color={sprintMetrics.blocked > 0 ? "text-red-400" : "text-green-400"}
        />
        <KPICard
          title="Critical Priority"
          value={sprintMetrics.criticalSprints + sprintMetrics.highSprints}
          icon={<Zap className="w-4 h-4 text-amber-400" />}
          subtitle={`${sprintMetrics.criticalSprints} critical, ${sprintMetrics.highSprints} high`}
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

      {/* Row 3: Horizon Progress Bars */}
      <div className="glass-panel rounded-lg p-4 space-y-3">
        <h3 className="text-xs text-muted-foreground uppercase tracking-wider">Horizon Progress</h3>
        {[
          { name: 'Stabilization', horizon: 'stabilization' as const, color: 'bg-red-500', textColor: 'text-red-400', icon: <Zap className="w-3.5 h-3.5" /> },
          { name: 'Consolidation', horizon: 'consolidation' as const, color: 'bg-amber-500', textColor: 'text-amber-400', icon: <Layers className="w-3.5 h-3.5" /> },
          { name: 'Evolution', horizon: 'evolution' as const, color: 'bg-emerald-500', textColor: 'text-emerald-400', icon: <Rocket className="w-3.5 h-3.5" /> },
        ].map(h => {
          const horizonSprints = sprints.filter(s => s.horizon === h.horizon);
          const tasks = horizonSprints.flatMap(s => s.tasks);
          const completed = tasks.filter(t => t.status === 'completed').length;
          const total = tasks.length;
          const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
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
