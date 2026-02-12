import { AlertTriangle, BrainCircuit, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface DriftMetrics {
  scheduleSlippage: number; // Percentage (0-100)
  cognitiveLoad: number; // Percentage (0-100)
  unplannedTasks: number; // Count
}

// Simulated drift metrics - in a real app, this would be calculated from GitHub data
const currentMetrics: DriftMetrics = {
  scheduleSlippage: 12, // 12% behind schedule
  cognitiveLoad: 85, // High cognitive load due to context switching
  unplannedTasks: 1, // The "Emergent" task detected
};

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
  const { scheduleSlippage, cognitiveLoad, unplannedTasks } = currentMetrics;

  // Determine alert level based on metrics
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

        {/* Unplanned Tasks Warning */}
        {unplannedTasks > 0 && (
          <div className="mt-2 rounded-md bg-yellow-500/10 p-2 text-xs text-yellow-500 border border-yellow-500/20">
            <strong>Warning:</strong> {unplannedTasks} unplanned task(s) detected. This increases entropy and risk of drift.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
