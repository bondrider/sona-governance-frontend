import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { SprintAIPopup } from "@/components/SprintAIPopup";
import { SprintPromptGenerator } from "@/components/SprintPromptGenerator";
import type { Sprint } from "@/hooks/useSprintData";
import { CheckCircle2, Circle, Clock, Lock, Zap, Layers, Rocket, AlertTriangle, ExternalLink, Music, Gauge } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "wouter";

interface SprintCardProps {
  sprint: Sprint;
  isActive?: boolean;
}

const horizonConfig = {
  stabilization: { icon: Zap, color: 'text-red-400', borderColor: 'border-red-500/30', bgColor: 'bg-red-500/10' },
  consolidation: { icon: Layers, color: 'text-amber-400', borderColor: 'border-amber-500/30', bgColor: 'bg-amber-500/10' },
  evolution: { icon: Rocket, color: 'text-emerald-400', borderColor: 'border-emerald-500/30', bgColor: 'bg-emerald-500/10' },
};

const priorityConfig = {
  critical: { label: 'CRITICAL', className: 'bg-red-500/20 text-red-400 border-red-500/40' },
  high: { label: 'HIGH', className: 'bg-orange-500/20 text-orange-400 border-orange-500/40' },
  medium: { label: 'MED', className: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/40' },
  low: { label: 'LOW', className: 'bg-slate-500/20 text-slate-400 border-slate-500/40' },
};

export function SprintCard({ sprint, isActive }: SprintCardProps) {
  const horizon = horizonConfig[sprint.horizon];
  const priority = priorityConfig[sprint.priority];
  const HorizonIcon = horizon.icon;
  const newTaskCount = sprint.tasks.filter(t => t.source).length;

  return (
    <div className="relative">
      {/* AI Action Buttons — positioned OUTSIDE the Link to prevent navigation interference */}
      <div className="absolute top-[52px] right-4 z-10 flex flex-col items-end gap-1">
        <SprintAIPopup sprint={sprint} />
        <SprintPromptGenerator sprint={sprint} />
      </div>

      <Link href={`/sprint/${sprint.id}`} className="block">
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
                <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                  <span className="font-mono text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">
                    {sprint.id}
                  </span>
                  <Badge variant="outline" className={cn("text-[10px] h-5", horizon.borderColor, horizon.color, horizon.bgColor)}>
                    <HorizonIcon className="w-3 h-3 mr-0.5" />
                    {sprint.horizon.charAt(0).toUpperCase() + sprint.horizon.slice(1)}
                  </Badge>
                  <Badge variant="outline" className={cn("text-[10px] h-5", priority.className)}>
                    {priority.label}
                  </Badge>
                  {sprint.productLine === 'sona-tracker' && (
                    <Badge variant="outline" className="text-[10px] h-5 bg-amber-500/15 text-amber-400 border-amber-500/40">
                      <Gauge className="w-3 h-3 mr-0.5" />
                      TRACKER
                    </Badge>
                  )}
                  {sprint.productLine === 'sona-music' && sprint.id.startsWith('S') && (
                    <Badge variant="outline" className="text-[10px] h-5 bg-cyan-500/10 text-cyan-500/60 border-cyan-500/20">
                      <Music className="w-3 h-3 mr-0.5" />
                      MUSIC
                    </Badge>
                  )}
                  {isActive && (
                    <Badge variant="default" className="bg-primary text-primary-foreground animate-pulse text-[10px] h-5">
                      ACTIVE
                    </Badge>
                  )}
                  {sprint.status === 'completed' && (
                    <Badge variant="secondary" className="bg-green-500/20 text-green-400 border-green-500/30 text-[10px] h-5">
                      DONE
                    </Badge>
                  )}
                </div>
                <CardTitle className="text-lg font-display tracking-tight text-foreground leading-tight">
                  {sprint.name}
                </CardTitle>
              </div>
              <div className="text-right shrink-0 ml-2 flex flex-col items-end gap-1">
                <span className="text-2xl font-bold font-mono text-primary">
                  {sprint.progress}%
                </span>
                {/* Spacer to reserve space for the absolutely positioned AI buttons */}
                <div className="h-[60px]" />
              </div>
            </div>
          </CardHeader>

          <CardContent>
            <p className="text-sm text-muted-foreground mb-3 min-h-[36px] line-clamp-2">
              {sprint.focus}
            </p>

            {/* Dependencies */}
            {sprint.dependencies && sprint.dependencies.length > 0 && (
              <div className="flex items-center gap-1 mb-3 text-xs text-muted-foreground">
                <Lock className="w-3 h-3" />
                <span>Depends on:</span>
                {sprint.dependencies.map(dep => (
                  <Badge key={dep} variant="outline" className="text-[10px] h-4 px-1.5 border-white/10 text-muted-foreground">
                    {dep}
                  </Badge>
                ))}
              </div>
            )}

            <div className="space-y-3">
              <div className="flex justify-between text-xs text-muted-foreground mb-1">
                <span>Progress</span>
                <span className="flex items-center gap-2">
                  {newTaskCount > 0 && (
                    <span className="text-cyan-400 flex items-center gap-0.5">
                      <AlertTriangle className="w-3 h-3" />
                      {newTaskCount} new
                    </span>
                  )}
                  {sprint.tasks.filter(t => t.status === 'completed').length}/{sprint.tasks.length} Tasks
                </span>
              </div>
              <Progress value={sprint.progress} className="h-2 bg-muted/50" />
              
              <div className="mt-3 space-y-1.5 max-h-[200px] overflow-y-auto pr-1">
                {sprint.tasks.map((task) => (
                  <div key={task.id} className="flex items-start gap-2 text-sm group">
                    {task.status === 'completed' ? (
                      <CheckCircle2 className="w-4 h-4 text-green-400 mt-0.5 shrink-0" />
                    ) : task.status === 'in-progress' ? (
                      <Clock className="w-4 h-4 text-primary mt-0.5 shrink-0 animate-spin-slow" />
                    ) : task.status === 'blocked' ? (
                      <Lock className="w-4 h-4 text-red-400 mt-0.5 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0 group-hover:text-foreground transition-colors" />
                    )}
                    <span className={cn(
                      "transition-colors flex-1",
                      task.status === 'completed' ? "text-muted-foreground line-through" : "text-foreground",
                      task.status === 'in-progress' && "text-primary font-medium",
                      task.status === 'blocked' && "text-red-400"
                    )}>
                      {task.title}
                    </span>
                    {task.source && (
                      <Badge variant="outline" className="text-[9px] h-4 px-1 border-cyan-500/30 text-cyan-400 bg-cyan-500/5 shrink-0">
                        {task.source}
                      </Badge>
                    )}
                  </div>
                ))}
              </div>

              {sprint.gapsResolved.length > 0 && (
                <div className="mt-3 pt-3 border-t border-border/50">
                  <p className="text-xs font-mono text-muted-foreground mb-2 uppercase tracking-wider">Gaps & Recommendations</p>
                  <div className="flex flex-wrap gap-1">
                    {sprint.gapsResolved.map(gap => (
                      <Badge key={gap} variant="outline" className={cn(
                        "text-[10px] h-5",
                        gap.startsWith('R') ? "border-cyan-500/30 text-cyan-400 bg-cyan-500/5" :
                        gap.startsWith('Insight') ? "border-purple-500/30 text-purple-400 bg-purple-500/5" :
                        gap.startsWith('§') ? "border-amber-500/30 text-amber-400 bg-amber-500/5" :
                        "border-destructive/30 text-destructive bg-destructive/5"
                      )}>
                        {gap}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </Link>
    </div>
  );
}
