import { AlertTriangle, BrainCircuit, Clock, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSprintData } from "@/hooks/useSprintData";

function MetricBar({ value, color }: { value: number; color: string }) {
  return (
    <div className="h-1.5 w-full rounded-full bg-muted/50 overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-700 ${color}`}
        style={{ width: `${Math.min(value, 100)}%` }}
      />
    </div>
  );
}

export function DriftAlertSystem() {
  const { sprints, getTotalMetrics } = useSprintData();
  const metrics = getTotalMetrics();

  // Compute real metrics from SSOT
  const activeSprint = sprints.find(s => s.status === 'active');
  const newTasksFromAudit = sprints.reduce((acc, s) => acc + s.tasks.filter(t => t.source).length, 0);
  const scopeExpansion = Math.round((newTasksFromAudit / metrics.totalTasks) * 100);

  // Schedule slippage: based on active sprint progress vs expected
  // If active sprint exists and has low progress, slippage increases
  const scheduleSlippage = activeSprint ? Math.max(0, 15 - activeSprint.progress) : 0;

  // Cognitive load: based on total tasks, new tasks, and active sprint complexity
  const activeSprintTasks = activeSprint?.tasks.length || 0;
  const cognitiveLoad = Math.min(95, Math.round(
    (activeSprintTasks / 10) * 40 + // Active sprint complexity
    (scopeExpansion / 100) * 30 + // Scope expansion pressure
    (metrics.totalTasks / 100) * 25 // Overall system complexity
  ));

  // Determine alert level
  const alertLevel = 
    scheduleSlippage > 20 || cognitiveLoad > 90 ? "critical" :
    scheduleSlippage > 10 || cognitiveLoad > 75 ? "warning" : "nominal";

  const statusColor = 
    alertLevel === "critical" ? "text-red-500" :
    alertLevel === "warning" ? "text-yellow-500" : "text-green-500";

  const statusMessage = 
    alertLevel === "critical" ? "SYSTEM INSTABILITY DETECTED" :
    alertLevel === "warning" ? "PREDICTIVE DRIFT WARNING" : "SYSTEM NOMINAL";

  return (
    <Card className="border-l-4 border-l-yellow-500 bg-card/50 backdrop-blur-sm">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center justify-between text-lg font-display">
          <span className="flex items-center gap-2">
            <AlertTriangle className={`h-5 w-5 ${statusColor}`} />
            Drift Alert System
          </span>
          <span className={`text-xs font-mono uppercase tracking-widest ${statusColor} animate-pulse`}>
            {statusMessage}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Schedule Slippage Metric */}
        <div className="space-y-1">
          <div className="flex justify-between text-sm">
            <span className="flex items-center gap-1 text-muted-foreground">
              <Clock className="h-3 w-3" /> Schedule Slippage
            </span>
            <span className={scheduleSlippage > 10 ? "text-yellow-500 font-bold" : "text-foreground"}>
              {scheduleSlippage}%
            </span>
          </div>
          <MetricBar value={scheduleSlippage} color={scheduleSlippage > 15 ? "bg-red-500" : "bg-yellow-500"} />
        </div>

        {/* Cognitive Load Metric */}
        <div className="space-y-1">
          <div className="flex justify-between text-sm">
            <span className="flex items-center gap-1 text-muted-foreground">
              <BrainCircuit className="h-3 w-3" /> Cognitive Load
            </span>
            <span className={cognitiveLoad > 80 ? "text-red-500 font-bold" : "text-foreground"}>
              {cognitiveLoad}%
            </span>
          </div>
          <MetricBar value={cognitiveLoad} color={cognitiveLoad > 80 ? "bg-red-500" : "bg-purple-500"} />
        </div>

        {/* Scope Expansion from Strategic Audit */}
        <div className="space-y-1">
          <div className="flex justify-between text-sm">
            <span className="flex items-center gap-1 text-muted-foreground">
              <Sparkles className="h-3 w-3" /> Scope Expansion (Audit)
            </span>
            <span className="text-cyan-400 font-bold">
              +{newTasksFromAudit} tasks ({scopeExpansion}%)
            </span>
          </div>
          <MetricBar value={scopeExpansion} color="bg-cyan-500" />
        </div>

        {/* Audit Impact Warning */}
        {newTasksFromAudit > 0 && (
          <div className="mt-2 rounded-md bg-cyan-500/10 p-2 text-xs text-cyan-400 border border-cyan-500/20">
            <strong>Strategic Audit:</strong> {newTasksFromAudit} new tasks added from ecosystem analysis (R1–R10 + 5 Insights). 
            Roadmap expanded from 12→{metrics.totalSprints} sprints, 35→{metrics.totalTasks} tasks.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
