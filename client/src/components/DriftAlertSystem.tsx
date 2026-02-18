import { AlertTriangle, BrainCircuit, Clock, Sparkles, Brain, Wand2, Copy, Check, ChevronDown, ChevronUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useSprintData } from "@/hooks/useSprintData";
import { useState, useMemo, useCallback } from "react";
import { toast } from "sonner";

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
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);
  const [copiedAnalysis, setCopiedAnalysis] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  // Compute real metrics from SSOT
  const activeSprints = sprints.filter(s => s.status === 'active');
  const completedSprints = sprints.filter(s => s.tasks.length > 0 && s.tasks.every(t => t.status === 'completed'));
  const newTasksFromAudit = sprints.reduce((acc, s) => acc + s.tasks.filter(t => t.source).length, 0);
  const scopeExpansion = metrics.totalTasks > 0 ? Math.round((newTasksFromAudit / metrics.totalTasks) * 100) : 0;

  // Schedule slippage: based on active sprint progress vs expected
  const avgActiveProgress = activeSprints.length > 0
    ? Math.round(activeSprints.reduce((acc, s) => acc + s.progress, 0) / activeSprints.length)
    : 0;
  const scheduleSlippage = activeSprints.length > 0 ? Math.max(0, 15 - avgActiveProgress) : 0;

  // Cognitive load: based on total tasks, new tasks, and active sprint complexity
  const totalActiveTasks = activeSprints.reduce((acc, s) => acc + s.tasks.length, 0);
  const cognitiveLoad = Math.min(95, Math.round(
    (totalActiveTasks / 10) * 40 +
    (scopeExpansion / 100) * 30 +
    (metrics.totalTasks / 100) * 25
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

  // Build the AI analysis prompt
  const analysisPrompt = useMemo(() => {
    const sprintSummary = sprints.map(s => {
      const done = s.tasks.filter(t => t.status === 'completed').length;
      const total = s.tasks.length;
      const pct = total > 0 ? Math.round((done / total) * 100) : 0;
      const blockedTasks = s.tasks.filter(t => t.status === 'blocked');
      const inProgressTasks = s.tasks.filter(t => t.status === 'in-progress');
      return `${s.id} "${s.name}" [${s.horizon}/${s.priority}/${s.status}] ${done}/${total} (${pct}%)${blockedTasks.length > 0 ? ` BLOCKED: ${blockedTasks.map(t => t.id).join(',')}` : ''}${inProgressTasks.length > 0 ? ` IN-PROGRESS: ${inProgressTasks.map(t => t.id).join(',')}` : ''}${s.dependencies?.length ? ` deps:[${s.dependencies.join(',')}]` : ''}`;
    }).join('\n');

    return `# Quantum Drift Alert System — AI Analysis Request

## Current State Snapshot
- **Total Sprints:** ${sprints.length} (${completedSprints.length} completed, ${activeSprints.length} active, ${sprints.length - completedSprints.length - activeSprints.length} planned)
- **Total Tasks:** ${metrics.totalTasks} (${metrics.completedTasks} completed = ${metrics.overallProgress}%)
- **Blocked Tasks:** ${metrics.blockedTasks}
- **New Tasks from Audit:** ${newTasksFromAudit} (${scopeExpansion}% scope expansion)
- **Schedule Slippage:** ${scheduleSlippage}%
- **Cognitive Load:** ${cognitiveLoad}%
- **Alert Level:** ${alertLevel.toUpperCase()}

## Sprint Breakdown
${sprintSummary}

## Analysis Required
1. **Risk Assessment:** Identify the top 3 risks based on current sprint velocity, blocked tasks, and dependency chains.
2. **Critical Path Analysis:** Which sprints are on the critical path? Are there bottlenecks?
3. **Scope Creep Evaluation:** With ${scopeExpansion}% scope expansion from the strategic audit, is the roadmap sustainable?
4. **Cognitive Load Mitigation:** At ${cognitiveLoad}% cognitive load, what tasks should be deferred or delegated?
5. **Recommended Actions:** Provide 3-5 specific, actionable recommendations to reduce drift risk.
6. **Sprint Rebalancing:** Should any tasks be moved between sprints to optimize flow?
7. **Dependency Health:** Are there circular or fragile dependency chains that need breaking?

Respond with structured analysis using headers and bullet points. Include a Mermaid diagram showing the critical path.`;
  }, [sprints, metrics, completedSprints, activeSprints, newTasksFromAudit, scopeExpansion, scheduleSlippage, cognitiveLoad, alertLevel]);

  // Build the Manus instruction prompt
  const manusPrompt = useMemo(() => {
    const highPrioritySprints = sprints
      .filter(s => s.status === 'active' || (s.status === 'planned' && s.priority === 'critical'))
      .sort((a, b) => {
        const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      });

    const nextTasks = highPrioritySprints.flatMap(s =>
      s.tasks
        .filter(t => t.status === 'pending' || t.status === 'in-progress')
        .map(t => `- [${s.id}] ${t.id}: ${t.title} (${t.status})`)
    ).slice(0, 15);

    const blockedTasks = sprints.flatMap(s =>
      s.tasks
        .filter(t => t.status === 'blocked')
        .map(t => `- [${s.id}] ${t.id}: ${t.title}`)
    );

    return `# Manus Execution Instruction — Quantum Tracker

## Context
You are continuing development on the Quantum Tracker (V0.2.31).
Current state: ${metrics.completedTasks}/${metrics.totalTasks} tasks completed (${metrics.overallProgress}%).
Alert level: ${alertLevel.toUpperCase()} | Cognitive load: ${cognitiveLoad}%

## Priority Execution Queue
${nextTasks.join('\n')}

${blockedTasks.length > 0 ? `## Blocked Tasks (Needs Unblocking)\n${blockedTasks.join('\n')}\n` : ''}
## Execution Rules
1. **Anti-Drift Protocol:** Before starting any task, validate it exists in the Quantum Tracker sprints.ts. If not, add it to the appropriate sprint.
2. **SSOT Compliance:** After completing each task, update the task status in sprints.ts and run the database seed.
3. **Version Tracking:** All changes must be reflected in the VersionChangelog and shared/version.ts.
4. **Documentation:** Every significant change requires a Mermaid diagram in the execution report.
5. **Error Capture:** If any error occurs during development, log it to the error_logs system with proper sprint/task mapping.
6. **Test Coverage:** Write vitest tests for all new server-side functionality.

## Workflow
1. Read the current sprint state from the Quantum Tracker dashboard
2. Pick the highest-priority pending task from the queue above
3. Implement the task following the Quantum Anti-Drift methodology
4. Update sprints.ts task status to 'completed'
5. Run \`pnpm test\` to verify no regressions
6. Save checkpoint with detailed description
7. Update the /documents page with execution report

## Success Criteria
- All implemented tasks marked as completed in sprints.ts
- No TypeScript errors
- All tests passing
- Version badge updated
- Execution report with Mermaid diagrams published to /documents`;
  }, [sprints, metrics, alertLevel, cognitiveLoad]);

  const handleCopy = useCallback(async (text: string, type: 'analysis' | 'prompt') => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === 'analysis') {
        setCopiedAnalysis(true);
        setTimeout(() => setCopiedAnalysis(false), 2000);
      } else {
        setCopiedPrompt(true);
        setTimeout(() => setCopiedPrompt(false), 2000);
      }
      toast.success(`${type === 'analysis' ? 'Analysis prompt' : 'Manus instruction'} copied to clipboard`);
    } catch {
      toast.error('Failed to copy to clipboard');
    }
  }, []);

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

        {/* Action Buttons — AI Analysis & Manus Instruction */}
        <div className="flex gap-2 pt-2 border-t border-border/30">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="flex-1 text-xs border-purple-500/30 text-purple-400 hover:bg-purple-500/10"
                onClick={() => setShowAnalysis(!showAnalysis)}
              >
                <Brain className="w-3.5 h-3.5 mr-1.5" />
                AI Analysis Prompt
                {showAnalysis ? <ChevronUp className="w-3 h-3 ml-auto" /> : <ChevronDown className="w-3 h-3 ml-auto" />}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs max-w-xs">
              Generate a comprehensive analysis prompt based on current drift metrics. Copy and paste into any AI assistant for strategic recommendations.
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="flex-1 text-xs border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10"
                onClick={() => setShowPrompt(!showPrompt)}
              >
                <Wand2 className="w-3.5 h-3.5 mr-1.5" />
                Manus Instruction
                {showPrompt ? <ChevronUp className="w-3 h-3 ml-auto" /> : <ChevronDown className="w-3 h-3 ml-auto" />}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs max-w-xs">
              Generate a ready-to-use Manus execution instruction with the priority task queue, anti-drift rules, and workflow steps.
            </TooltipContent>
          </Tooltip>
        </div>

        {/* Collapsible AI Analysis Prompt */}
        {showAnalysis && (
          <div className="space-y-2 animate-in slide-in-from-top-2 duration-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-purple-400">AI Analysis Prompt</span>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-xs text-muted-foreground hover:text-purple-400"
                onClick={() => handleCopy(analysisPrompt, 'analysis')}
              >
                {copiedAnalysis ? <Check className="w-3 h-3 mr-1 text-green-400" /> : <Copy className="w-3 h-3 mr-1" />}
                {copiedAnalysis ? 'Copied' : 'Copy'}
              </Button>
            </div>
            <div className="p-3 rounded-lg bg-purple-500/5 border border-purple-500/20 max-h-60 overflow-y-auto">
              <pre className="text-xs font-mono text-purple-300/80 whitespace-pre-wrap leading-relaxed">
                {analysisPrompt}
              </pre>
            </div>
          </div>
        )}

        {/* Collapsible Manus Instruction Prompt */}
        {showPrompt && (
          <div className="space-y-2 animate-in slide-in-from-top-2 duration-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">Manus Execution Instruction</span>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-xs text-muted-foreground hover:text-cyan-400"
                onClick={() => handleCopy(manusPrompt, 'prompt')}
              >
                {copiedPrompt ? <Check className="w-3 h-3 mr-1 text-green-400" /> : <Copy className="w-3 h-3 mr-1" />}
                {copiedPrompt ? 'Copied' : 'Copy'}
              </Button>
            </div>
            <div className="p-3 rounded-lg bg-cyan-500/5 border border-cyan-500/20 max-h-60 overflow-y-auto">
              <pre className="text-xs font-mono text-cyan-300/80 whitespace-pre-wrap leading-relaxed">
                {manusPrompt}
              </pre>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
