import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSprintData } from "@/hooks/useSprintData";
import { Gauge } from "lucide-react";
import { useMemo } from "react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

export function SprintProgressRadial() {
  const { sprints, getTotalMetrics } = useSprintData();

  const { horizonData, metrics, newTasks, originalTasks } = useMemo(() => {
    const m = getTotalMetrics();
    const nt = sprints.reduce((acc, s) => acc + s.tasks.filter(t => t.source).length, 0);
    return {
      horizonData: [
        {
          name: "Stabilization (S1–S3)",
          value: sprints.filter(s => s.horizon === "stabilization").length,
          color: "rgba(239,68,68,0.8)",
        },
        {
          name: "Consolidation (S4–S8)",
          value: sprints.filter(s => s.horizon === "consolidation").length,
          color: "rgba(245,158,11,0.8)",
        },
        {
          name: "Evolution (S9–S16)",
          value: sprints.filter(s => s.horizon === "evolution").length,
          color: "rgba(16,185,129,0.8)",
        },
      ],
      metrics: m,
      newTasks: nt,
      originalTasks: m.totalTasks - nt,
    };
  }, [sprints, getTotalMetrics]);

  return (
    <Card className="glass-panel">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-lg font-display">
          <Gauge className="h-5 w-5 text-primary" />
          Sprint Overview
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          {metrics.totalSprints} sprints across 3 strategic horizons
        </p>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-6">
          {/* Donut Chart */}
          <div className="h-[160px] w-[160px] shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={horizonData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={70}
                  paddingAngle={3}
                  dataKey="value"
                  strokeWidth={0}
                >
                  {horizonData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(15,15,30,0.95)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: "8px",
                    fontSize: "12px",
                    color: "rgba(255,255,255,0.9)",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Stats */}
          <div className="space-y-2.5 flex-1">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-red-500/80" />
              <span className="text-sm text-muted-foreground">Stabilization</span>
              <span className="ml-auto font-mono font-bold text-foreground">
                {horizonData[0].value} sprints
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-amber-500/80" />
              <span className="text-sm text-muted-foreground">Consolidation</span>
              <span className="ml-auto font-mono font-bold text-foreground">
                {horizonData[1].value} sprints
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-emerald-500/80" />
              <span className="text-sm text-muted-foreground">Evolution</span>
              <span className="ml-auto font-mono font-bold text-foreground">
                {horizonData[2].value} sprints
              </span>
            </div>
            <div className="border-t border-white/10 pt-2.5 mt-2.5">
              <div className="grid grid-cols-4 gap-2 text-center">
                <div>
                  <div className="text-lg font-mono font-bold text-green-400">{metrics.completedTasks}</div>
                  <div className="text-[10px] text-muted-foreground uppercase">Done</div>
                </div>
                <div>
                  <div className="text-lg font-mono font-bold text-foreground/50">{originalTasks}</div>
                  <div className="text-[10px] text-muted-foreground uppercase">Original</div>
                </div>
                <div>
                  <div className="text-lg font-mono font-bold text-cyan-400">{newTasks}</div>
                  <div className="text-[10px] text-muted-foreground uppercase">New</div>
                </div>
                <div>
                  <div className="text-lg font-mono font-bold text-primary">{metrics.totalTasks}</div>
                  <div className="text-[10px] text-muted-foreground uppercase">Total</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
