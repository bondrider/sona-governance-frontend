import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSprintData } from "@/hooks/useSprintData";
import { TrendingUp } from "lucide-react";
import { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from "recharts";

const horizonColors: Record<string, string> = {
  stabilization: "rgba(239,68,68,0.7)",
  consolidation: "rgba(245,158,11,0.7)",
  evolution: "rgba(16,185,129,0.7)",
};

// Custom tooltip
function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const data = payload[0]?.payload;
  return (
    <div className="rounded-lg border border-white/10 bg-popover/95 p-3 text-popover-foreground shadow-xl backdrop-blur-sm text-sm">
      <p className="font-display font-bold mb-1">
        {label} — {data?.name}
      </p>
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">
        {data?.horizon}
      </p>
      <div className="space-y-1 text-xs">
        <p>
          <span className="inline-block w-2 h-2 rounded-full bg-green-400 mr-1.5" />
          Completed: {data?.completed}
        </p>
        <p>
          <span className="inline-block w-2 h-2 rounded-full bg-cyan-400 mr-1.5" />
          In Progress: {data?.inProgress}
        </p>
        <p>
          <span className="inline-block w-2 h-2 rounded-full bg-muted-foreground/40 mr-1.5" />
          Pending: {data?.pending}
        </p>
        {data?.newTasks > 0 && (
          <p className="text-cyan-400 pt-1 border-t border-white/10 mt-1">
            +{data?.newTasks} from strategic audit
          </p>
        )}
      </div>
    </div>
  );
}

export function VelocityChart() {
  const { sprints } = useSprintData();

  const velocityData = useMemo(() =>
    sprints.map((s) => {
      const completed = s.tasks.filter((t) => t.status === "completed").length;
      const inProgress = s.tasks.filter((t) => t.status === "in-progress").length;
      const newTasks = s.tasks.filter((t) => t.source).length;
      const total = s.tasks.length;
      return {
        sprint: s.id,
        name: s.name,
        completed,
        inProgress,
        newTasks,
        pending: total - completed - inProgress,
        total,
        velocity: s.progress,
        isActive: s.status === "active",
        horizon: s.horizon,
      };
    }),
    [sprints]
  );

  return (
    <Card className="glass-panel">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-lg font-display">
          <TrendingUp className="h-5 w-5 text-primary" />
          Sprint Velocity
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          Task breakdown across {sprints.length} sprints — 3 horizons
        </p>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={velocityData}
              margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255,255,255,0.05)"
                vertical={false}
              />
              <XAxis
                dataKey="sprint"
                tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 10 }}
                axisLine={{ stroke: "rgba(255,255,255,0.1)" }}
                tickLine={false}
                interval={0}
              />
              <YAxis
                tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                domain={[0, "dataMax + 1"]}
              />
              {/* Horizon separator lines */}
              <ReferenceLine x="S4" stroke="rgba(245,158,11,0.3)" strokeDasharray="4 4" />
              <ReferenceLine x="S9" stroke="rgba(16,185,129,0.3)" strokeDasharray="4 4" />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(0,212,212,0.05)" }} />
              <Bar dataKey="completed" stackId="tasks" radius={[0, 0, 0, 0]} name="Completed">
                {velocityData.map((entry, index) => (
                  <Cell key={`completed-${index}`} fill="rgba(74,222,128,0.8)" />
                ))}
              </Bar>
              <Bar dataKey="inProgress" stackId="tasks" radius={[0, 0, 0, 0]} name="In Progress">
                {velocityData.map((entry, index) => (
                  <Cell key={`progress-${index}`} fill={entry.isActive ? "rgba(0,212,212,0.9)" : "rgba(0,212,212,0.4)"} />
                ))}
              </Bar>
              <Bar dataKey="pending" stackId="tasks" radius={[4, 4, 0, 0]} name="Pending">
                {velocityData.map((entry, index) => (
                  <Cell key={`pending-${index}`} fill={horizonColors[entry.horizon] || "rgba(255,255,255,0.08)"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        {/* Legend */}
        <div className="flex items-center justify-center gap-4 mt-2 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500/70" /> Stabilization</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500/70" /> Consolidation</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500/70" /> Evolution</span>
        </div>
      </CardContent>
    </Card>
  );
}
