import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { sprints } from "@/lib/sprints";
import { Gauge } from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

const statusData = [
  {
    name: "Completed",
    value: sprints.filter((s) => s.status === "completed").length,
    color: "rgba(74,222,128,0.9)",
  },
  {
    name: "Active",
    value: sprints.filter((s) => s.status === "active").length,
    color: "rgba(0,212,212,0.9)",
  },
  {
    name: "Planned",
    value: sprints.filter((s) => s.status === "planned").length,
    color: "rgba(255,255,255,0.1)",
  },
];

const totalTasks = sprints.reduce((acc, s) => acc + s.tasks.length, 0);
const completedTasks = sprints.reduce(
  (acc, s) => acc + s.tasks.filter((t) => t.status === "completed").length,
  0
);
const inProgressTasks = sprints.reduce(
  (acc, s) => acc + s.tasks.filter((t) => t.status === "in-progress").length,
  0
);

export function SprintProgressRadial() {
  return (
    <Card className="glass-panel">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-lg font-display">
          <Gauge className="h-5 w-5 text-primary" />
          Sprint Overview
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-6">
          {/* Donut Chart */}
          <div className="h-[160px] w-[160px] shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={70}
                  paddingAngle={3}
                  dataKey="value"
                  strokeWidth={0}
                >
                  {statusData.map((entry, index) => (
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
          <div className="space-y-3 flex-1">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-green-400/90" />
              <span className="text-sm text-muted-foreground">Completed Sprints</span>
              <span className="ml-auto font-mono font-bold text-foreground">
                {statusData[0].value}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-primary" />
              <span className="text-sm text-muted-foreground">Active Sprints</span>
              <span className="ml-auto font-mono font-bold text-foreground">
                {statusData[1].value}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-white/10" />
              <span className="text-sm text-muted-foreground">Planned Sprints</span>
              <span className="ml-auto font-mono font-bold text-foreground">
                {statusData[2].value}
              </span>
            </div>
            <div className="border-t border-white/10 pt-3 mt-3">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <div className="text-lg font-mono font-bold text-green-400">{completedTasks}</div>
                  <div className="text-[10px] text-muted-foreground uppercase">Done</div>
                </div>
                <div>
                  <div className="text-lg font-mono font-bold text-primary">{inProgressTasks}</div>
                  <div className="text-[10px] text-muted-foreground uppercase">Active</div>
                </div>
                <div>
                  <div className="text-lg font-mono font-bold text-foreground/50">{totalTasks}</div>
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
