import { PageHeader } from "@/components/PageHeader";
import { CriticalPathGraph } from "@/components/CriticalPathGraph";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { trpc } from "@/lib/trpc";
import { Link } from "wouter";
import {
  Activity, AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2,
  GitBranch, Loader2, Network, Target, Zap, Flame, Shield
} from "lucide-react";
import { useState } from "react";

const SEVERITY_CONFIG: Record<string, { color: string; bg: string; icon: typeof AlertTriangle }> = {
  critical: { color: "text-red-400", bg: "bg-red-500/10", icon: AlertTriangle },
  warning:  { color: "text-amber-400", bg: "bg-amber-500/10", icon: Zap },
  info:     { color: "text-blue-400", bg: "bg-blue-500/10", icon: Activity },
};

export default function CriticalPath() {
  const { data: cpData, isLoading: cpLoading } = trpc.criticalPath.analyze.useQuery();
  const { data: conflictData, isLoading: conflictLoading } = trpc.criticalPath.resolveConflicts.useQuery();
  const [showConflicts, setShowConflicts] = useState(true);

  // Build nodes from the analyze endpoint — we need to re-fetch sprint data for the graph
  const { data: sprintData } = trpc.sprintData.getAll.useQuery();

  const isLoading = cpLoading || conflictLoading;

  // Build nodes for the graph from sprint data
  const graphNodes = sprintData?.sprints?.map((s: any) => ({
    id: s.id,
    name: s.name,
    status: s.status,
    progress: s.progress || 0,
    taskCount: s.taskCount || s.tasks?.length || 0,
    completedCount: s.completedCount || 0,
    dependencies: s.dependencies || [],
    horizon: s.horizon,
  })) || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Critical Path Analysis"
        icon={Network}
        backHref="/"
        backLabel="Dashboard"
      />

      {isLoading ? (
        <div className="flex items-center justify-center h-96">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <span className="ml-3 text-muted-foreground">Analyzing dependency graph...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Graph */}
          <div className={showConflicts ? "lg:col-span-8" : "lg:col-span-12"}>
            {/* Summary bar */}
            <div className="flex flex-wrap items-center gap-3 mb-4">
              {cpData && (
                <>
                  <Badge variant="outline" className="border-red-500/30 text-red-400 font-mono">
                    <GitBranch className="w-3 h-3 mr-1" />
                    Critical Path: {cpData.path.length} sprints
                  </Badge>
                  <Badge variant="outline" className="border-amber-500/30 text-amber-400 font-mono">
                    <Flame className="w-3 h-3 mr-1" />
                    {cpData.bottlenecks.length} Bottlenecks
                  </Badge>
                  <Badge variant="outline" className="border-cyan-500/30 text-cyan-400 font-mono">
                    <Target className="w-3 h-3 mr-1" />
                    Weight: {cpData.totalWeight}
                  </Badge>
                  {cpData.hasCycle && (
                    <Badge variant="destructive" className="font-mono">
                      <AlertTriangle className="w-3 h-3 mr-1" />
                      CYCLE DETECTED
                    </Badge>
                  )}
                </>
              )}
              <div className="flex-1" />
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowConflicts(!showConflicts)}
                className="border-white/10 text-xs"
              >
                {showConflicts ? "Hide" : "Show"} Conflicts
              </Button>
            </div>

            {/* Graph */}
            {cpData && graphNodes.length > 0 && (
              <CriticalPathGraph
                nodes={graphNodes}
                criticalPath={cpData}
                height={520}
              />
            )}

            {/* Critical Path Sequence */}
            {cpData && cpData.path.length > 0 && (
              <div className="mt-4 p-4 rounded-xl border border-red-500/20 bg-red-500/5">
                <h3 className="text-sm font-bold text-red-400 mb-3 flex items-center gap-2">
                  <GitBranch className="w-4 h-4" />
                  Critical Path Sequence
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  {cpData.path.map((id, idx) => {
                    const node = graphNodes.find((n: any) => n.id === id);
                    return (
                      <div key={id} className="flex items-center gap-2">
                        <Link href={`/sprint/${id}`}>
                          <span className="px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 font-mono text-xs hover:bg-red-500/20 transition-colors cursor-pointer">
                            {id}
                            {node && <span className="text-red-400/60 ml-1">({node.progress}%)</span>}
                          </span>
                        </Link>
                        {idx < cpData.path.length - 1 && (
                          <ArrowRight className="w-3 h-3 text-red-500/50" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Bottlenecks */}
            {cpData && cpData.bottlenecks.length > 0 && (
              <div className="mt-4 p-4 rounded-xl border border-amber-500/20 bg-amber-500/5">
                <h3 className="text-sm font-bold text-amber-400 mb-3 flex items-center gap-2">
                  <Flame className="w-4 h-4" />
                  Bottleneck Sprints (Most Dependents)
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                  {cpData.bottlenecks.map(b => {
                    const node = graphNodes.find((n: any) => n.id === b.id);
                    return (
                      <Link key={b.id} href={`/sprint/${b.id}`}>
                        <div className="p-3 rounded-lg bg-amber-500/5 border border-amber-500/20 hover:border-amber-500/40 transition-colors cursor-pointer">
                          <div className="font-mono text-sm text-amber-300">{b.id}</div>
                          <div className="text-xs text-muted-foreground mt-1">
                            {b.dependentCount} dependent{b.dependentCount !== 1 ? "s" : ""}
                          </div>
                          {node && (
                            <div className="text-xs text-amber-400/60 mt-0.5">{node.progress}% done</div>
                          )}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Conflict Sidebar */}
          {showConflicts && conflictData && (
            <div className="lg:col-span-4 space-y-4">
              <div className="p-4 rounded-xl border border-white/5 bg-black/20">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                    <Shield className="w-4 h-4 text-purple-400" />
                    Dependency Health
                  </h3>
                  <Badge
                    variant="outline"
                    className={`font-mono text-xs ${
                      conflictData.healthScore >= 80 ? "border-green-500/30 text-green-400" :
                      conflictData.healthScore >= 50 ? "border-amber-500/30 text-amber-400" :
                      "border-red-500/30 text-red-400"
                    }`}
                  >
                    {conflictData.healthScore}/100
                  </Badge>
                </div>

                <div className="h-2 rounded-full bg-white/5 overflow-hidden mb-4">
                  <div
                    className={`h-full rounded-full transition-all ${
                      conflictData.healthScore >= 80 ? "bg-green-500" :
                      conflictData.healthScore >= 50 ? "bg-amber-500" :
                      "bg-red-500"
                    }`}
                    style={{ width: `${conflictData.healthScore}%` }}
                  />
                </div>

                <Separator className="bg-white/5 mb-3" />

                <div className="text-xs text-muted-foreground mb-2">
                  {conflictData.conflicts.length} conflict{conflictData.conflicts.length !== 1 ? "s" : ""} detected
                </div>

                <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
                  {conflictData.conflicts.map((conflict: any, idx: number) => {
                    const config = SEVERITY_CONFIG[conflict.severity] || SEVERITY_CONFIG.info;
                    const Icon = config.icon;
                    return (
                      <div
                        key={idx}
                        className={`p-3 rounded-lg border border-white/5 ${config.bg}`}
                      >
                        <div className="flex items-start gap-2">
                          <Icon className={`w-3.5 h-3.5 mt-0.5 ${config.color} shrink-0`} />
                          <div className="min-w-0">
                            <div className={`text-xs font-semibold ${config.color}`}>
                              {conflict.type.replace(/_/g, " ").toUpperCase()}
                            </div>
                            <div className="text-xs text-muted-foreground mt-1 leading-relaxed">
                              {conflict.message}
                            </div>
                            <div className="flex gap-1 mt-2">
                              {conflict.affectedSprints?.map((s: string) => (
                                <Link key={s} href={`/sprint/${s}`}>
                                  <Badge variant="outline" className="text-[10px] border-white/10 cursor-pointer hover:border-white/30">
                                    {s}
                                  </Badge>
                                </Link>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {conflictData.conflicts.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-green-400" />
                      <div className="text-sm">No conflicts detected</div>
                      <div className="text-xs mt-1">Dependency graph is healthy</div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
