import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Activity, ArrowLeft, Loader2, Brain, Zap, Target, Shield, AlertTriangle,
  TrendingUp, TrendingDown, BarChart3, RefreshCw, ChevronDown, ChevronUp,
  ArrowRight, Gauge, Flame, Snowflake, Scale, Cpu, GitBranch, Clock
} from "lucide-react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useState, useMemo } from "react";
import { toast } from "sonner";
import { useSprintData } from "@/hooks/useSprintData";
import { Check, CheckCircle2, XCircle } from "lucide-react";

const RISK_COLORS: Record<string, { text: string; bg: string; border: string }> = {
  low: { text: 'text-green-400', bg: 'bg-green-500/10', border: 'border-green-500/30' },
  medium: { text: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30' },
  high: { text: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/30' },
  critical: { text: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/30' },
};

const IMPACT_ICONS: Record<string, typeof Zap> = {
  high: Zap, medium: Target, low: Shield,
};

const TYPE_LABELS: Record<string, { label: string; icon: typeof Zap; color: string }> = {
  move_task: { label: 'Move Task', icon: ArrowRight, color: 'text-blue-400' },
  split_sprint: { label: 'Split Sprint', icon: GitBranch, color: 'text-purple-400' },
  merge_tasks: { label: 'Merge Tasks', icon: Scale, color: 'text-cyan-400' },
  defer_sprint: { label: 'Defer Sprint', icon: Clock, color: 'text-amber-400' },
  add_capacity: { label: 'Add Capacity', icon: Cpu, color: 'text-green-400' },
  resequence: { label: 'Resequence', icon: RefreshCw, color: 'text-pink-400' },
};

function HeatmapBar({ current, suggested, riskLevel }: { current: number; suggested: number; riskLevel: string }) {
  const riskStyle = RISK_COLORS[riskLevel] || RISK_COLORS.medium;
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground w-16">Current</span>
        <div className="flex-1 h-3 bg-white/5 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              current > 80 ? 'bg-gradient-to-r from-red-500 to-orange-500' :
              current > 60 ? 'bg-gradient-to-r from-amber-500 to-yellow-500' :
              current > 30 ? 'bg-gradient-to-r from-primary to-purple-500' :
              'bg-gradient-to-r from-green-500 to-emerald-500'
            }`}
            style={{ width: `${Math.min(100, current)}%` }}
          />
        </div>
        <span className="text-xs font-mono w-10 text-right">{current}%</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground w-16">Suggested</span>
        <div className="flex-1 h-3 bg-white/5 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-primary/60 to-purple-500/60 rounded-full transition-all"
            style={{ width: `${Math.min(100, suggested)}%` }}
          />
        </div>
        <span className="text-xs font-mono w-10 text-right">{suggested}%</span>
      </div>
    </div>
  );
}

export default function SprintRebalancing() {
  const { sprints } = useSprintData();
  const [expandedSuggestion, setExpandedSuggestion] = useState<number | null>(null);
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showSuggestions, setShowSuggestions] = useState(true);

  const [appliedSuggestions, setAppliedSuggestions] = useState<Set<number>>(new Set());
  const [applyingAll, setApplyingAll] = useState(false);

  const rebalanceMut = trpc.aiRebalancing.analyze.useMutation({
    onSuccess: () => { toast.success('Rebalancing analysis complete!'); setAppliedSuggestions(new Set()); },
    onError: () => toast.error('Rebalancing analysis failed'),
  });

  const applyMut = trpc.applyRebalancing.applyChanges.useMutation({
    onSuccess: (data) => {
      toast.success(`Applied ${data.applied} suggestion(s)${data.failed > 0 ? `, ${data.failed} failed` : ''}`);
    },
    onError: () => toast.error('Failed to apply suggestions'),
  });

  const sprintData = useMemo(() => sprints.map(s => ({
    sprintId: s.id,
    name: s.name,
    horizon: s.horizon,
    priority: s.priority,
    status: s.status,
    progress: s.progress,
    taskCount: s.tasks.length,
    completedCount: s.tasks.filter(t => t.status === 'completed').length,
    blockedCount: s.tasks.filter(t => t.status === 'blocked').length,
    inProgressCount: s.tasks.filter(t => t.status === 'in-progress').length,
    pendingCount: s.tasks.filter(t => t.status === 'pending').length,
    dependencies: s.dependencies,
  })), []);

  const result = rebalanceMut.data;

  const totalTasks = sprintData.reduce((sum, s) => sum + s.taskCount, 0);
  const avgLoad = sprintData.length > 0 ? Math.round(totalTasks / sprintData.length) : 0;
  const maxLoad = Math.max(...sprintData.map(s => s.taskCount));
  const minLoad = Math.min(...sprintData.map(s => s.taskCount));

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground selection:bg-primary/20">
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/"><Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary"><ArrowLeft className="w-4 h-4 mr-2" />Dashboard</Button></Link>
            <Separator orientation="vertical" className="h-6" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center shadow-[0_0_15px_var(--primary)]"><Activity className="w-5 h-5 text-white" /></div>
              <span className="font-display font-bold text-xl tracking-tight">SONA <span className="text-primary">REBALANCER</span></span>
              <Badge variant="outline" className="ml-2 font-mono text-[10px] border-orange-500/30 text-orange-400">AI Engine</Badge>
            </div>
          </div>
          <Button
            onClick={() => rebalanceMut.mutate({ sprintData })}
            disabled={rebalanceMut.isPending}
            className="bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-500 hover:to-red-500 text-white"
          >
            {rebalanceMut.isPending ? <><Loader2 className="w-4 h-4 animate-spin mr-2" />Analyzing...</> : <><Brain className="w-4 h-4 mr-2" />Analyze & Rebalance</>}
          </Button>
        </div>
      </header>

      <main className="flex-1 container py-8 space-y-8">
        {/* ═══════════════════════════════════════════════════════ */}
        {/* CURRENT WORKLOAD OVERVIEW                              */}
        {/* ═══════════════════════════════════════════════════════ */}
        <section className="space-y-4">
          <h2 className="text-xl font-display font-bold flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-primary" />
            Current Workload Distribution
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="glass-panel p-4 rounded-lg text-center">
              <div className="text-3xl font-mono font-bold text-primary">{totalTasks}</div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Total Tasks</div>
            </div>
            <div className="glass-panel p-4 rounded-lg text-center">
              <div className="text-3xl font-mono font-bold text-purple-400">{sprints.length}</div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Sprints</div>
            </div>
            <div className="glass-panel p-4 rounded-lg text-center">
              <div className="text-3xl font-mono font-bold text-amber-400">{avgLoad}</div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Avg Tasks/Sprint</div>
            </div>
            <div className="glass-panel p-4 rounded-lg text-center">
              <div className="flex items-center justify-center gap-2">
                <span className="text-xl font-mono font-bold text-green-400">{minLoad}</span>
                <ArrowRight className="w-4 h-4 text-muted-foreground" />
                <span className="text-xl font-mono font-bold text-red-400">{maxLoad}</span>
              </div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Min → Max Load</div>
            </div>
          </div>

          {/* Sprint Load Bars */}
          <div className="glass-panel rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-muted-foreground">Task Distribution per Sprint</h3>
            <div className="space-y-2">
              {sprintData.map(s => {
                const loadPercent = maxLoad > 0 ? Math.round((s.taskCount / maxLoad) * 100) : 0;
                const isOverloaded = s.taskCount > avgLoad + 2;
                const isUnderloaded = s.taskCount < avgLoad - 2;
                return (
                  <div key={s.sprintId} className="flex items-center gap-3">
                    <span className="text-xs font-mono w-8 text-muted-foreground">{s.sprintId}</span>
                    <div className="flex-1 h-4 bg-white/5 rounded-full overflow-hidden relative">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isOverloaded ? 'bg-gradient-to-r from-red-500/80 to-orange-500/80' :
                          isUnderloaded ? 'bg-gradient-to-r from-blue-500/40 to-cyan-500/40' :
                          'bg-gradient-to-r from-primary/60 to-purple-500/60'
                        }`}
                        style={{ width: `${loadPercent}%` }}
                      />
                    </div>
                    <div className="flex items-center gap-1 w-20">
                      <span className="text-xs font-mono">{s.taskCount} tasks</span>
                      {isOverloaded && <Flame className="w-3 h-3 text-red-400" />}
                      {isUnderloaded && <Snowflake className="w-3 h-3 text-blue-400" />}
                    </div>
                    <Badge variant="outline" className={`text-[10px] ${
                      s.priority === 'critical' ? 'border-red-500/30 text-red-400' :
                      s.priority === 'high' ? 'border-orange-500/30 text-orange-400' :
                      'border-gray-500/30 text-gray-400'
                    }`}>{s.priority}</Badge>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════ */}
        {/* AI ANALYSIS RESULTS                                    */}
        {/* ═══════════════════════════════════════════════════════ */}
        {result && (
          <section className="space-y-6">
            {/* Overall Assessment */}
            <div className="glass-panel rounded-xl p-6 space-y-4 border border-primary/20">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Brain className="w-5 h-5 text-primary" />
                  <h2 className="text-xl font-display font-bold">AI Rebalancing Analysis</h2>
                </div>
                <Badge variant="outline" className="font-mono text-[10px] border-primary/30 text-primary">
                  {result.generatedAt ? new Date(result.generatedAt).toLocaleTimeString() : 'Just now'}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">{result.overallAssessment}</p>

              {/* Key Metrics */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white/5 rounded-lg p-3 text-center">
                  <Gauge className="w-5 h-5 mx-auto mb-1 text-primary" />
                  <div className="text-2xl font-mono font-bold text-primary">{result.entropyScore}</div>
                  <div className="text-[10px] text-muted-foreground uppercase">Entropy Score</div>
                  <div className="text-[10px] text-muted-foreground mt-1">
                    {result.entropyScore >= 70 ? 'Well distributed' : result.entropyScore >= 40 ? 'Moderate imbalance' : 'Severe imbalance'}
                  </div>
                </div>
                <div className="bg-white/5 rounded-lg p-3 text-center">
                  <AlertTriangle className="w-5 h-5 mx-auto mb-1 text-red-400" />
                  <div className="text-2xl font-mono font-bold text-red-400">{result.bottleneckSprints?.length || 0}</div>
                  <div className="text-[10px] text-muted-foreground uppercase">Bottlenecks</div>
                  {result.bottleneckSprints?.length > 0 && (
                    <div className="text-[10px] text-red-400 mt-1">{result.bottleneckSprints.join(', ')}</div>
                  )}
                </div>
                <div className="bg-white/5 rounded-lg p-3 text-center">
                  <Flame className="w-5 h-5 mx-auto mb-1 text-orange-400" />
                  <div className="text-2xl font-mono font-bold text-orange-400">{result.overloadedSprints?.length || 0}</div>
                  <div className="text-[10px] text-muted-foreground uppercase">Overloaded</div>
                  {result.overloadedSprints?.length > 0 && (
                    <div className="text-[10px] text-orange-400 mt-1">{result.overloadedSprints.join(', ')}</div>
                  )}
                </div>
                <div className="bg-white/5 rounded-lg p-3 text-center">
                  <Snowflake className="w-5 h-5 mx-auto mb-1 text-blue-400" />
                  <div className="text-2xl font-mono font-bold text-blue-400">{result.underloadedSprints?.length || 0}</div>
                  <div className="text-[10px] text-muted-foreground uppercase">Underloaded</div>
                  {result.underloadedSprints?.length > 0 && (
                    <div className="text-[10px] text-blue-400 mt-1">{result.underloadedSprints.join(', ')}</div>
                  )}
                </div>
              </div>

              {/* Velocity Projection */}
              {result.velocityProjection && (
                <div className="bg-gradient-to-r from-green-500/5 to-emerald-500/5 border border-green-500/20 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp className="w-4 h-4 text-green-400" />
                    <span className="text-sm font-bold text-green-400">Velocity Projection</span>
                  </div>
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div>
                      <div className="text-lg font-mono font-bold text-muted-foreground">{result.velocityProjection.currentVelocity}</div>
                      <div className="text-[10px] text-muted-foreground">Current Velocity</div>
                    </div>
                    <div>
                      <div className="text-lg font-mono font-bold text-green-400">{result.velocityProjection.projectedVelocity}</div>
                      <div className="text-[10px] text-muted-foreground">Projected Velocity</div>
                    </div>
                    <div>
                      <div className={`text-lg font-mono font-bold ${result.velocityProjection.improvementPercent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {result.velocityProjection.improvementPercent >= 0 ? '+' : ''}{result.velocityProjection.improvementPercent}%
                      </div>
                      <div className="text-[10px] text-muted-foreground">Improvement</div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Workload Heatmap */}
            {result.workloadHeatmap?.length > 0 && (
              <div className="glass-panel rounded-xl p-5 space-y-4">
                <button onClick={() => setShowHeatmap(!showHeatmap)} className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-amber-400" />
                    <h3 className="text-lg font-bold">Workload Heatmap</h3>
                    <Badge variant="outline" className="text-[10px] border-amber-500/30 text-amber-400">{result.workloadHeatmap.length} sprints</Badge>
                  </div>
                  {showHeatmap ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                </button>
                {showHeatmap && (
                  <div className="space-y-4">
                    {result.workloadHeatmap.map((entry: any) => {
                      const sprint = sprints.find(s => s.id === entry.sprintId);
                      const riskStyle = RISK_COLORS[entry.riskLevel] || RISK_COLORS.medium;
                      return (
                        <div key={entry.sprintId} className={`p-4 rounded-lg border ${riskStyle.border} ${riskStyle.bg} space-y-2`}>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-sm font-bold">{entry.sprintId}</span>
                              <span className="text-sm text-muted-foreground">{sprint?.name || 'Unknown'}</span>
                            </div>
                            <Badge variant="outline" className={`text-[10px] ${riskStyle.border} ${riskStyle.text}`}>
                              {entry.riskLevel} risk
                            </Badge>
                          </div>
                          <HeatmapBar current={entry.currentLoad} suggested={entry.suggestedLoad} riskLevel={entry.riskLevel} />
                          {entry.currentLoad !== entry.suggestedLoad && (
                            <div className="flex items-center gap-1 text-xs">
                              {entry.suggestedLoad < entry.currentLoad ? (
                                <><TrendingDown className="w-3 h-3 text-green-400" /><span className="text-green-400">Reduce load by {entry.currentLoad - entry.suggestedLoad}%</span></>
                              ) : (
                                <><TrendingUp className="w-3 h-3 text-blue-400" /><span className="text-blue-400">Increase load by {entry.suggestedLoad - entry.currentLoad}%</span></>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Rebalancing Suggestions */}
            {result.suggestions?.length > 0 && (
              <div className="glass-panel rounded-xl p-5 space-y-4">
                <button onClick={() => setShowSuggestions(!showSuggestions)} className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-2">
                    <Zap className="w-5 h-5 text-primary" />
                    <h3 className="text-lg font-bold">Rebalancing Suggestions</h3>
                    <Badge variant="outline" className="text-[10px] border-primary/30 text-primary">{result.suggestions.length} actions</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    {result.suggestions.filter((s: any) => s.type === 'move_task' && s.fromSprintId && s.toSprintId).length > 0 && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs border-green-500/30 text-green-400 hover:bg-green-500/10"
                        disabled={applyMut.isPending || applyingAll}
                        onClick={(e) => {
                          e.stopPropagation();
                          setApplyingAll(true);
                          const moveSuggestions = result.suggestions
                            .map((s: any, idx: number) => ({ ...s, idx }))
                            .filter((s: any) => s.type === 'move_task' && s.fromSprintId && s.toSprintId && !appliedSuggestions.has(s.idx));
                          if (moveSuggestions.length === 0) {
                            toast.info('All applicable suggestions already applied');
                            setApplyingAll(false);
                            return;
                          }
                          applyMut.mutate({
                            suggestions: moveSuggestions.map((s: any) => ({
                              taskId: `${s.fromSprintId}-T1`,
                              fromSprintId: s.fromSprintId,
                              toSprintId: s.toSprintId,
                              reason: s.rationale || s.description,
                            })),
                          }, {
                            onSuccess: () => {
                              const newApplied = new Set(Array.from(appliedSuggestions));
                              moveSuggestions.forEach((s: any) => newApplied.add(s.idx));
                              setAppliedSuggestions(newApplied);
                              setApplyingAll(false);
                            },
                            onError: () => setApplyingAll(false),
                          });
                        }}
                      >
                        {applyMut.isPending && applyingAll ? (
                          <><Loader2 className="w-3 h-3 animate-spin mr-1" />Applying...</>
                        ) : (
                          <><CheckCircle2 className="w-3 h-3 mr-1" />Apply All Moves</>
                        )}
                      </Button>
                    )}
                    {showSuggestions ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                  </div>
                </button>
                {showSuggestions && (
                  <div className="space-y-3">
                    {result.suggestions.map((suggestion: any, i: number) => {
                      const typeInfo = TYPE_LABELS[suggestion.type] || TYPE_LABELS.resequence;
                      const TypeIcon = typeInfo.icon;
                      const ImpactIcon = IMPACT_ICONS[suggestion.impact] || Target;
                      const driftColor = suggestion.driftRisk === 'none' ? 'text-green-400' : suggestion.driftRisk === 'low' ? 'text-yellow-400' : suggestion.driftRisk === 'medium' ? 'text-amber-400' : 'text-red-400';
                      const isExpanded = expandedSuggestion === i;

                      return (
                        <div key={i} className="border border-white/10 rounded-lg overflow-hidden hover:border-primary/20 transition-colors">
                          <button
                            onClick={() => setExpandedSuggestion(isExpanded ? null : i)}
                            className="w-full p-4 flex items-start justify-between gap-4 text-left"
                          >
                            <div className="flex-1 space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <Badge variant="outline" className={`text-[10px] ${typeInfo.color} border-current`}>
                                  <TypeIcon className="w-3 h-3 mr-1" />{typeInfo.label}
                                </Badge>
                                {suggestion.fromSprintId && suggestion.fromSprintId !== 'null' && (
                                  <span className="text-xs font-mono text-muted-foreground">
                                    {suggestion.fromSprintId}
                                    {suggestion.toSprintId && suggestion.toSprintId !== 'null' && (
                                      <> → {suggestion.toSprintId}</>
                                    )}
                                  </span>
                                )}
                                <Badge variant="outline" className={`text-[10px] ${
                                  suggestion.impact === 'high' ? 'border-red-500/30 text-red-400' :
                                  suggestion.impact === 'medium' ? 'border-amber-500/30 text-amber-400' :
                                  'border-green-500/30 text-green-400'
                                }`}>
                                  <ImpactIcon className="w-3 h-3 mr-1" />{suggestion.impact} impact
                                </Badge>
                              </div>
                              <p className="text-sm text-foreground">{suggestion.description}</p>
                            </div>
                            {isExpanded ? <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0" /> : <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />}
                          </button>
                          {isExpanded && (
                            <div className="px-4 pb-4 space-y-3 border-t border-white/5 pt-3">
                              <div className="bg-white/5 rounded-lg p-3 space-y-2">
                                <div className="text-xs font-bold text-primary">Rationale</div>
                                <p className="text-xs text-muted-foreground">{suggestion.rationale}</p>
                              </div>
                              <div className="bg-white/5 rounded-lg p-3 space-y-2">
                                <div className="text-xs font-bold text-purple-400">Scientific Basis</div>
                                <p className="text-xs text-muted-foreground">{suggestion.scientificBasis}</p>
                              </div>
                              <div className="flex items-center justify-between gap-4 text-xs flex-wrap">
                                <div className="flex items-center gap-4">
                                  <span className={driftColor}>Drift Risk: {suggestion.driftRisk}</span>
                                  <span className="text-muted-foreground">Effort: {suggestion.estimatedEffort}</span>
                                </div>
                                {suggestion.type === 'move_task' && suggestion.fromSprintId && suggestion.toSprintId && (
                                  appliedSuggestions.has(i) ? (
                                    <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                                      <CheckCircle2 className="w-3 h-3 mr-1" />Applied
                                    </Badge>
                                  ) : (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-7 text-xs border-primary/30 text-primary hover:bg-primary/10"
                                      disabled={applyMut.isPending}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        applyMut.mutate({
                                          suggestions: [{
                                            taskId: `${suggestion.fromSprintId}-T1`,
                                            fromSprintId: suggestion.fromSprintId,
                                            toSprintId: suggestion.toSprintId,
                                            reason: suggestion.rationale || suggestion.description,
                                          }],
                                        }, {
                                          onSuccess: () => {
                                            setAppliedSuggestions(prev => new Set([...Array.from(prev), i]));
                                          },
                                        });
                                      }}
                                    >
                                      <Check className="w-3 h-3 mr-1" />Apply
                                    </Button>
                                  )
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* Empty State */}
        {!result && !rebalanceMut.isPending && (
          <div className="text-center py-16 text-muted-foreground space-y-4">
            <Scale className="w-16 h-16 mx-auto opacity-30" />
            <h3 className="text-xl font-bold">Sprint Rebalancing Engine</h3>
            <p className="text-sm max-w-lg mx-auto">
              Click <span className="text-primary font-bold">Analyze & Rebalance</span> to run a deep AI analysis of your sprint workload distribution.
              The engine applies Cybernetics, Theory of Constraints, Cognitive Load Theory, Game Theory, and Information Theory
              to identify bottlenecks, overloaded sprints, and suggest optimal task redistribution.
            </p>
            <div className="flex flex-wrap justify-center gap-2 mt-4">
              <Badge variant="outline" className="text-[10px] border-cyan-500/30 text-cyan-400">Ashby's Law</Badge>
              <Badge variant="outline" className="text-[10px] border-amber-500/30 text-amber-400">Goldratt's TOC</Badge>
              <Badge variant="outline" className="text-[10px] border-green-500/30 text-green-400">Cognitive Load</Badge>
              <Badge variant="outline" className="text-[10px] border-purple-500/30 text-purple-400">Nash Equilibrium</Badge>
              <Badge variant="outline" className="text-[10px] border-pink-500/30 text-pink-400">Shannon Entropy</Badge>
              <Badge variant="outline" className="text-[10px] border-red-500/30 text-red-400">Edge of Chaos</Badge>
            </div>
          </div>
        )}

        {/* Loading State */}
        {rebalanceMut.isPending && (
          <div className="text-center py-16 space-y-4">
            <div className="relative w-20 h-20 mx-auto">
              <Loader2 className="w-20 h-20 animate-spin text-primary/30" />
              <Brain className="w-8 h-8 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-primary" />
            </div>
            <h3 className="text-xl font-bold text-primary">AEGIS-1 Analyzing Workload...</h3>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Applying multi-disciplinary analysis: Cybernetics, Theory of Constraints,
              Cognitive Load Theory, Game Theory, and Information Theory to optimize sprint distribution.
            </p>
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
