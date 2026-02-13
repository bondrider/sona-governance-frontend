import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Activity, ArrowLeft, Brain, Loader2, Zap, Target, Shield, AlertTriangle,
  CheckCircle2, XCircle, GitBranch, ArrowRight, Network, Layers, Clock,
  ChevronDown, ChevronRight, Flame, BarChart3, Lock, Unlock
} from "lucide-react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { toast } from "sonner";

const ACTION_COLORS: Record<string, { text: string; bg: string; border: string; icon: typeof Brain }> = {
  engineReview: { text: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/30', icon: Brain },
  taxonomyAudit: { text: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30', icon: Layers },
  emotionalFramework: { text: 'text-pink-400', bg: 'bg-pink-500/10', border: 'border-pink-500/30', icon: Zap },
  componentAudit: { text: 'text-cyan-400', bg: 'bg-cyan-500/10', border: 'border-cyan-500/30', icon: Target },
  governanceReview: { text: 'text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/30', icon: Network },
};

const CONFLICT_COLORS: Record<string, { text: string; bg: string; border: string }> = {
  dependency: { text: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/30' },
  resource: { text: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30' },
  scope: { text: 'text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/30' },
};

const IMPACT_COLORS: Record<string, string> = {
  high: 'text-red-400',
  medium: 'text-amber-400',
  low: 'text-green-400',
};

export default function DependencyResolver() {
  const [showConflicts, setShowConflicts] = useState(true);
  const [showRisks, setShowRisks] = useState(true);

  const analyzeMut = trpc.dependencyResolver.analyze.useMutation({
    onSuccess: () => toast.success('Dependency analysis complete!'),
    onError: () => toast.error('Analysis failed'),
  });

  const result = analyzeMut.data;
  const analysis = result?.analysis;

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground selection:bg-primary/20">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/architecture">
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary">
                <ArrowLeft className="w-4 h-4 mr-2" />Architecture
              </Button>
            </Link>
            <Separator orientation="vertical" className="h-6" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center shadow-[0_0_15px_var(--primary)]">
                <GitBranch className="w-5 h-5 text-white" />
              </div>
              <span className="font-display font-bold text-xl tracking-tight">
                Dependency <span className="text-primary">Resolver</span>
              </span>
              <Badge variant="outline" className="ml-2 font-mono text-[10px] border-purple-500/30 text-purple-400">
                Cross-Action AI
              </Badge>
            </div>
          </div>
          <Button
            onClick={() => analyzeMut.mutate()}
            disabled={analyzeMut.isPending}
            className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white"
          >
            {analyzeMut.isPending ? (
              <><Loader2 className="w-4 h-4 animate-spin mr-2" />Resolving...</>
            ) : (
              <><Brain className="w-4 h-4 mr-2" />Resolve Dependencies</>
            )}
          </Button>
        </div>
      </header>

      <main className="flex-1 container py-8 space-y-8">
        {/* Loading State */}
        {analyzeMut.isPending && (
          <div className="text-center py-16 space-y-4">
            <div className="relative w-20 h-20 mx-auto">
              <Loader2 className="w-20 h-20 animate-spin text-primary/30" />
              <GitBranch className="w-8 h-8 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-primary" />
            </div>
            <h3 className="text-xl font-bold text-primary">AEGIS-1 Resolving Dependencies...</h3>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Analyzing cross-dependencies, detecting conflicts, computing critical path,
              and generating optimal execution order for all 5 Priority Actions.
            </p>
          </div>
        )}

        {/* Empty State */}
        {!result && !analyzeMut.isPending && (
          <div className="text-center py-16 text-muted-foreground space-y-4">
            <GitBranch className="w-16 h-16 mx-auto opacity-30" />
            <h3 className="text-xl font-bold">Cross-Action Dependency Resolver</h3>
            <p className="text-sm max-w-lg mx-auto">
              Click <span className="text-primary font-bold">Resolve Dependencies</span> to run AI analysis
              that detects conflicts between the 5 Priority Actions and computes the optimal execution order
              with parallel tracks and critical path identification.
            </p>
            <div className="flex flex-wrap justify-center gap-2 mt-4">
              <Badge variant="outline" className="text-[10px] border-red-500/30 text-red-400">Conflict Detection</Badge>
              <Badge variant="outline" className="text-[10px] border-amber-500/30 text-amber-400">Critical Path</Badge>
              <Badge variant="outline" className="text-[10px] border-green-500/30 text-green-400">Parallel Tracks</Badge>
              <Badge variant="outline" className="text-[10px] border-purple-500/30 text-purple-400">Risk Analysis</Badge>
              <Badge variant="outline" className="text-[10px] border-cyan-500/30 text-cyan-400">Optimal Ordering</Badge>
            </div>
          </div>
        )}

        {/* Results */}
        {analysis && (
          <div className="space-y-8">
            {/* ═══════════════════════════════════════════════════════ */}
            {/* OPTIMAL EXECUTION ORDER                                */}
            {/* ═══════════════════════════════════════════════════════ */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-display font-bold flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-primary" />
                  Optimal Execution Order
                </h2>
                <Badge variant="outline" className="font-mono text-[10px] border-primary/30 text-primary">
                  {analysis.totalEstimatedDuration}
                </Badge>
              </div>

              <div className="space-y-3">
                {(analysis.optimalOrder || []).map((item: any, i: number) => {
                  const actionStyle = ACTION_COLORS[item.actionId] || ACTION_COLORS.engineReview;
                  const ActionIcon = actionStyle.icon;
                  const isCritical = (analysis.criticalPath || []).includes(item.actionId);

                  return (
                    <div key={i} className={`glass-panel rounded-xl p-4 border ${isCritical ? 'border-red-500/20' : 'border-white/5'}`}>
                      <div className="flex items-start gap-4">
                        {/* Phase Number */}
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${actionStyle.bg}`}>
                          <span className={`font-mono font-bold text-lg ${actionStyle.text}`}>{item.phase}</span>
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <ActionIcon className={`w-4 h-4 ${actionStyle.text}`} />
                            <span className="font-bold text-sm text-foreground">{item.name}</span>
                            {isCritical && (
                              <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-[9px]">
                                <Flame className="w-3 h-3 mr-0.5" />CRITICAL PATH
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">{item.rationale}</p>

                          <div className="flex items-center gap-4 text-xs flex-wrap">
                            {/* Blocked By */}
                            {item.blockedBy?.length > 0 && (
                              <div className="flex items-center gap-1">
                                <Lock className="w-3 h-3 text-red-400" />
                                <span className="text-red-400">Blocked by:</span>
                                {item.blockedBy.map((b: string) => {
                                  const bStyle = ACTION_COLORS[b] || ACTION_COLORS.engineReview;
                                  return <Badge key={b} variant="outline" className={`text-[9px] ${bStyle.text} ${bStyle.border}`}>{b}</Badge>;
                                })}
                              </div>
                            )}
                            {item.blockedBy?.length === 0 && (
                              <div className="flex items-center gap-1">
                                <Unlock className="w-3 h-3 text-green-400" />
                                <span className="text-green-400">No blockers — can start immediately</span>
                              </div>
                            )}

                            {/* Can Parallelize */}
                            {item.canParallelize?.length > 0 && (
                              <div className="flex items-center gap-1">
                                <GitBranch className="w-3 h-3 text-cyan-400" />
                                <span className="text-cyan-400">Parallel with:</span>
                                {item.canParallelize.map((p: string) => {
                                  const pStyle = ACTION_COLORS[p] || ACTION_COLORS.engineReview;
                                  return <Badge key={p} variant="outline" className={`text-[9px] ${pStyle.text} ${pStyle.border}`}>{p}</Badge>;
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* ═══════════════════════════════════════════════════════ */}
            {/* PARALLEL TRACKS                                        */}
            {/* ═══════════════════════════════════════════════════════ */}
            {analysis.parallelTracks?.length > 0 && (
              <section className="space-y-4">
                <h2 className="text-xl font-display font-bold flex items-center gap-2">
                  <GitBranch className="w-5 h-5 text-cyan-400" />
                  Parallel Execution Tracks
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {analysis.parallelTracks.map((track: any, i: number) => (
                    <div key={i} className="glass-panel rounded-xl p-5 space-y-3">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-[10px] font-mono border-cyan-500/30 text-cyan-400">
                          Track {String.fromCharCode(65 + i)}
                        </Badge>
                        <span className="font-bold text-sm text-foreground">{track.track}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">{track.rationale}</p>
                      <div className="flex items-center gap-2">
                        {(track.actions || []).map((actionId: string, j: number) => {
                          const aStyle = ACTION_COLORS[actionId] || ACTION_COLORS.engineReview;
                          const AIcon = aStyle.icon;
                          return (
                            <div key={actionId} className="flex items-center gap-1">
                              {j > 0 && <ArrowRight className="w-3 h-3 text-muted-foreground" />}
                              <div className={`flex items-center gap-1 px-2 py-1 rounded ${aStyle.bg} ${aStyle.border} border`}>
                                <AIcon className={`w-3 h-3 ${aStyle.text}`} />
                                <span className={`text-[10px] font-mono ${aStyle.text}`}>{actionId}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* ═══════════════════════════════════════════════════════ */}
            {/* CRITICAL PATH                                          */}
            {/* ═══════════════════════════════════════════════════════ */}
            {analysis.criticalPath?.length > 0 && (
              <section className="space-y-4">
                <h2 className="text-xl font-display font-bold flex items-center gap-2">
                  <Flame className="w-5 h-5 text-red-400" />
                  Critical Path
                </h2>
                <div className="glass-panel rounded-xl p-5">
                  <div className="flex items-center gap-2 flex-wrap">
                    {analysis.criticalPath.map((actionId: string, i: number) => {
                      const aStyle = ACTION_COLORS[actionId] || ACTION_COLORS.engineReview;
                      const AIcon = aStyle.icon;
                      return (
                        <div key={actionId} className="flex items-center gap-2">
                          {i > 0 && (
                            <div className="flex items-center gap-1">
                              <div className="w-6 h-px bg-red-500/50" />
                              <ArrowRight className="w-4 h-4 text-red-400" />
                              <div className="w-6 h-px bg-red-500/50" />
                            </div>
                          )}
                          <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${aStyle.bg} border ${aStyle.border}`}>
                            <AIcon className={`w-4 h-4 ${aStyle.text}`} />
                            <span className={`text-xs font-mono font-bold ${aStyle.text}`}>{actionId}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-xs text-muted-foreground mt-3">
                    The critical path determines the minimum total duration. Any delay in these actions directly delays the entire programme.
                  </p>
                </div>
              </section>
            )}

            {/* ═══════════════════════════════════════════════════════ */}
            {/* CONFLICTS                                              */}
            {/* ═══════════════════════════════════════════════════════ */}
            {analysis.conflicts?.length > 0 && (
              <section className="space-y-4">
                <button onClick={() => setShowConflicts(!showConflicts)} className="flex items-center gap-2 w-full">
                  <AlertTriangle className="w-5 h-5 text-amber-400" />
                  <h2 className="text-xl font-display font-bold">Detected Conflicts</h2>
                  <Badge variant="outline" className="text-[10px] border-amber-500/30 text-amber-400">
                    {analysis.conflicts.length} conflicts
                  </Badge>
                  <div className="flex-1" />
                  {showConflicts ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
                </button>
                {showConflicts && (
                  <div className="space-y-3">
                    {analysis.conflicts.map((conflict: any, i: number) => {
                      const cStyle = CONFLICT_COLORS[conflict.conflictType] || CONFLICT_COLORS.dependency;
                      const a1Style = ACTION_COLORS[conflict.action1] || ACTION_COLORS.engineReview;
                      const a2Style = ACTION_COLORS[conflict.action2] || ACTION_COLORS.engineReview;
                      return (
                        <div key={i} className={`glass-panel rounded-xl p-4 border ${cStyle.border} space-y-3`}>
                          <div className="flex items-center gap-3 flex-wrap">
                            <Badge variant="outline" className={`text-[10px] ${cStyle.text} ${cStyle.border}`}>
                              {conflict.conflictType}
                            </Badge>
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className={`text-[10px] ${a1Style.text} ${a1Style.border}`}>{conflict.action1}</Badge>
                              <XCircle className="w-3 h-3 text-red-400" />
                              <Badge variant="outline" className={`text-[10px] ${a2Style.text} ${a2Style.border}`}>{conflict.action2}</Badge>
                            </div>
                          </div>
                          <p className="text-xs text-muted-foreground">{conflict.description}</p>
                          <div className="flex items-start gap-2 text-xs">
                            <CheckCircle2 className="w-3 h-3 text-green-400 flex-shrink-0 mt-0.5" />
                            <span className="text-green-400">{conflict.resolution}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* ═══════════════════════════════════════════════════════ */}
            {/* RISK FACTORS                                           */}
            {/* ═══════════════════════════════════════════════════════ */}
            {analysis.riskFactors?.length > 0 && (
              <section className="space-y-4">
                <button onClick={() => setShowRisks(!showRisks)} className="flex items-center gap-2 w-full">
                  <Shield className="w-5 h-5 text-red-400" />
                  <h2 className="text-xl font-display font-bold">Risk Factors</h2>
                  <Badge variant="outline" className="text-[10px] border-red-500/30 text-red-400">
                    {analysis.riskFactors.length} risks
                  </Badge>
                  <div className="flex-1" />
                  {showRisks ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
                </button>
                {showRisks && (
                  <div className="space-y-3">
                    {analysis.riskFactors.map((risk: any, i: number) => (
                      <div key={i} className="glass-panel rounded-xl p-4 space-y-2">
                        <div className="flex items-center gap-3">
                          <AlertTriangle className={`w-4 h-4 ${IMPACT_COLORS[risk.impact] || 'text-amber-400'}`} />
                          <span className="font-bold text-sm text-foreground">{risk.factor}</span>
                          <Badge variant="outline" className={`text-[9px] ${
                            risk.impact === 'high' ? 'border-red-500/30 text-red-400' :
                            risk.impact === 'medium' ? 'border-amber-500/30 text-amber-400' :
                            'border-green-500/30 text-green-400'
                          }`}>
                            {risk.impact} impact
                          </Badge>
                        </div>
                        <div className="flex items-start gap-2 text-xs ml-7">
                          <Shield className="w-3 h-3 text-cyan-400 flex-shrink-0 mt-0.5" />
                          <span className="text-muted-foreground"><span className="text-cyan-400 font-semibold">Mitigation:</span> {risk.mitigation}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* ═══════════════════════════════════════════════════════ */}
            {/* SUMMARY                                                */}
            {/* ═══════════════════════════════════════════════════════ */}
            <section className="border border-primary/20 rounded-xl p-6 bg-primary/5">
              <h3 className="font-display font-bold text-lg text-primary mb-3 flex items-center gap-2">
                <Target className="w-5 h-5" /> Execution Summary
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div>
                  <div className="text-muted-foreground uppercase tracking-wider mb-1">Total Duration</div>
                  <div className="text-2xl font-mono font-bold text-primary">{analysis.totalEstimatedDuration}</div>
                </div>
                <div>
                  <div className="text-muted-foreground uppercase tracking-wider mb-1">Critical Path Length</div>
                  <div className="text-2xl font-mono font-bold text-red-400">{analysis.criticalPath?.length || 0} actions</div>
                </div>
                <div>
                  <div className="text-muted-foreground uppercase tracking-wider mb-1">Parallel Tracks</div>
                  <div className="text-2xl font-mono font-bold text-cyan-400">{analysis.parallelTracks?.length || 0} tracks</div>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 py-6 mt-8 bg-black/20">
        <div className="container text-center text-sm text-muted-foreground">
          <p>SONA Collective &copy; 2026. Powered by AEGIS-1 Dependency Resolution Engine.</p>
        </div>
      </footer>
    </div>
  );
}
