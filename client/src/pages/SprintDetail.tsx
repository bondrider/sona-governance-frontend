import { useAuth } from "@/_core/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { sprints, getSprintDependencies, type Sprint, type Task } from "@/lib/sprints";
import { getGapDescription, type GapDescription } from "@/lib/gapDescriptions";
import { cn } from "@/lib/utils";
import { GanttChart } from "@/components/GanttChart";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import {
  Activity, ArrowLeft, BarChart3, CheckCircle2, Circle, Clock, ExternalLink,
  GitBranch, Layers, Lock, Rocket, Zap, AlertTriangle, Target, Users,
  ChevronDown, ChevronUp, Brain, Copy, Check, Loader2, FileCode, Shield,
  Lightbulb, Beaker, Sparkles, X
} from "lucide-react";
import { Link, useParams } from "wouter";
import { useState, useCallback, useMemo } from "react";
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
  const [generating, setGenerating] = useState(false);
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

  const generateMut = trpc.context.generateGapPrompt.useMutation({
    onSuccess: (data) => {
      setGeneratedPrompt(data as typeof generatedPrompt);
      setGenerating(false);
      toast.success('Genius-mode prompt generated');
    },
    onError: () => {
      setGenerating(false);
      toast.error('Failed to generate prompt');
    },
  });

  const handleGeneratePrompt = () => {
    setGenerating(true);
    generateMut.mutate({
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
    });
  };

  const copyToClipboard = useCallback((text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedPrompt(true);
    toast.success('Prompt copied to clipboard');
    setTimeout(() => setCopiedPrompt(false), 2000);
  }, []);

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
              disabled={generating}
              size="sm"
              className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 text-white border-0"
            >
              {generating ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Sparkles className="w-4 h-4 mr-2" />
              )}
              {generating ? 'Generating Genius-Mode Prompt...' : 'Generate Realignment Prompt for Manus'}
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
// MAIN SPRINT DETAIL PAGE
// ═══════════════════════════════════════════════════════

export default function SprintDetail() {
  const params = useParams<{ id: string }>();
  const sprintId = params.id?.toUpperCase();
  const sprint = sprints.find(s => s.id === sprintId);

  if (!sprint) {
    return (
      <div className="min-h-screen flex flex-col bg-background text-foreground">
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
      </div>
    );
  }

  // ── Task Status Overrides from DB ──
  const overridesQuery = trpc.taskStatus.bySprint.useQuery(
    { sprintId: sprint.id },
    { staleTime: 5000 }
  );
  const utils = trpc.useUtils();
  const updateStatusMutation = trpc.taskStatus.update.useMutation({
    onMutate: async (variables) => {
      await utils.taskStatus.bySprint.cancel({ sprintId: sprint.id });
      const prev = utils.taskStatus.bySprint.getData({ sprintId: sprint.id });
      utils.taskStatus.bySprint.setData({ sprintId: sprint.id }, (old) => {
        if (!old) return [{ id: 0, taskId: variables.taskId, sprintId: variables.sprintId, status: variables.status, previousStatus: variables.previousStatus || null, updatedAt: new Date(), updatedBy: 'you' }];
        const existing = old.find(o => o.taskId === variables.taskId);
        if (existing) return old.map(o => o.taskId === variables.taskId ? { ...o, status: variables.status, previousStatus: variables.previousStatus || null } : o);
        return [...old, { id: 0, taskId: variables.taskId, sprintId: variables.sprintId, status: variables.status, previousStatus: variables.previousStatus || null, updatedAt: new Date(), updatedBy: 'you' }];
      });
      return { prev };
    },
    onError: (_err, _vars, context) => {
      if (context?.prev) utils.taskStatus.bySprint.setData({ sprintId: sprint.id }, context.prev);
      toast.error('Failed to update task status');
    },
    onSettled: () => {
      utils.taskStatus.bySprint.invalidate({ sprintId: sprint.id });
    },
    onSuccess: (data) => {
      toast.success(`Task ${data.taskId} → ${data.newStatus}`);
    },
  });

  // Build effective task list merging SSOT + DB overrides
  const effectiveTasks = useMemo(() => {
    const overrides = overridesQuery.data || [];
    return sprint.tasks.map(task => {
      const override = overrides.find(o => o.taskId === task.id);
      return override ? { ...task, status: override.status as Task['status'] } : task;
    });
  }, [sprint.tasks, overridesQuery.data]);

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
    <div className="min-h-screen flex flex-col bg-background text-foreground selection:bg-primary/20">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/">
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Dashboard
              </Button>
            </Link>
            <Separator orientation="vertical" className="h-6" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center shadow-[0_0_15px_var(--primary)]">
                <Activity className="w-5 h-5 text-white" />
              </div>
              <span className="font-display font-bold text-xl tracking-tight">
                SONA <span className="text-primary">TRACKER</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {sprint.id !== 'S1' && (
              <Link href={`/sprint/S${parseInt(sprint.id.slice(1)) - 1}`}>
                <Button variant="ghost" size="sm" className="text-muted-foreground">
                  ← Prev
                </Button>
              </Link>
            )}
            {sprint.id !== `S${sprints.length}` && (
              <Link href={`/sprint/S${parseInt(sprint.id.slice(1)) + 1}`}>
                <Button variant="ghost" size="sm" className="text-muted-foreground">
                  Next →
                </Button>
              </Link>
            )}
          </div>
        </div>
      </header>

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
          </TabsList>

          {/* Tasks Tab */}
          <TabsContent value="tasks" className="mt-6">
            <Card className="glass-card">
              <CardContent className="pt-6">
                <Table>
                  <TableHeader>
                    <TableRow className="border-white/5">
                      <TableHead className="w-[80px]">ID</TableHead>
                      <TableHead>Task</TableHead>
                      <TableHead className="w-[120px]">Status</TableHead>
                      <TableHead className="w-[100px]">Assignee</TableHead>
                      <TableHead className="w-[80px]">Source</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {effectiveTasks.map((task) => (
                      <TableRow key={task.id} className={cn(
                        "border-white/5",
                        task.status === 'in-progress' && "bg-primary/5",
                        task.status === 'blocked' && "bg-red-500/5",
                        task.status === 'completed' && "opacity-60"
                      )}>
                        <TableCell className="font-mono text-xs text-muted-foreground">{task.id}</TableCell>
                        <TableCell className={cn(
                          "font-medium",
                          task.status === 'completed' && "line-through text-muted-foreground"
                        )}>
                          {task.title}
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
                              {(['pending', 'in-progress', 'completed', 'blocked'] as const).map(s => {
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
                <GanttChart currentSprint={sprint} />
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
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 py-6 mt-8 bg-black/20">
        <div className="container text-center text-sm text-muted-foreground">
          <p>SONA Collective &copy; 2026. Powered by Manus AI (AEGIS-1).</p>
        </div>
      </footer>
    </div>
  );
}
