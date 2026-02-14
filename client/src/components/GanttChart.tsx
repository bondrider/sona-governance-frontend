import { Badge } from "@/components/ui/badge";
import { useSprintData, type Sprint } from "@/hooks/useSprintData";
import { cn } from "@/lib/utils";
import { CheckCircle2, Circle, Clock, Lock } from "lucide-react";
import { useMemo } from "react";
import { Link } from "wouter";

interface GanttChartProps {
  currentSprint: Sprint;
}

const statusColors: Record<string, string> = {
  completed: 'bg-green-500/60',
  active: 'bg-primary/60',
  'in-progress': 'bg-primary/60',
  planned: 'bg-muted/40',
  blocked: 'bg-red-500/60',
  pending: 'bg-muted/30',
};

const horizonColors: Record<string, string> = {
  stabilization: 'border-red-500/40',
  consolidation: 'border-amber-500/40',
  evolution: 'border-emerald-500/40',
};

const statusIcons: Record<string, typeof CheckCircle2> = {
  completed: CheckCircle2,
  'in-progress': Clock,
  blocked: Lock,
  pending: Circle,
};

export function GanttChart({ currentSprint }: GanttChartProps) {
  const { sprints } = useSprintData();
  // Get related sprints: dependencies + dependents + same horizon
  const relatedSprintIds = useMemo(() => {
    const ids = new Set<string>([currentSprint.id]);
    // Add dependencies
    currentSprint.dependencies?.forEach(d => ids.add(d));
    // Add dependents
    sprints.filter(s => s.dependencies?.includes(currentSprint.id)).forEach(s => ids.add(s.id));
    // Add same horizon neighbors
    const sameHorizon = sprints.filter(s => s.horizon === currentSprint.horizon);
    sameHorizon.forEach(s => ids.add(s.id));
    return ids;
  }, [currentSprint, sprints]);

  const displaySprints = useMemo(() =>
    sprints.filter(s => relatedSprintIds.has(s.id)),
    [relatedSprintIds, sprints]
  );

  // Calculate timeline bounds
  const totalSprints = sprints.length;
  const sprintWidth = 100 / totalSprints;

  return (
    <div className="space-y-4">
      {/* Timeline Header */}
      <div className="flex items-center gap-0 overflow-x-auto pb-2">
        <div className="w-[180px] shrink-0" />
        <div className="flex-1 flex">
          {sprints.map(s => (
            <div
              key={s.id}
              className={cn(
                "text-center text-[10px] font-mono py-1 border-r border-white/5",
                s.id === currentSprint.id ? "text-primary font-bold bg-primary/5" : "text-muted-foreground"
              )}
              style={{ width: `${sprintWidth}%`, minWidth: '50px' }}
            >
              {s.id}
            </div>
          ))}
        </div>
      </div>

      {/* Gantt Rows */}
      <div className="space-y-1 overflow-x-auto">
        {displaySprints.map(sprint => {
          const sprintNum = parseInt(sprint.id.slice(1));
          const isCurrent = sprint.id === currentSprint.id;
          const isDependency = currentSprint.dependencies?.includes(sprint.id);
          const isDependent = sprint.dependencies?.includes(currentSprint.id);

          return (
            <div key={sprint.id} className="flex items-center gap-0 group">
              {/* Sprint Label */}
              <div className={cn(
                "w-[180px] shrink-0 flex items-center gap-2 pr-3 py-2",
                isCurrent && "bg-primary/5 rounded-l-lg"
              )}>
                <Link href={`/sprint/${sprint.id}`}>
                  <span className={cn(
                    "font-mono text-xs px-1.5 py-0.5 rounded cursor-pointer hover:bg-white/10",
                    isCurrent ? "bg-primary/20 text-primary font-bold" :
                    isDependency ? "bg-red-500/10 text-red-400" :
                    isDependent ? "bg-green-500/10 text-green-400" :
                    "bg-muted text-muted-foreground"
                  )}>
                    {sprint.id}
                  </span>
                </Link>
                <span className={cn(
                  "text-xs truncate",
                  isCurrent ? "text-foreground font-medium" : "text-muted-foreground"
                )}>
                  {sprint.name}
                </span>
              </div>

              {/* Gantt Bar Area */}
              <div className="flex-1 flex relative" style={{ minWidth: `${totalSprints * 50}px` }}>
                {sprints.map((_, idx) => (
                  <div
                    key={idx}
                    className="border-r border-white/5"
                    style={{ width: `${sprintWidth}%`, minWidth: '50px', height: '32px' }}
                  />
                ))}

                {/* The actual bar */}
                <div
                  className={cn(
                    "absolute top-1 h-[24px] rounded-md flex items-center justify-center transition-all",
                    statusColors[sprint.status] || statusColors.planned,
                    isCurrent && "ring-2 ring-primary ring-offset-1 ring-offset-background",
                    isDependency && "border-2 border-dashed border-red-400/60",
                    isDependent && "border-2 border-dashed border-green-400/60",
                    horizonColors[sprint.horizon]
                  )}
                  style={{
                    left: `${(sprintNum - 1) * sprintWidth}%`,
                    width: `${sprintWidth}%`,
                    minWidth: '46px',
                  }}
                >
                  <span className="text-[10px] font-mono text-white/80 font-bold">
                    {sprint.progress}%
                  </span>
                </div>

                {/* Task bars within sprint */}
                {isCurrent && sprint.tasks.map((task, tIdx) => {
                  const taskWidth = sprintWidth / sprint.tasks.length;
                  const TaskIcon = statusIcons[task.status] || Circle;
                  return null; // Tasks shown in detail below
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 text-xs text-muted-foreground pt-2 border-t border-white/5">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-sm bg-primary/60 ring-2 ring-primary" />
          <span>Current Sprint</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-sm bg-muted/40 border-2 border-dashed border-red-400/60" />
          <span>Dependency</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-sm bg-muted/40 border-2 border-dashed border-green-400/60" />
          <span>Unlocks</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-sm bg-green-500/60" />
          <span>Completed</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-sm bg-muted/40" />
          <span>Planned</span>
        </div>
      </div>

      {/* Task-level Gantt for current sprint */}
      <div className="mt-4 pt-4 border-t border-white/5">
        <h4 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-3">
          {currentSprint.id} — Task Breakdown
        </h4>
        <div className="space-y-1.5">
          {currentSprint.tasks.map((task, idx) => {
            const TaskIcon = statusIcons[task.status] || Circle;
            const barWidth = Math.max(15, (100 / currentSprint.tasks.length));
            return (
              <div key={task.id} className="flex items-center gap-3">
                <div className="w-[180px] shrink-0 flex items-center gap-2">
                  <TaskIcon className={cn("w-3.5 h-3.5 shrink-0",
                    task.status === 'completed' ? 'text-green-400' :
                    task.status === 'in-progress' ? 'text-primary' :
                    task.status === 'blocked' ? 'text-red-400' :
                    'text-muted-foreground'
                  )} />
                  <span className={cn(
                    "text-xs truncate",
                    task.status === 'completed' ? 'text-muted-foreground line-through' : 'text-foreground'
                  )}>
                    {task.title}
                  </span>
                </div>
                <div className="flex-1 h-5 bg-muted/20 rounded-md overflow-hidden relative">
                  <div
                    className={cn(
                      "h-full rounded-md flex items-center px-2",
                      task.status === 'completed' ? 'bg-green-500/40' :
                      task.status === 'in-progress' ? 'bg-primary/40' :
                      task.status === 'blocked' ? 'bg-red-500/40' :
                      'bg-muted/30'
                    )}
                    style={{ width: task.status === 'completed' ? '100%' : task.status === 'in-progress' ? '50%' : '100%' }}
                  >
                    {task.source && (
                      <Badge variant="outline" className="text-[8px] h-3 px-1 border-cyan-500/30 text-cyan-400 bg-cyan-500/5">
                        {task.source}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
