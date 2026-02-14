import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Activity, ArrowLeft, GitCompare, Loader2, TrendingUp, TrendingDown, Minus,
  AlertTriangle, CheckCircle2, XCircle, ArrowRight, Camera, ChevronDown, ChevronUp,
  BarChart3, Target, Shield, Zap
} from "lucide-react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useState, useMemo } from "react";
import { toast } from "sonner";
import { useSprintData } from "@/hooks/useSprintData";

type DiffChange = 'improvement' | 'regression' | 'added' | 'removed';
const CHANGE_COLORS: Record<DiffChange | string, { text: string; bg: string; icon: typeof TrendingUp }> = {
  improvement: { text: 'text-green-400', bg: 'bg-green-500/10', icon: TrendingUp },
  regression: { text: 'text-red-400', bg: 'bg-red-500/10', icon: TrendingDown },
  added: { text: 'text-blue-400', bg: 'bg-blue-500/10', icon: Zap },
  removed: { text: 'text-gray-400', bg: 'bg-gray-500/10', icon: XCircle },
  resolved: { text: 'text-green-400', bg: 'bg-green-500/10', icon: CheckCircle2 },
  new_gap: { text: 'text-red-400', bg: 'bg-red-500/10', icon: AlertTriangle },
  changed: { text: 'text-amber-400', bg: 'bg-amber-500/10', icon: Minus },
};

function DeltaBadge({ value, suffix = '' }: { value: number; suffix?: string }) {
  if (value === 0) return <span className="text-gray-400 font-mono text-xs">0{suffix}</span>;
  return (
    <span className={`font-mono text-xs font-bold ${value > 0 ? 'text-green-400' : 'text-red-400'}`}>
      {value > 0 ? '+' : ''}{value}{suffix}
    </span>
  );
}

function ProgressBar({ value, color = 'from-primary to-purple-500' }: { value: number; color?: string }) {
  return (
    <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
      <div className={`h-full bg-gradient-to-r ${color} rounded-full transition-all`} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

export default function VersionCompare() {
  const { sprints } = useSprintData();
  const [versionA, setVersionA] = useState('');
  const [versionB, setVersionB] = useState('');
  const [showCapture, setShowCapture] = useState(false);
  const [captureTag, setCaptureTag] = useState('');
  const [captureLabel, setCaptureLabel] = useState('');
  const [expandedSection, setExpandedSection] = useState<string | null>('kpis');

  const utils = trpc.useUtils();
  const { data: snapshots = [] } = trpc.versionSnapshots.list.useQuery();
  const { data: versions = [] } = trpc.versions.list.useQuery();

  const compareQuery = trpc.versionSnapshots.compare.useQuery(
    { versionA, versionB },
    { enabled: !!versionA && !!versionB && versionA !== versionB }
  );

  const saveMut = trpc.versionSnapshots.save.useMutation({
    onSuccess: () => {
      utils.versionSnapshots.list.invalidate();
      setShowCapture(false);
      setCaptureTag('');
      setCaptureLabel('');
      toast.success('Snapshot captured!');
    },
    onError: () => toast.error('Failed to capture snapshot'),
  });

  // Build current roadmap snapshot from SSoT
  const captureCurrentSnapshot = () => {
    if (!captureTag.trim()) { toast.error('Version tag is required'); return; }

    const sprintStates = sprints.map(s => ({
      sprintId: s.id,
      name: s.name,
      progress: s.progress,
      taskCount: s.tasks.length,
      completedCount: s.tasks.filter(t => t.status === 'completed').length,
      blockedCount: s.tasks.filter(t => t.status === 'blocked').length,
      status: s.status,
      horizon: s.horizon,
      priority: s.priority,
    }));

    const taskStates = sprints.flatMap(s =>
      s.tasks.map(t => ({ taskId: t.id, sprintId: s.id, status: t.status, title: t.title }))
    );

    const allGaps = sprints.flatMap(s => s.gapsResolved);
    const uniqueGaps = Array.from(new Set(allGaps));
    const gapStates = uniqueGaps.map(gapId => ({
      gapId,
      status: 'open' as const, // simplified — in a full system, check resolution status
    }));

    const totalTasks = taskStates.length;
    const completedTasks = taskStates.filter(t => t.status === 'completed').length;
    const blockedTasks = taskStates.filter(t => t.status === 'blocked').length;
    const overallProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    saveMut.mutate({
      versionTag: captureTag,
      label: captureLabel || undefined,
      sprintStates,
      taskStates,
      gapStates,
      kpis: {
        totalTasks,
        completedTasks,
        blockedTasks,
        overallProgress,
        healthScore: Math.round(overallProgress * 0.7 + (1 - blockedTasks / Math.max(1, totalTasks)) * 30),
      },
    });
  };

  const diff = compareQuery.data?.diff;
  const snapshotAInfo = compareQuery.data?.snapshotA;
  const snapshotBInfo = compareQuery.data?.snapshotB;

  const snapshotTags = useMemo(() => snapshots.map(s => s.versionTag), [snapshots]);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground selection:bg-primary/20">
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/versions"><Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary"><ArrowLeft className="w-4 h-4 mr-2" />Versions</Button></Link>
            <Separator orientation="vertical" className="h-6" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center shadow-[0_0_15px_var(--primary)]"><Activity className="w-5 h-5 text-white" /></div>
              <span className="font-display font-bold text-xl tracking-tight">SONA <span className="text-primary">COMPARE</span></span>
              <Badge variant="outline" className="ml-2 font-mono text-[10px] border-amber-500/30 text-amber-400">Side-by-Side</Badge>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => setShowCapture(true)} className="border-green-500/30 text-green-400 hover:bg-green-500/10">
            <Camera className="w-4 h-4 mr-2" />Capture Snapshot
          </Button>
        </div>
      </header>

      <main className="flex-1 container py-8 space-y-6">
        {/* Capture Snapshot Form */}
        {showCapture && (
          <div className="glass-panel rounded-xl p-6 space-y-4 border border-green-500/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-green-400" />
                <h3 className="text-lg font-bold text-green-400">Capture Current Roadmap Snapshot</h3>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setShowCapture(false)}><XCircle className="w-4 h-4" /></Button>
            </div>
            <p className="text-sm text-muted-foreground">
              Captura o estado actual do roadmap (sprints, tasks, gaps, KPIs) para comparação futura.
              Cada snapshot é imutável e associado a uma version tag.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground uppercase tracking-wider">Version Tag *</label>
                <input value={captureTag} onChange={e => setCaptureTag(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground" placeholder="e.g. v0.1.0, v0.1.2" />
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground uppercase tracking-wider">Label (optional)</label>
                <input value={captureLabel} onChange={e => setCaptureLabel(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground" placeholder="e.g. Pre-Sprint S2 kickoff" />
              </div>
            </div>
            <Button onClick={captureCurrentSnapshot} disabled={saveMut.isPending || !captureTag.trim()} className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500">
              {saveMut.isPending ? <><Loader2 className="w-4 h-4 animate-spin mr-2" />Capturing...</> : <><Camera className="w-4 h-4 mr-2" />Capture Snapshot</>}
            </Button>
          </div>
        )}

        {/* Version Selector */}
        <div className="glass-panel rounded-xl p-6 space-y-4">
          <h3 className="text-lg font-bold text-foreground flex items-center gap-2"><GitCompare className="w-5 h-5 text-primary" />Compare Versions</h3>
          {snapshotTags.length < 2 ? (
            <div className="text-center py-8 text-muted-foreground space-y-2">
              <Camera className="w-10 h-10 mx-auto opacity-50" />
              <p>Precisas de pelo menos 2 snapshots para comparar.</p>
              <p className="text-xs">Usa o botão "Capture Snapshot" para guardar o estado actual do roadmap.</p>
              <p className="text-xs text-primary">Snapshots existentes: {snapshotTags.length}</p>
            </div>
          ) : (
            <div className="flex items-center gap-4 flex-wrap">
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground uppercase tracking-wider">Version A (base)</label>
                <select value={versionA} onChange={e => setVersionA(e.target.value)} className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground min-w-[160px]">
                  <option value="">Select...</option>
                  {snapshotTags.map(tag => <option key={tag} value={tag}>{tag}</option>)}
                </select>
              </div>
              <ArrowRight className="w-5 h-5 text-muted-foreground mt-5" />
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground uppercase tracking-wider">Version B (target)</label>
                <select value={versionB} onChange={e => setVersionB(e.target.value)} className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground min-w-[160px]">
                  <option value="">Select...</option>
                  {snapshotTags.filter(t => t !== versionA).map(tag => <option key={tag} value={tag}>{tag}</option>)}
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Loading */}
        {compareQuery.isLoading && (
          <div className="flex items-center justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        )}

        {/* Error */}
        {compareQuery.data?.error && (
          <div className="glass-panel rounded-xl p-6 border border-red-500/20 text-center">
            <AlertTriangle className="w-8 h-8 text-red-400 mx-auto mb-2" />
            <p className="text-red-400">{compareQuery.data.error}</p>
          </div>
        )}

        {/* Comparison Results */}
        {diff && snapshotAInfo && snapshotBInfo && (
          <div className="space-y-4">
            {/* Summary Header */}
            <div className="glass-panel rounded-xl p-6 border border-primary/20">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-foreground">Comparison Summary</h3>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-mono text-primary">{snapshotAInfo.versionTag}</span>
                  <ArrowRight className="w-3 h-3" />
                  <span className="font-mono text-primary">{snapshotBInfo.versionTag}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
                {[
                  { label: 'Progress', value: diff.summary.progressDelta, suffix: '%', icon: TrendingUp },
                  { label: 'Improvements', value: diff.summary.totalImprovements, suffix: '', icon: CheckCircle2 },
                  { label: 'Regressions', value: -diff.summary.totalRegressions, suffix: '', icon: AlertTriangle },
                  { label: 'New Tasks', value: diff.summary.totalNewTasks, suffix: '', icon: Zap },
                  { label: 'Removed', value: -diff.summary.totalRemovedTasks, suffix: '', icon: XCircle },
                  { label: 'Gaps Resolved', value: diff.summary.totalResolvedGaps, suffix: '', icon: Shield },
                  { label: 'New Gaps', value: -diff.summary.totalNewGaps, suffix: '', icon: AlertTriangle },
                ].map((stat, i) => (
                  <div key={i} className="bg-white/5 rounded-lg p-3 text-center">
                    <stat.icon className={`w-4 h-4 mx-auto mb-1 ${stat.value > 0 ? 'text-green-400' : stat.value < 0 ? 'text-red-400' : 'text-gray-400'}`} />
                    <DeltaBadge value={stat.value} suffix={stat.suffix} />
                    <div className="text-[10px] text-muted-foreground mt-1 uppercase tracking-wider">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* KPI Comparison */}
            <div className="glass-panel rounded-xl overflow-hidden">
              <button
                onClick={() => setExpandedSection(expandedSection === 'kpis' ? null : 'kpis')}
                className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-primary" />
                  <span className="font-bold text-foreground">KPI Comparison</span>
                </div>
                {expandedSection === 'kpis' ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
              </button>
              {expandedSection === 'kpis' && (
                <div className="px-4 pb-4">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-xs text-muted-foreground uppercase tracking-wider border-b border-white/5">
                        <th className="text-left py-2 px-2">KPI</th>
                        <th className="text-center py-2 px-2 font-mono text-primary">{snapshotAInfo.versionTag}</th>
                        <th className="text-center py-2 px-2 font-mono text-primary">{snapshotBInfo.versionTag}</th>
                        <th className="text-center py-2 px-2">Delta</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(diff.kpiDiff).map(([key, val]: [string, any]) => (
                        <tr key={key} className="border-b border-white/5">
                          <td className="py-2 px-2 text-foreground capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</td>
                          <td className="py-2 px-2 text-center font-mono">{val.a}{key.includes('rogress') || key.includes('core') ? '%' : ''}</td>
                          <td className="py-2 px-2 text-center font-mono">{val.b}{key.includes('rogress') || key.includes('core') ? '%' : ''}</td>
                          <td className="py-2 px-2 text-center"><DeltaBadge value={val.delta} suffix={key.includes('rogress') || key.includes('core') ? '%' : ''} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Sprint Progress Comparison (Side-by-Side) */}
            <div className="glass-panel rounded-xl overflow-hidden">
              <button
                onClick={() => setExpandedSection(expandedSection === 'sprints' ? null : 'sprints')}
                className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Target className="w-5 h-5 text-amber-400" />
                  <span className="font-bold text-foreground">Sprint Progress</span>
                  <Badge variant="outline" className="text-[10px] border-white/10">{diff.sprintDiffs.length} sprints</Badge>
                </div>
                {expandedSection === 'sprints' ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
              </button>
              {expandedSection === 'sprints' && (
                <div className="px-4 pb-4 space-y-3">
                  {diff.sprintDiffs.map((sd: any) => (
                    <div key={sd.sprintId} className="bg-white/5 rounded-lg p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-primary font-bold">{sd.sprintId}</span>
                          <span className="text-sm text-foreground">{sd.name}</span>
                        </div>
                        <DeltaBadge value={sd.delta} suffix="%" />
                      </div>
                      {/* Side-by-side progress bars */}
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span className="font-mono">{snapshotAInfo.versionTag}</span>
                            <span>{sd.progressA}%</span>
                          </div>
                          <ProgressBar value={sd.progressA} color="from-gray-500 to-gray-400" />
                          <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                            <Badge variant="outline" className="text-[10px]">{sd.statusA}</Badge>
                            <span>{sd.taskCountA} tasks</span>
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span className="font-mono">{snapshotBInfo.versionTag}</span>
                            <span>{sd.progressB}%</span>
                          </div>
                          <ProgressBar value={sd.progressB} color={sd.delta > 0 ? 'from-green-500 to-emerald-500' : sd.delta < 0 ? 'from-red-500 to-orange-500' : 'from-primary to-purple-500'} />
                          <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                            <Badge variant="outline" className="text-[10px]">{sd.statusB}</Badge>
                            <span>{sd.taskCountB} tasks</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Task Changes */}
            {diff.taskDiffs.length > 0 && (
              <div className="glass-panel rounded-xl overflow-hidden">
                <button
                  onClick={() => setExpandedSection(expandedSection === 'tasks' ? null : 'tasks')}
                  className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Zap className="w-5 h-5 text-cyan-400" />
                    <span className="font-bold text-foreground">Task Changes</span>
                    <Badge variant="outline" className="text-[10px] border-white/10">{diff.taskDiffs.length} changes</Badge>
                  </div>
                  {expandedSection === 'tasks' ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                </button>
                {expandedSection === 'tasks' && (
                  <div className="px-4 pb-4">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-xs text-muted-foreground uppercase tracking-wider border-b border-white/5">
                          <th className="text-left py-2 px-2">Task</th>
                          <th className="text-left py-2 px-2">Sprint</th>
                          <th className="text-center py-2 px-2">{snapshotAInfo.versionTag}</th>
                          <th className="text-center py-2 px-2">{snapshotBInfo.versionTag}</th>
                          <th className="text-center py-2 px-2">Change</th>
                        </tr>
                      </thead>
                      <tbody>
                        {diff.taskDiffs.map((td: any, i: number) => {
                          const changeStyle = CHANGE_COLORS[td.change] || CHANGE_COLORS.changed;
                          const ChangeIcon = changeStyle.icon;
                          return (
                            <tr key={i} className="border-b border-white/5">
                              <td className="py-2 px-2 font-mono text-xs">{td.taskId}</td>
                              <td className="py-2 px-2 font-mono text-xs text-primary">{td.sprintId}</td>
                              <td className="py-2 px-2 text-center"><Badge variant="outline" className="text-[10px]">{td.statusA}</Badge></td>
                              <td className="py-2 px-2 text-center"><Badge variant="outline" className="text-[10px]">{td.statusB}</Badge></td>
                              <td className="py-2 px-2 text-center">
                                <span className={`flex items-center justify-center gap-1 text-xs ${changeStyle.text}`}>
                                  <ChangeIcon className="w-3 h-3" />{td.change}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Gap Changes */}
            {diff.gapDiffs.length > 0 && (
              <div className="glass-panel rounded-xl overflow-hidden">
                <button
                  onClick={() => setExpandedSection(expandedSection === 'gaps' ? null : 'gaps')}
                  className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Shield className="w-5 h-5 text-green-400" />
                    <span className="font-bold text-foreground">Gap Changes</span>
                    <Badge variant="outline" className="text-[10px] border-white/10">{diff.gapDiffs.length} changes</Badge>
                  </div>
                  {expandedSection === 'gaps' ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                </button>
                {expandedSection === 'gaps' && (
                  <div className="px-4 pb-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {diff.gapDiffs.map((gd: any, i: number) => {
                        const changeStyle = CHANGE_COLORS[gd.change] || CHANGE_COLORS.changed;
                        const ChangeIcon = changeStyle.icon;
                        return (
                          <div key={i} className={`p-3 rounded-lg border ${changeStyle.text} ${changeStyle.bg} border-white/10`}>
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-xs font-bold">{gd.gapId}</span>
                              <span className={`flex items-center gap-1 text-xs ${changeStyle.text}`}>
                                <ChangeIcon className="w-3 h-3" />{gd.change}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 mt-1 text-[10px] text-muted-foreground">
                              <span>{gd.statusA}</span>
                              <ArrowRight className="w-3 h-3" />
                              <span>{gd.statusB}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Existing Snapshots */}
        {snapshots.length > 0 && (
          <div className="glass-panel rounded-xl p-6 space-y-3">
            <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider">Captured Snapshots ({snapshots.length})</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {snapshots.map(s => (
                <div key={s.id} className="bg-white/5 rounded-lg p-3 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-primary font-bold text-sm">{s.versionTag}</span>
                    <span className="text-[10px] text-muted-foreground">{new Date(s.createdAt).toLocaleDateString()}</span>
                  </div>
                  {s.label && <p className="text-xs text-muted-foreground">{s.label}</p>}
                  <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                    <span>{(s.kpis as any)?.totalTasks ?? '?'} tasks</span>
                    <span>{(s.kpis as any)?.overallProgress ?? '?'}% progress</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-white/5 py-6 mt-8 bg-black/20">
        <div className="container text-center text-sm text-muted-foreground">
          <p>SONA Collective &copy; 2026. Powered by Manus AI (AEGIS-1).</p>
        </div>
      </footer>
    </div>
  );
}
