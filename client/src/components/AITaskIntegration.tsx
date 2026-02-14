import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { useSprintData } from "@/hooks/useSprintData";
import {
  ArrowRight, Check, CheckCircle2, Clock, Copy, FileText,
  Lightbulb, Plus, Zap
} from "lucide-react";
import { useState, useCallback, useMemo } from "react";
import { toast } from "sonner";

interface ProposedTask {
  sprintId: string;
  taskTitle: string;
  rationale: string;
  insightId: string;
  insightTitle: string;
  category: string;
  severity: string;
}

interface AITaskIntegrationProps {
  insights: Array<{
    id: string;
    category: string;
    severity: string;
    title: string;
    newTask?: {
      sprintId: string;
      taskTitle: string;
      rationale: string;
    };
  }>;
}

export function AITaskIntegration({ insights }: AITaskIntegrationProps) {
  const { sprints } = useSprintData();
  const [acceptedTasks, setAcceptedTasks] = useState<Set<string>>(new Set());
  const [rejectedTasks, setRejectedTasks] = useState<Set<string>>(new Set());

  const proposedTasks: ProposedTask[] = useMemo(() =>
    insights
      .filter(i => i.newTask)
      .map(i => ({
        sprintId: i.newTask!.sprintId,
        taskTitle: i.newTask!.taskTitle,
        rationale: i.newTask!.rationale,
        insightId: i.id,
        insightTitle: i.title,
        category: i.category,
        severity: i.severity,
      })),
    [insights]
  );

  // Group by sprint
  const tasksBySprint = useMemo(() => {
    const grouped: Record<string, ProposedTask[]> = {};
    for (const task of proposedTasks) {
      if (!grouped[task.sprintId]) grouped[task.sprintId] = [];
      grouped[task.sprintId].push(task);
    }
    return grouped;
  }, [proposedTasks]);

  const acceptTask = useCallback((insightId: string) => {
    setAcceptedTasks(prev => new Set(Array.from(prev).concat(insightId)));
    setRejectedTasks(prev => {
      const next = new Set(prev);
      next.delete(insightId);
      return next;
    });
    toast.success('Task accepted for SSOT integration');
  }, []);

  const rejectTask = useCallback((insightId: string) => {
    setRejectedTasks(prev => new Set(Array.from(prev).concat(insightId)));
    setAcceptedTasks(prev => {
      const next = new Set(prev);
      next.delete(insightId);
      return next;
    });
    toast.info('Task deferred');
  }, []);

  const copyAllAccepted = useCallback(() => {
    const accepted = proposedTasks.filter(t => acceptedTasks.has(t.insightId));
    if (accepted.length === 0) {
      toast.warning('No tasks accepted yet');
      return;
    }

    const text = accepted.map(t =>
      `[${t.sprintId}] ${t.taskTitle}\n  Source: ${t.insightId} — ${t.insightTitle}\n  Rationale: ${t.rationale}`
    ).join('\n\n');

    navigator.clipboard.writeText(text);
    toast.success(`${accepted.length} tasks copied to clipboard for SSOT integration`);
  }, [proposedTasks, acceptedTasks]);

  const exportMarkdown = useCallback(() => {
    const accepted = proposedTasks.filter(t => acceptedTasks.has(t.insightId));
    if (accepted.length === 0) {
      toast.warning('No tasks accepted yet');
      return;
    }

    const lines = [
      '# AI-Generated Tasks for SSOT Integration',
      `Generated: ${new Date().toISOString()}`,
      `Total Accepted: ${accepted.length}`,
      '',
    ];

    const grouped: Record<string, ProposedTask[]> = {};
    for (const t of accepted) {
      if (!grouped[t.sprintId]) grouped[t.sprintId] = [];
      grouped[t.sprintId].push(t);
    }

    for (const [sprintId, tasks] of Object.entries(grouped)) {
      const sprint = sprints.find(s => s.id === sprintId);
      lines.push(`## ${sprintId} — ${sprint?.name || 'Unknown Sprint'}`);
      for (const t of tasks) {
        lines.push(`- [ ] **${t.taskTitle}**`);
        lines.push(`  - Source: ${t.insightId} (${t.category}/${t.severity})`);
        lines.push(`  - Rationale: ${t.rationale}`);
      }
      lines.push('');
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-tasks-ssot-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Markdown file downloaded');
  }, [proposedTasks, acceptedTasks]);

  if (proposedTasks.length === 0) return null;

  const acceptedCount = proposedTasks.filter(t => acceptedTasks.has(t.insightId)).length;
  const rejectedCount = proposedTasks.filter(t => rejectedTasks.has(t.insightId)).length;
  const pendingCount = proposedTasks.length - acceptedCount - rejectedCount;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-display font-bold flex items-center gap-2">
          <Plus className="w-5 h-5 text-purple-400" />
          SSOT Integration ({proposedTasks.length} proposed tasks)
        </h3>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-[10px] border-green-500/30 text-green-400">
            {acceptedCount} accepted
          </Badge>
          <Badge variant="outline" className="text-[10px] border-muted text-muted-foreground">
            {pendingCount} pending
          </Badge>
          {acceptedCount > 0 && (
            <>
              <Button variant="ghost" size="sm" onClick={copyAllAccepted} className="text-muted-foreground hover:text-primary">
                <Copy className="w-4 h-4 mr-1" />
                Copy
              </Button>
              <Button variant="ghost" size="sm" onClick={exportMarkdown} className="text-muted-foreground hover:text-primary">
                <FileText className="w-4 h-4 mr-1" />
                Export .md
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Tasks grouped by sprint */}
      {Object.entries(tasksBySprint).map(([sprintId, tasks]) => {
        const sprint = sprints.find(s => s.id === sprintId);
        return (
          <Card key={sprintId} className="glass-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Badge variant="outline" className="text-[10px] border-primary/30 text-primary font-mono">
                  {sprintId}
                </Badge>
                <span className="text-foreground">{sprint?.name || 'Unknown Sprint'}</span>
                <span className="text-muted-foreground text-xs ml-auto">
                  {sprint?.tasks.length || 0} existing tasks + {tasks.length} proposed
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {tasks.map(task => {
                const isAccepted = acceptedTasks.has(task.insightId);
                const isRejected = rejectedTasks.has(task.insightId);

                return (
                  <div
                    key={task.insightId}
                    className={cn(
                      "flex items-start gap-3 p-3 rounded-lg border transition-all",
                      isAccepted ? "border-green-500/30 bg-green-500/5" :
                      isRejected ? "border-muted/20 bg-muted/5 opacity-50" :
                      "border-purple-500/20 bg-purple-500/5"
                    )}
                  >
                    {/* Status Icon */}
                    <div className="shrink-0 mt-0.5">
                      {isAccepted ? (
                        <CheckCircle2 className="w-5 h-5 text-green-400" />
                      ) : isRejected ? (
                        <Clock className="w-5 h-5 text-muted-foreground" />
                      ) : (
                        <Lightbulb className="w-5 h-5 text-purple-400" />
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium text-foreground">{task.taskTitle}</span>
                        <Badge variant="outline" className="text-[9px] border-white/10 text-muted-foreground">
                          from {task.insightId}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{task.rationale}</p>
                    </div>

                    {/* Actions */}
                    {!isAccepted && !isRejected && (
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => acceptTask(task.insightId)}
                          className="h-7 px-2 text-green-400 hover:text-green-300 hover:bg-green-500/10"
                        >
                          <Check className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => rejectTask(task.insightId)}
                          className="h-7 px-2 text-muted-foreground hover:text-foreground"
                        >
                          <Clock className="w-4 h-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
