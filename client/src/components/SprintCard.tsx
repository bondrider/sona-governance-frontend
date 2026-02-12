import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Sprint } from "@/lib/sprints";
import { CheckCircle2, Circle, Clock, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

interface SprintCardProps {
  sprint: Sprint;
  isActive?: boolean;
}

export function SprintCard({ sprint, isActive }: SprintCardProps) {
  return (
    <Card className={cn(
      "glass-card overflow-hidden transition-all duration-500",
      isActive ? "border-primary/50 shadow-[0_0_30px_-5px_var(--primary)] scale-[1.02]" : "opacity-80 hover:opacity-100"
    )}>
      <div className={cn(
        "h-1 w-full",
        isActive ? "bg-primary animate-pulse" : "bg-muted"
      )} />
      
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">
                {sprint.id}
              </span>
              {isActive && (
                <Badge variant="default" className="bg-primary text-primary-foreground animate-pulse">
                  ACTIVE
                </Badge>
              )}
              {sprint.status === 'completed' && (
                <Badge variant="secondary" className="bg-green-500/20 text-green-400 border-green-500/30">
                  DONE
                </Badge>
              )}
            </div>
            <CardTitle className="text-xl font-display tracking-tight text-foreground">
              {sprint.name}
            </CardTitle>
          </div>
          <div className="text-right">
            <span className="text-2xl font-bold font-mono text-primary">
              {sprint.progress}%
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <p className="text-sm text-muted-foreground mb-4 min-h-[40px]">
          {sprint.focus}
        </p>

        <div className="space-y-3">
          <div className="flex justify-between text-xs text-muted-foreground mb-1">
            <span>Progress</span>
            <span>{sprint.tasks.filter(t => t.status === 'completed').length}/{sprint.tasks.length} Tasks</span>
          </div>
          <Progress value={sprint.progress} className="h-2 bg-muted/50" />
          
          <div className="mt-4 space-y-2">
            {sprint.tasks.map((task) => (
              <div key={task.id} className="flex items-start gap-2 text-sm group">
                {task.status === 'completed' ? (
                  <CheckCircle2 className="w-4 h-4 text-green-400 mt-0.5 shrink-0" />
                ) : task.status === 'in-progress' ? (
                  <Clock className="w-4 h-4 text-primary mt-0.5 shrink-0 animate-spin-slow" />
                ) : (
                  <Circle className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0 group-hover:text-foreground transition-colors" />
                )}
                <span className={cn(
                  "transition-colors",
                  task.status === 'completed' ? "text-muted-foreground line-through" : "text-foreground",
                  task.status === 'in-progress' && "text-primary font-medium"
                )}>
                  {task.title}
                </span>
              </div>
            ))}
          </div>

          {sprint.gapsResolved.length > 0 && (
            <div className="mt-4 pt-4 border-t border-border/50">
              <p className="text-xs font-mono text-muted-foreground mb-2 uppercase tracking-wider">Gaps Resolved</p>
              <div className="flex flex-wrap gap-1">
                {sprint.gapsResolved.map(gap => (
                  <Badge key={gap} variant="outline" className="text-[10px] h-5 border-destructive/30 text-destructive bg-destructive/5">
                    {gap}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
