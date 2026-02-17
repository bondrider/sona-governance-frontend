import { PageHeader } from "@/components/PageHeader";
import { useAuth } from "@/_core/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSprintData, type Sprint, type Task } from "@/hooks/useSprintData";
import { getGapDescription, type GapDescription } from "@/lib/gapDescriptions";
import { cn } from "@/lib/utils";
import { GanttChart as GanttChartComponent } from "@/components/GanttChart";
import { SprintUATPanel } from "@/components/SprintUATPanel";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import {
  Activity, ArrowLeft, BarChart3, CheckCircle2, Circle, Clock, ExternalLink,
  GitBranch, Layers, Lock, Rocket, Zap, AlertTriangle, Target, Users,
  ChevronDown, ChevronUp, Brain, Copy, Check, Loader2, FileCode, Shield,
  Lightbulb, Beaker, Sparkles, X, FileDown, Briefcase, Code, FileText, Download
} from "lucide-react";

import { gapDescriptions } from "@/lib/gapDescriptions";
import { Link, useParams } from "wouter";
import { TaskComments, CommentCountBadge } from "@/components/TaskComments";
import { TaskPromptDialog } from "@/components/TaskPromptDialog";
import { useState, useCallback, useMemo, useEffect } from "react";
import { useAsyncJob } from "@/hooks/useAsyncJob";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";

const horizonConfig = {
  stabilization: { icon: Zap, color: 'text-red-400', borderColor: 'border-red-500/30', bgColor: 'bg-red-500/10', label: 'Stabilization' },
  consolidation: { icon: Layers, color: 'text-amber-400', borderColor: 'border-amber-500/30', bgColor: 'bg-amber-500/10', label: 'Consolidation' },
  evolution: { icon: Rocket, color: 'text-emerald-400', borderColor: 'border-emerald-500/30', bgColor: 'bg-emerald-500/10', label: 'Evolution' },
};

const priorityConfig = {
  critical: { label: 'CRITICAL', className: 'bg-red-500/20 text-red-400 border-red-500/40' },
  high: { label: 'HIGH', className: 'bg-orange-500/20 text-orange-400 border-orange-500/40' },
  medium: { label: 'MEDIUM', className: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/40' },
  low: { label: 'LOW', className: 'bg-slate-500/20 text-slate-400 border-slate-500/40' },
};

const statusConfig: Record<Task['status'], { icon: typeof CheckCircle2; color: string; label: string }> = {
  completed: { icon: CheckCircle2, color: 'text-green-400', label: 'Completed' },
  'in-progress': { icon: Clock, color: 'text-primary', label: 'In Progress' },
  blocked: { icon: Lock, color: 'text-red-400', label: 'Blocked' },
  pending: { icon: Circle, color: 'text-muted-foreground', label: 'Pending' },
  new: { icon: Sparkles, color: 'text-cyan-400', label: 'New' },
};

const gapTypeConfig: Record<GapDescription['type'], { color: string; borderColor: string; bgColor: string; icon: typeof AlertTriangle; label: string }> = {
  drift: { color: 'text-red-400', borderColor: 'border-red-500/50', bgColor: 'bg-red-500/5', icon: AlertTriangle, label: 'Architectural Drift' },
  recommendation: { color: 'text-cyan-400', borderColor: 'border-cyan-500/50', bgColor: 'bg-cyan-500/5', icon: Lightbulb, label: 'Strategic Recommendation' },
  insight: { color: 'text-purple-400', borderColor: 'border-purple-500/50', bgColor: 'bg-purple-500/5', icon: Brain, label: 'Deep Audit Insight' },
  gap: { color: 'text-orange-400', borderColor: 'border-orange-500/50', bgColor: 'bg-orange-500/5', icon: Target, label: 'Specification Gap' },
  patent: { color: 'text-emerald-400', borderColor: 'border-emerald-500/50', bgColor: 'bg-emerald-500/5', icon: Shield, label: 'IP Protection' },
  scientific: { color: 'text-amber-400', borderColor: 'border-amber-500/50', bgColor: 'bg-amber-500/5', icon: Beaker, label: 'Scientific Framework' },
};

const severityConfig = {
  critical: { className: 'bg-red-500/20 text-red-400 border-red-500/40' },
  high: { className: 'bg-orange-500/20 text-orange-400 border-orange-500/40' },
  medium: { className: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/40' },
  low: { className: 'bg-slate-500/20 text-slate-400 border-slate-500/40' },
};

function TaskStatusBadge({ status }: { status: Task['status'] }) {
  const config = statusConfig[status];
  const Icon = config.icon;
  return (
    <div className={cn("flex items-center gap-1.5 text-sm", config.color)}>
      <Icon className="w-4 h-4" />
      <span>{config.label}</span>
    </div>
  );
}

function DependencyGraph({ sprint }: { sprint: Sprint }) {
  const { sprints, getSprintDependencies } = useSprintData();
  const deps = getSprintDependencies(sprint.id);
  const dependents = sprints.filter(s => s.dependencies?.includes(sprint.id));

  if (deps.length === 0 && dependents.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <GitBranch className="w-8 h-8 mx-auto mb-2 opacity-50" />
        <p>No dependencies or dependents</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {deps.length > 0 && (
        <div>
          <h4 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
            <Lock className="w-4 h-4" />
            Blocked By ({deps.length})
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {deps.map(dep => (
              <Link key={dep.id} href={`/sprint/${dep.id}`}>
                <div className="glass-panel rounded-lg p-4 hover:border-primary/40 transition-all cursor-pointer">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">{dep.id}</span>
                      <span className="font-display font-bold text-sm">{dep.name}</span>
                    </div>
                    <span className="text-primary font-mono text-sm font-bold">{dep.progress}%</span>
                  </div>
                  <Progress value={dep.progress} className="h-1.5" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {dependents.length > 0 && (
        <div>
          <h4 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
            <Target className="w-4 h-4" />
            Unlocks ({dependents.length})
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {dependents.map(dep => (
              <Link key={dep.id} href={`/sprint/${dep.id}`}>
                <div className="glass-panel rounded-lg p-4 hover:border-primary/40 transition-all cursor-pointer">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">{dep.id}</span>
                      <span className="font-display font-bold text-sm">{dep.name}</span>
                    </div>
                    <Badge variant="outline" className="text-[10px]">
                      {dep.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2">{dep.focus}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// ENHANCED GAP CARD — Expandable with detailed info + prompt generation
// ═══════════════════════════════════════════════════════

function GapCard({ gapId, sprint }: { gapId: string; sprint: Sprint }) {
  const [expanded, setExpanded] = useState(false);
  const [generatedPrompt, setGeneratedPrompt] = useState<{
    prompt: string; title: string; methodology: string; scientificRationale: string;
    geniusInspiration: string; estimatedComplexity: string; prerequisites: string[];
    validationSteps: string[]; antiDriftChecks: string[];
  } | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const gap = getGapDescription(gapId);
  const typeConfig = gapTypeConfig[gap.type];
  const TypeIcon = typeConfig.icon;
  const severity = severityConfig[gap.severity];

  const savePromptMut = trpc.promptHistory.save.useMutation();
  const updateStatusMut = trpc.promptHistory.updateStatus.useMutation();
  const [savedPromptId, setSavedPromptId] = useState<number | null>(null);

  // ASYNC JOB PATTERN: Use useAsyncJob for proxy-timeout-resilient LLM calls
  const asyncJob = useAsyncJob<{
    prompt: string; title: string; methodology: string; scientificRationale: string;
    geniusInspiration: string; estimatedComplexity: string; prerequisites: string[];
    validationSteps: string[]; antiDriftChecks: string[];
    generatedAt: string;
  }>();

  const generateMut = trpc.context.generateGapPrompt.useMutation();

  // When async job completes, update the prompt state and auto-save
  useEffect(() => {
    if (asyncJob.status === 'completed' && asyncJob.data) {
      setGeneratedPrompt(asyncJob.data);
      toast.success('Genius-mode prompt generated');
      // Auto-save to prompt history
      savePromptMut.mutate({
        gapId: gap.id,
        sprintId: sprint.id,
        title: asyncJob.data.title,
        prompt: asyncJob.data.prompt,
        methodology: asyncJob.data.methodology,
        scientificRationale: asyncJob.data.scientificRationale,
        geniusInspiration: asyncJob.data.geniusInspiration,
        estimatedComplexity: asyncJob.data.estimatedComplexity,
        prerequisites: asyncJob.data.prerequisites,
        validationSteps: asyncJob.data.validationSteps,
        antiDriftChecks: asyncJob.data.antiDriftChecks,
      }, {
        onSuccess: (result: any) => {
          if (result?.insertId) setSavedPromptId(Number(result.insertId));
        },
      });
    }
    if (asyncJob.status === 'failed') {
      toast.error('Failed to generate prompt');
    }
  }, [asyncJob.status, asyncJob.data]);

  const handleGeneratePrompt = () => {
    asyncJob.submit(() => generateMut.mutateAsync({
      gapId: gap.id,
      gapTitle: gap.title,
      gapDescription: gap.description,
      gapImpact: gap.impact,
      gapResolutionPath: gap.resolutionPath,
      gapScientificBasis: gap.scientificBasis,
      gapRelatedFiles: gap.relatedFiles,
      gapRelatedAgents: gap.relatedAgents,
      sprintId: sprint.id,
      sprintName: sprint.name,
      sprintFocus: sprint.focus,
    }));
  };

  const copyToClipboard = useCallback((text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedPrompt(true);
    toast.success('Prompt copied to clipboard');
    setTimeout(() => setCopiedPrompt(false), 2000);
    // Update status to 'copied' in prompt history
    if (savedPromptId) {
      updateStatusMut.mutate({ id: savedPromptId, status: 'copied' });
    }
  }, [savedPromptId, updateStatusMut]);

  return (
    <div className={cn(
      "glass-panel rounded-xl border-l-4 transition-all",
      typeConfig.borderColor,
      expanded && "ring-1 ring-white/10"
    )}>
      {/* Header — always visible */}
      <div
        className="p-4 cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="outline" className={cn("text-xs", typeConfig.color, typeConfig.bgColor, typeConfig.borderColor)}>
                <TypeIcon className="w-3 h-3 mr-1" />
                {gap.id}
              </Badge>
              <Badge variant="outline" className={cn("text-[10px]", severity.className)}>
                {gap.severity.toUpperCase()}
              </Badge>
              <Badge variant="outline" className="text-[10px] border-white/10 text-muted-foreground">
                {typeConfig.label}
              </Badge>
            </div>
            <h4 className="font-bold text-sm text-foreground">{gap.title}</h4>
            <p className="text-xs text-muted-foreground line-clamp-2">{gap.description.slice(0, 150)}...</p>
          </div>
          <Button variant="ghost" size="sm" className="shrink-0 text-muted-foreground h-8 w-8 p-0">
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </Button>
        </div>
      </div>

      {/* Expanded Content */}
      {expanded && (
        <div className="px-4 pb-4 space-y-4 border-t border-white/5 pt-4">
          {/* Full Description */}
          <div className="space-y-1">
            <h5 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <AlertTriangle className="w-3 h-3" /> Problem Description
            </h5>
            <p className="text-sm text-foreground leading-relaxed">{gap.description}</p>
          </div>

          {/* Codebase Location */}
          <div className="space-y-1">
            <h5 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <FileCode className="w-3 h-3" /> Codebase Location
            </h5>
            <p className="text-sm text-cyan-400 font-mono">{gap.codebaseLocation}</p>
          </div>

          {/* Impact */}
          <div className="space-y-1">
            <h5 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Zap className="w-3 h-3" /> Impact
            </h5>
            <p className="text-sm text-foreground leading-relaxed">{gap.impact}</p>
          </div>

          {/* Resolution Path */}
          <div className="space-y-1">
            <h5 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Target className="w-3 h-3" /> Resolution Path
            </h5>
            <p className="text-sm text-foreground leading-relaxed">{gap.resolutionPath}</p>
          </div>

          {/* Scientific Basis */}
          <div className="space-y-1">
            <h5 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Beaker className="w-3 h-3" /> Scientific Basis
            </h5>
            <p className="text-sm text-amber-300/90 leading-relaxed italic">{gap.scientificBasis}</p>
          </div>

          {/* Related Agents & Files */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {gap.relatedAgents.length > 0 && (
              <div className="space-y-1">
                <h5 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Related Agents</h5>
                <div className="flex flex-wrap gap-1">
                  {gap.relatedAgents.map(agent => (
                    <Badge key={agent} variant="outline" className="text-[10px] border-purple-500/30 text-purple-400 bg-purple-500/5">
                      {agent}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            {gap.relatedFiles.length > 0 && (
              <div className="space-y-1">
                <h5 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Related Files</h5>
                <div className="flex flex-wrap gap-1">
                  {gap.relatedFiles.map(file => (
                    <Badge key={file} variant="outline" className="text-[10px] border-cyan-500/30 text-cyan-400 bg-cyan-500/5 font-mono">
                      {file}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Generate Realignment Prompt Button */}
          <div className="pt-2 border-t border-white/5">
            <Button
              onClick={handleGeneratePrompt}
              disabled={asyncJob.isLoading}
              size="sm"
              className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 text-white border-0"
            >
              {asyncJob.isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Sparkles className="w-4 h-4 mr-2" />
              )}
              {asyncJob.isLoading ? (asyncJob.progress || 'Generating Genius-Mode Prompt...') : 'Generate Realignment Prompt for Manus'}
            </Button>
            <p className="text-[10px] text-muted-foreground mt-1">
              Uses CoT + ToT + ReAct methodologies, 8 scientific disciplines, and genius-inspired prompt engineering
            </p>
          </div>

          {/* Generated Prompt Display */}
          {generatedPrompt && (
            <div className="space-y-3 border border-green-500/20 rounded-xl p-4 bg-green-500/5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-green-400" />
                  <span className="text-sm font-bold text-green-400">{generatedPrompt.title}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyToClipboard(generatedPrompt.prompt)}
                    className="border-green-500/30 text-green-400 hover:bg-green-500/10 h-7 text-xs"
                  >
                    {copiedPrompt ? <Check className="w-3 h-3 mr-1" /> : <Copy className="w-3 h-3 mr-1" />}
                    {copiedPrompt ? 'Copied!' : 'Copy Prompt'}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setGeneratedPrompt(null)}
                    className="text-muted-foreground h-7 w-7 p-0"
                  >
                    <X className="w-3 h-3" />
                  </Button>
                </div>
              </div>

              {/* Prompt Text */}
              <textarea
                value={generatedPrompt.prompt}
                onChange={(e) => setGeneratedPrompt({ ...generatedPrompt, prompt: e.target.value })}
                rows={10}
                className="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-xs text-foreground font-mono leading-relaxed"
              />

              {/* Methodology & Rationale */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="space-y-1">
                  <span className="font-bold text-purple-400 flex items-center gap-1">
                    <Brain className="w-3 h-3" /> Methodology
                  </span>
                  <p className="text-muted-foreground">{generatedPrompt.methodology}</p>
                </div>
                <div className="space-y-1">
                  <span className="font-bold text-amber-400 flex items-center gap-1">
                    <Beaker className="w-3 h-3" /> Scientific Rationale
                  </span>
                  <p className="text-muted-foreground">{generatedPrompt.scientificRationale}</p>
                </div>
                <div className="space-y-1">
                  <span className="font-bold text-cyan-400 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> Genius Inspiration
                  </span>
                  <p className="text-muted-foreground">{generatedPrompt.geniusInspiration}</p>
                </div>
              </div>

              {/* Anti-Drift Checks */}
              {generatedPrompt.antiDriftChecks.length > 0 && (
                <div className="space-y-1">
                  <span className="text-xs font-bold text-red-400 flex items-center gap-1">
                    <Shield className="w-3 h-3" /> Anti-Drift Checks
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {generatedPrompt.antiDriftChecks.map((check, i) => (
                      <Badge key={i} variant="outline" className="text-[10px] border-red-500/30 text-red-400 bg-red-500/5">
                        {check}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <p className="text-[10px] text-muted-foreground">
                Edit the prompt above if needed, then copy and paste it into a new Manus dialogue to resolve {gap.id}.
                Complexity: <span className="font-bold text-foreground">{generatedPrompt.estimatedComplexity}</span>
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// REPORTS PANEL — PDF Generation with Mermaid Diagrams
// ═══════════════════════════════════════════════════════

const reportTypes = [
  {
    id: 'executive' as const,
    title: 'Executive Summary',
    description: 'High-level strategic overview for C-level stakeholders. Focuses on business impact, KPIs, and key decisions required.',
    icon: Briefcase,
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/10',
    borderColor: 'border-purple-500/30',
  },
  {
    id: 'technical' as const,
    title: 'Technical Report',
    description: 'Architecture & code details for engineering teams. Includes file paths, module analysis, and refactoring recommendations.',
    icon: Code,
    color: 'text-cyan-400',
    bgColor: 'bg-cyan-500/10',
    borderColor: 'border-cyan-500/30',
  },
  {
    id: 'detailed' as const,
    title: 'Detailed Report',
    description: 'Comprehensive report with all data, analysis, and recommendations. The definitive reference document.',
    icon: FileText,
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/10',
    borderColor: 'border-blue-500/30',
  },
  {
    id: 'project-management' as const,
    title: 'Project Management',
    description: 'Timeline, risks, dependencies, and resource allocation. Includes RAID log and earned value metrics.',
    icon: BarChart3,
    color: 'text-amber-400',
    bgColor: 'bg-amber-500/10',
    borderColor: 'border-amber-500/30',
  },
];

function ReportsPanel({ sprint, effectiveTasks }: { sprint: Sprint; effectiveTasks: Task[] }) {
  const { sprints } = useSprintData();
  const [selectedReport, setSelectedReport] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [generatedReport, setGeneratedReport] = useState<{
    pdfUrl: string;
    markdownContent: string;
    reportType: string;
    generatedAt: string;
  } | null>(null);

  const generateReportMutation = trpc.reports.generate.useMutation({
    onSuccess: (data) => {
      setGeneratedReport({
        pdfUrl: data.pdfUrl,
        markdownContent: data.markdownContent,
        reportType: data.reportType,
        generatedAt: data.generatedAt,
      });
      setGenerating(false);
      toast.success('Report generated successfully!');
    },
    onError: (err) => {
      setGenerating(false);
      toast.error(`Report generation failed: ${err.message}`);
    },
  });

  const handleGenerate = useCallback((reportType: string) => {
    setSelectedReport(reportType);
    setGenerating(true);
    setGeneratedReport(null);

    // Build gaps data from sprint
    const gapsData = sprint.gapsResolved.map(gapId => {
      const gap = gapDescriptions[gapId];
      if (!gap) return { id: gapId, type: 'unknown', title: gapId, severity: 'medium', description: '', impact: '', resolutionPath: '' };
      return {
        id: gap.id,
        type: gap.type,
        title: gap.title,
        severity: gap.severity,
        description: gap.description,
        impact: gap.impact,
        resolutionPath: gap.resolutionPath,
      };
    });

    // Build task overrides from effective tasks that differ from original
    const taskOverrides = effectiveTasks
      .filter(t => {
        const original = sprint.tasks.find(ot => ot.id === t.id);
        return original && original.status !== t.status;
      })
      .map(t => ({ taskId: t.id, status: t.status }));

    generateReportMutation.mutate({
      reportType: reportType as any,
      sprintId: sprint.id,
      sprintData: {
        id: sprint.id,
        name: sprint.name,
        focus: sprint.focus,
        status: sprint.status,
        progress: sprint.progress,
        horizon: sprint.horizon,
        priority: sprint.priority,
        tasks: effectiveTasks.map(t => ({ id: t.id, title: t.title, status: t.status, assignee: t.assignee, source: t.source })),
        gapsResolved: sprint.gapsResolved,
        dependencies: sprint.dependencies,
        startDate: sprint.startDate,
        endDate: sprint.endDate,
      },
      allSprintsData: sprints.map(s => ({
        id: s.id, name: s.name, focus: s.focus, status: s.status, progress: s.progress,
        horizon: s.horizon, priority: s.priority, tasks: s.tasks, gapsResolved: s.gapsResolved,
        dependencies: s.dependencies, startDate: s.startDate, endDate: s.endDate,
      })),
      gapsData,
      taskOverrides: taskOverrides.length > 0 ? taskOverrides : undefined,
    });
  }, [sprint, effectiveTasks, generateReportMutation]);

  return (
    <Card className="glass-card">
      <CardHeader>
        <CardTitle className="text-lg font-display flex items-center gap-2">
          <FileDown className="w-5 h-5 text-primary" />
          Report Generator
        </CardTitle>
        <p className="text-sm text-muted-foreground mt-1">
          Generate professional PDF reports with Mermaid diagrams for Sprint {sprint.id}.
          Each report type is tailored for a specific audience and includes AI-generated analysis.
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Report Type Selector */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reportTypes.map(rt => {
            const Icon = rt.icon;
            const isSelected = selectedReport === rt.id;
            const isGenerating = generating && isSelected;
            return (
              <div
                key={rt.id}
                className={cn(
                  "glass-panel rounded-xl p-5 cursor-pointer transition-all border-l-4",
                  rt.borderColor,
                  isSelected && "ring-1 ring-primary/50",
                  isGenerating && "opacity-70 pointer-events-none"
                )}
                onClick={() => !generating && handleGenerate(rt.id)}
              >
                <div className="flex items-start gap-3">
                  <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center shrink-0", rt.bgColor)}>
                    <Icon className={cn("w-5 h-5", rt.color)} />
                  </div>
                  <div className="flex-1 space-y-1">
                    <h4 className="font-bold text-sm text-foreground">{rt.title}</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">{rt.description}</p>
                  </div>
                  {isGenerating && <Loader2 className="w-5 h-5 animate-spin text-primary shrink-0" />}
                </div>
              </div>
            );
          })}
        </div>

        {/* Generation Progress */}
        {generating && (
          <div className="glass-panel rounded-xl p-6 text-center space-y-3">
            <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" />
            <h4 className="font-bold text-sm">Generating {reportTypes.find(r => r.id === selectedReport)?.title}...</h4>
            <p className="text-xs text-muted-foreground">
              AI is analyzing sprint data, generating Mermaid diagrams, and composing the report.
              This may take 15–30 seconds.
            </p>
          </div>
        )}

        {/* Generated Report Result */}
        {generatedReport && !generating && (
          <div className="glass-panel rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-green-400" />
                <div>
                  <h4 className="font-bold text-sm text-foreground">
                    {reportTypes.find(r => r.id === generatedReport.reportType)?.title} — Ready
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    Generated at {new Date(generatedReport.generatedAt).toLocaleString()}
                  </p>
                </div>
              </div>
              {generatedReport.pdfUrl && (
                <a
                  href={generatedReport.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex"
                >
                  <Button variant="default" size="sm" className="gap-1.5">
                    <Download className="w-4 h-4" />
                    Download PDF
                  </Button>
                </a>
              )}
            </div>

            {/* Markdown Preview */}
            <div className="border border-white/10 rounded-lg p-4 max-h-[500px] overflow-y-auto">
              <div className="prose prose-invert prose-sm max-w-none">
                <pre className="whitespace-pre-wrap text-xs text-muted-foreground font-mono leading-relaxed">
                  {generatedReport.markdownContent.slice(0, 3000)}
                  {generatedReport.markdownContent.length > 3000 && '\n\n... (truncated — download PDF for full report)'}
                </pre>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ═══════════════════════════════════════════════════════
// MAIN SPRINT DETAIL PAGE
// ═══════════════════════════════════════════════════════

export default function SprintDetail() {
  const { sprints, isLoading: sprintsLoading } = useSprintData();
  const params = useParams<{ id: string }>();
  const sprintId = params.id?.toUpperCase() || '';
  const sprint = sprints.find(s => s.id === sprintId);

  // ── ALL HOOKS MUST BE CALLED BEFORE ANY CONDITIONAL RETURN ──
  // ── Task Status Overrides from DB ──
  const overridesQuery = trpc.taskStatus.bySprint.useQuery(
    { sprintId },
    { staleTime: 5000, enabled: !!sprint }
  );
  const utils = trpc.useUtils();
  const updateStatusMutation = trpc.taskStatus.update.useMutation({
    onMutate: async (variables) => {
      await utils.taskStatus.bySprint.cancel({ sprintId });
      const prev = utils.taskStatus.bySprint.getData({ sprintId });
      utils.taskStatus.bySprint.setData({ sprintId }, (old) => {
        if (!old) return [{ id: 0, taskId: variables.taskId, sprintId: variables.sprintId, status: variables.status, previousStatus: variables.previousStatus || null, updatedAt: new Date(), updatedBy: 'you' }];
        const existing = old.find(o => o.taskId === variables.taskId);
        if (existing) return old.map(o => o.taskId === variables.taskId ? { ...o, status: variables.status, previousStatus: variables.previousStatus || null } : o);
        return [...old, { id: 0, taskId: variables.taskId, sprintId: variables.sprintId, status: variables.status, previousStatus: variables.previousStatus || null, updatedAt: new Date(), updatedBy: 'you' }];
      });
      return { prev };
    },
    onError: (_err, _vars, context) => {
      if (context?.prev) utils.taskStatus.bySprint.setData({ sprintId }, context.prev);
      toast.error('Failed to update task status');
    },
    onSettled: () => {
      utils.taskStatus.bySprint.invalidate({ sprintId });
    },
    onSuccess: (data) => {
      toast.success(`Task ${data.taskId} → ${data.newStatus}`);
    },
  });

  // Build effective task list merging SSOT + DB overrides
  const effectiveTasks = useMemo(() => {
    if (!sprint) return [];
    const overrides = overridesQuery.data || [];
    return sprint.tasks.map(task => {
      const override = overrides.find(o => o.taskId === task.id);
      return override ? { ...task, status: override.status as Task['status'] } : task;
    });
  }, [sprint, overridesQuery.data]);

  // ── Bulk Status Update ──
  const [selectedTasks, setSelectedTasks] = useState<Set<string>>(new Set());
  const [bulkMode, setBulkMode] = useState(false);
  const [promptDialogOpen, setPromptDialogOpen] = useState(false);
  const [promptDialogTask, setPromptDialogTask] = useState<Task | null>(null);

  const toggleTask = useCallback((taskId: string) => {
    setSelectedTasks(prev => {
      const next = new Set(prev);
      if (next.has(taskId)) next.delete(taskId);
      else next.add(taskId);
      return next;
    });
  }, []);

  const toggleAll = useCallback(() => {
    if (selectedTasks.size === effectiveTasks.length) {
      setSelectedTasks(new Set());
    } else {
      setSelectedTasks(new Set(effectiveTasks.map(t => t.id)));
    }
  }, [effectiveTasks, selectedTasks.size]);

  const bulkUpdateStatus = useCallback((newStatus: Task['status']) => {
    if (!sprint) return;
    const tasksToUpdate = effectiveTasks.filter(t => selectedTasks.has(t.id) && t.status !== newStatus);
    if (tasksToUpdate.length === 0) {
      toast.info('No tasks to update — all selected tasks already have this status.');
      return;
    }
    for (const task of tasksToUpdate) {
      updateStatusMutation.mutate({
        taskId: task.id,
        sprintId: sprint.id,
        status: newStatus,
        previousStatus: task.status,
      });
    }
    toast.success(`Bulk update: ${tasksToUpdate.length} tasks → ${newStatus}`);
    setSelectedTasks(new Set());
    setBulkMode(false);
  }, [effectiveTasks, selectedTasks, sprint, updateStatusMutation]);

  // ── CONDITIONAL RETURNS AFTER ALL HOOKS ──
  if (sprintsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading sprint data...</p>
        </div>
      </div>
    );
  }

  if (!sprint) {
    return (
      <>
        <div className="container py-16 text-center">
          <h1 className="text-4xl font-display font-bold mb-4">Sprint Not Found</h1>
          <p className="text-muted-foreground mb-8">Sprint "{sprintId}" does not exist in the SSOT.</p>
          <Link href="/">
            <Button variant="outline">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </>
    );
  }

  const horizon = horizonConfig[sprint.horizon];
  const priority = priorityConfig[sprint.priority];
  const HorizonIcon = horizon.icon;
  const completedTasks = effectiveTasks.filter(t => t.status === 'completed').length;
  const inProgressTasks = effectiveTasks.filter(t => t.status === 'in-progress').length;
  const blockedTasks = effectiveTasks.filter(t => t.status === 'blocked').length;
  const pendingTasks = effectiveTasks.filter(t => t.status === 'pending').length;
  const newTasks = effectiveTasks.filter(t => t.source).length;
  const originalTasks = effectiveTasks.length - newTasks;
  const effectiveProgress = effectiveTasks.length > 0 ? Math.round((completedTasks / effectiveTasks.length) * 100) : 0;

  return (
    <>
      {/* Header */}
      <PageHeader title="SPRINT DETAIL" />

      <main className="flex-1 container py-8 space-y-8">
        {/* Sprint Hero */}
        <div className="glass-panel rounded-xl p-8">
          <div className="flex flex-col md:flex-row gap-6 items-start">
            <div className="flex-1 space-y-4">
              {/* Badges Row */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-lg text-muted-foreground bg-muted px-3 py-1 rounded">
                  {sprint.id}
                </span>
                <Badge variant="outline" className={cn("text-xs h-6", horizon.borderColor, horizon.color, horizon.bgColor)}>
                  <HorizonIcon className="w-3.5 h-3.5 mr-1" />
                  {horizon.label}
                </Badge>
                <Badge variant="outline" className={cn("text-xs h-6", priority.className)}>
                  {priority.label}
                </Badge>
                {sprint.status === 'active' && (
                  <Badge variant="default" className="bg-primary text-primary-foreground animate-pulse text-xs h-6">
                    ACTIVE
                  </Badge>
                )}
                {sprint.status === 'completed' && (
                  <Badge variant="secondary" className="bg-green-500/20 text-green-400 border-green-500/30 text-xs h-6">
                    COMPLETED
                  </Badge>
                )}
              </div>

              <h1 className="text-3xl md:text-4xl font-display font-bold tracking-tight">
                {sprint.name}
              </h1>
              <p className="text-lg text-muted-foreground max-w-3xl">
                {sprint.focus}
              </p>

              {/* Date Range */}
              {(sprint.startDate || sprint.endDate) && (
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  {sprint.startDate && <span>Start: <span className="font-mono text-foreground">{sprint.startDate}</span></span>}
                  {sprint.endDate && <span>End: <span className="font-mono text-foreground">{sprint.endDate}</span></span>}
                </div>
              )}

              {/* Approval Gate Link */}
              <Link href={`/sprint-approval/${sprint.id}`}>
                <Button variant="outline" size="sm" className="gap-2 border-primary/30 text-primary hover:bg-primary/10">
                  <Shield className="w-4 h-4" />
                  Approval Gate
                </Button>
              </Link>
            </div>

            {/* Progress Ring */}
            <div className="text-center shrink-0">
              <div className="relative w-32 h-32">
                <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
                  <circle cx="60" cy="60" r="50" fill="none" stroke="currentColor" strokeWidth="8" className="text-muted/30" />
                  <circle
                    cx="60" cy="60" r="50" fill="none" stroke="currentColor" strokeWidth="8"
                    strokeDasharray={`${effectiveProgress * 3.14} ${314 - effectiveProgress * 3.14}`}
                    strokeLinecap="round"
                    className="text-primary"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-3xl font-mono font-bold text-primary">{effectiveProgress}%</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2 uppercase tracking-wider">Overall Progress</p>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
          <div className="glass-panel rounded-lg p-4 text-center">
            <div className="text-2xl font-mono font-bold text-foreground">{sprint.tasks.length}</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Total Tasks</div>
          </div>
          <div className="glass-panel rounded-lg p-4 text-center">
            <div className="text-2xl font-mono font-bold text-green-400">{completedTasks}</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Completed</div>
          </div>
          <div className="glass-panel rounded-lg p-4 text-center">
            <div className="text-2xl font-mono font-bold text-primary">{inProgressTasks}</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">In Progress</div>
          </div>
          <div className="glass-panel rounded-lg p-4 text-center">
            <div className="text-2xl font-mono font-bold text-muted-foreground">{pendingTasks}</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Pending</div>
          </div>
          <div className="glass-panel rounded-lg p-4 text-center">
            <div className="text-2xl font-mono font-bold text-red-400">{blockedTasks}</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Blocked</div>
          </div>
          <div className="glass-panel rounded-lg p-4 text-center">
            <div className="text-2xl font-mono font-bold text-cyan-400">{newTasks}</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">From Audit</div>
          </div>
        </div>

        {/* Tabs: Tasks, Dependencies, Gaps */}
        <Tabs defaultValue="tasks" className="w-full">
          <TabsList className="glass-panel w-full md:w-auto">
            <TabsTrigger value="tasks" className="gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Tasks ({sprint.tasks.length})
            </TabsTrigger>
            <TabsTrigger value="dependencies" className="gap-1.5">
              <GitBranch className="w-4 h-4" />
              Dependencies
            </TabsTrigger>
            <TabsTrigger value="gantt" className="gap-1.5">
              <BarChart3 className="w-4 h-4" />
              Gantt View
            </TabsTrigger>
            <TabsTrigger value="gaps" className="gap-1.5">
              <AlertTriangle className="w-4 h-4" />
              Gaps & Recommendations ({sprint.gapsResolved.length})
            </TabsTrigger>
            <TabsTrigger value="reports" className="gap-1.5">
              <FileDown className="w-4 h-4" />
              Reports
            </TabsTrigger>
            <TabsTrigger value="uat" className="gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              UAT
            </TabsTrigger>
          </TabsList>

          {/* Tasks Tab */}
          <TabsContent value="tasks" className="mt-6">
            <Card className="glass-card">
              <CardContent className="pt-6">
                {/* Bulk Action Bar */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <Button
                      variant={bulkMode ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => {
                        setBulkMode(!bulkMode);
                        if (bulkMode) setSelectedTasks(new Set());
                      }}
                      className="text-xs"
                    >
                      {bulkMode ? (
                        <><X className="w-3 h-3 mr-1" /> Cancel Bulk</>  
                      ) : (
                        <><CheckCircle2 className="w-3 h-3 mr-1" /> Bulk Update</>  
                      )}
                    </Button>
                    {bulkMode && selectedTasks.size > 0 && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">{selectedTasks.size} selected →</span>
                        {(['new', 'pending', 'in-progress', 'completed', 'blocked'] as const).map(s => {
                          const cfg = statusConfig[s];
                          const Icon = cfg.icon;
                          return (
                            <Button
                              key={s}
                              variant="outline"
                              size="sm"
                              className={cn("text-xs gap-1 h-7", cfg.color)}
                              onClick={() => bulkUpdateStatus(s)}
                            >
                              <Icon className="w-3 h-3" />
                              {cfg.label}
                            </Button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                <Table>
                  <TableHeader>
                    <TableRow className="border-white/5">
                      {bulkMode && (
                        <TableHead className="w-[40px]">
                          <Checkbox
                            checked={selectedTasks.size === effectiveTasks.length && effectiveTasks.length > 0}
                            onCheckedChange={toggleAll}
                          />
                        </TableHead>
                      )}
                      <TableHead className="w-[80px]">ID</TableHead>
                      <TableHead>Task</TableHead>
                      <TableHead className="w-[120px]">Status</TableHead>
                      <TableHead className="w-[100px]">Assignee</TableHead>
                      <TableHead className="w-[80px]">Source</TableHead>
                      <TableHead className="w-[50px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {effectiveTasks.map((task) => (
                      <TableRow key={task.id} className={cn(
                        "border-white/5",
                        task.status === 'in-progress' && "bg-primary/5",
                        task.status === 'blocked' && "bg-red-500/5",
                        task.status === 'completed' && "opacity-60",
                        selectedTasks.has(task.id) && "bg-primary/10"
                      )}>
                        {bulkMode && (
                          <TableCell>
                            <Checkbox
                              checked={selectedTasks.has(task.id)}
                              onCheckedChange={() => toggleTask(task.id)}
                            />
                          </TableCell>
                        )}
                        <TableCell className="font-mono text-xs text-muted-foreground">{task.id}</TableCell>
                        <TableCell className={cn(
                          "font-medium",
                          task.status === 'completed' && "line-through text-muted-foreground"
                        )}>
                          <div>
                            <div className="flex items-center gap-2">
                              <span>{task.title}</span>
                              <CommentCountBadge taskId={task.id} sprintId={sprint.id} />
                            </div>
                            <TaskComments taskId={task.id} sprintId={sprint.id} taskTitle={task.title} />
                          </div>
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button className="flex items-center gap-1.5 text-sm cursor-pointer hover:opacity-80 transition-opacity">
                                <TaskStatusBadge status={task.status} />
                                <ChevronDown className="w-3 h-3 text-muted-foreground" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start" className="w-44">
                              {(['new', 'pending', 'in-progress', 'completed', 'blocked'] as const).map(s => {
                                const cfg = statusConfig[s];
                                const Icon = cfg.icon;
                                return (
                                  <DropdownMenuItem
                                    key={s}
                                    disabled={task.status === s}
                                    onClick={() => updateStatusMutation.mutate({
                                      taskId: task.id,
                                      sprintId: sprint.id,
                                      status: s,
                                      previousStatus: task.status,
                                    })}
                                    className={cn("gap-2 text-sm", task.status === s && "opacity-50")}
                                  >
                                    <Icon className={cn("w-4 h-4", cfg.color)} />
                                    <span className={cfg.color}>{cfg.label}</span>
                                    {task.status === s && <Check className="w-3 h-3 ml-auto text-muted-foreground" />}
                                  </DropdownMenuItem>
                                );
                              })}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                        <TableCell>
                          {task.assignee ? (
                            <div className="flex items-center gap-1 text-sm">
                              <Users className="w-3 h-3 text-muted-foreground" />
                              <span>{task.assignee}</span>
                            </div>
                          ) : (
                            <span className="text-muted-foreground text-xs">Unassigned</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {task.source ? (
                            <Badge variant="outline" className="text-[10px] border-cyan-500/30 text-cyan-400 bg-cyan-500/5">
                              {task.source}
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground text-xs">Original</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0 hover:bg-primary/10"
                            title="Generate Manus Prompt"
                            onClick={() => {
                              setPromptDialogTask(task);
                              setPromptDialogOpen(true);
                            }}
                          >
                            <Sparkles className="w-3.5 h-3.5 text-primary/70 hover:text-primary" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                {/* Task Source Summary */}
                <div className="mt-4 pt-4 border-t border-white/5 flex items-center gap-4 text-xs text-muted-foreground">
                  <span>{originalTasks} original tasks</span>
                  <Separator orientation="vertical" className="h-4" />
                  <span className="text-cyan-400">{newTasks} from strategic audit</span>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Dependencies Tab */}
          <TabsContent value="dependencies" className="mt-6">
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="text-lg font-display flex items-center gap-2">
                  <GitBranch className="w-5 h-5 text-primary" />
                  Dependency Graph for {sprint.id}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <DependencyGraph sprint={sprint} />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Gantt Chart Tab */}
          <TabsContent value="gantt" className="mt-6">
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="text-lg font-display flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-primary" />
                  Gantt Timeline — {sprint.id} Context
                </CardTitle>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <GanttChartComponent currentSprint={sprint} />
              </CardContent>
            </Card>
          </TabsContent>

          {/* ENHANCED Gaps & Recommendations Tab */}
          <TabsContent value="gaps" className="mt-6">
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="text-lg font-display flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-primary" />
                  Gaps & Recommendations — Detailed Analysis
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  Each gap includes a detailed explanation, scientific basis, and a "Generate Realignment Prompt" button
                  that uses genius-mode prompt engineering (CoT, ToT, ReAct + 8 scientific disciplines) to create
                  a Manus-ready prompt for resolving the issue.
                </p>
              </CardHeader>
              <CardContent>
                {sprint.gapsResolved.length > 0 ? (
                  <div className="space-y-3">
                    {sprint.gapsResolved.map(gapId => (
                      <GapCard key={gapId} gapId={gapId} sprint={sprint} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p>No specific gaps or recommendations assigned to this sprint</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          {/* Reports Tab */}
          <TabsContent value="reports" className="mt-6">
            <ReportsPanel sprint={sprint} effectiveTasks={effectiveTasks} />
          </TabsContent>

          {/* UAT Tab */}
          <TabsContent value="uat" className="mt-6">
            <SprintUATPanel sprintId={sprint.id} />
          </TabsContent>

        </Tabs>
      </main>

      {/* Task Prompt Generator Dialog */}
      {promptDialogTask && sprint && (
        <TaskPromptDialog
          open={promptDialogOpen}
          onOpenChange={setPromptDialogOpen}
          task={promptDialogTask}
          sprint={sprint}
        />
      )}
    </>
  );
}
