import { useState, useCallback, useEffect, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { useAsyncJob } from "@/hooks/useAsyncJob";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Sparkles,
  Copy,
  Check,
  Loader2,
  Brain,
  Shield,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Zap,
  BookOpen,
  ListChecks,
  X,
  Play,
  ExternalLink,
  Bell,
} from "lucide-react";
import { Streamdown } from "streamdown";
import { toast } from "sonner";

interface TaskPromptDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: {
    id: string;
    title: string;
    status: string;
    assignee?: string;
    source?: string;
  };
  sprint: {
    id: string;
    name: string;
    focus: string;
    horizon: string;
    priority: string;
    progress: number;
    status: string;
    dependencies?: string[];
    productLine: string;
    tasks: { id: string; title: string; status: string }[];
    gapsResolved: string[];
  };
}

const complexityColors: Record<string, string> = {
  low: "text-green-400 border-green-500/30 bg-green-500/10",
  medium: "text-yellow-400 border-yellow-500/30 bg-yellow-500/10",
  high: "text-orange-400 border-orange-500/30 bg-orange-500/10",
  extreme: "text-red-400 border-red-500/30 bg-red-500/10",
};

const statusOptions = [
  { value: "generated", label: "Generated", icon: Sparkles, color: "text-purple-400" },
  { value: "copied", label: "Copied", icon: Copy, color: "text-blue-400" },
  { value: "executed", label: "Executed", icon: Zap, color: "text-yellow-400" },
  { value: "verified", label: "Verified", icon: CheckCircle2, color: "text-green-400" },
  { value: "failed", label: "Failed", icon: X, color: "text-red-400" },
];

export function TaskPromptDialog({ open, onOpenChange, task, sprint }: TaskPromptDialogProps) {
  const [copied, setCopied] = useState(false);
  const [savedPromptId, setSavedPromptId] = useState<number | null>(null);
  const [executionStatus, setExecutionStatus] = useState<string>("generated");
  const [showExecuteConfirm, setShowExecuteConfirm] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [executed, setExecuted] = useState(false);

  // Ref to prevent double-save (the root cause of the infinite loop bug)
  const isSavingRef = useRef(false);

  const generateJob = useAsyncJob<{
    prompt: string;
    title: string;
    methodology: string;
    scientificRationale: string;
    geniusInspiration: string;
    estimatedComplexity: string;
    prerequisites: string[];
    validationSteps: string[];
    antiDriftChecks: string[];
    generatedAt: string;
  }>();

  const generateMutation = trpc.context.generateTaskPrompt.useMutation();
  const saveMutation = trpc.promptHistory.save.useMutation();
  const updateStatusMutation = trpc.promptHistory.updateStatus.useMutation();
  const notifyMutation = trpc.system.notifyOwner.useMutation();

  // Keep a stable ref to saveMutation to avoid stale closures
  const saveMutationRef = useRef(saveMutation);
  saveMutationRef.current = saveMutation;

  const handleGenerate = useCallback(() => {
    // Reset save state for new generation
    setSavedPromptId(null);
    isSavingRef.current = false;

    generateJob.submit(() =>
      generateMutation.mutateAsync({
        taskId: task.id,
        taskTitle: task.title,
        taskStatus: task.status,
        taskAssignee: task.assignee,
        taskSource: task.source,
        sprintId: sprint.id,
        sprintName: sprint.name,
        sprintFocus: sprint.focus,
        sprintHorizon: sprint.horizon,
        sprintPriority: sprint.priority,
        sprintProgress: sprint.progress,
        sprintStatus: sprint.status,
        sprintDependencies: sprint.dependencies || [],
        sprintProductLine: sprint.productLine,
        allTasks: sprint.tasks.map(t => ({ id: t.id, title: t.title, status: t.status })),
        relatedGaps: sprint.gapsResolved,
      })
    );
  }, [task, sprint, generateJob, generateMutation]);

  // Auto-save prompt to history when generation completes
  // FIX: Removed saveMutation from deps (caused infinite re-render loop).
  // Using isSavingRef guard + saveMutationRef for stable reference.
  useEffect(() => {
    if (generateJob.data && !savedPromptId && !isSavingRef.current) {
      isSavingRef.current = true;
      const data = generateJob.data;
      saveMutationRef.current.mutateAsync({
        gapId: task.id, // reuse gapId field for taskId
        sprintId: sprint.id,
        title: data.title || `Task Prompt: ${task.title}`,
        prompt: data.prompt || "",
        methodology: data.methodology,
        scientificRationale: data.scientificRationale,
        geniusInspiration: data.geniusInspiration,
        estimatedComplexity: data.estimatedComplexity,
        prerequisites: data.prerequisites,
        validationSteps: data.validationSteps,
        antiDriftChecks: data.antiDriftChecks,
      }).then((result: any) => {
        if (result?.insertId) {
          setSavedPromptId(Number(result.insertId));
        }
        toast.success("Prompt saved to history");
      }).catch(() => {
        isSavingRef.current = false; // Allow retry on failure
        toast.error("Failed to save prompt to history");
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [generateJob.data, savedPromptId, task.id, sprint.id, task.title]);

  const handleCopy = useCallback(async () => {
    if (!generateJob.data?.prompt) return;
    try {
      await navigator.clipboard.writeText(generateJob.data.prompt);
      setCopied(true);
      setExecutionStatus("copied");
      if (savedPromptId) {
        updateStatusMutation.mutate({ id: savedPromptId, status: "copied" });
      }
      toast.success("Prompt copied to clipboard — paste into a new Manus dialogue");
      setTimeout(() => setCopied(false), 3000);
    } catch {
      toast.error("Failed to copy to clipboard");
    }
  }, [generateJob.data, savedPromptId, updateStatusMutation]);

  // ── Execute: Copy + Open Manus + Notify + Update Status ──
  const handleExecute = useCallback(async () => {
    if (!generateJob.data?.prompt) return;
    setExecuting(true);
    try {
      // Step 1: Copy prompt to clipboard
      await navigator.clipboard.writeText(generateJob.data.prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);

      // Step 2: Send notification to project owner with the prompt summary
      const notifTitle = `\u26a1 Execute Prompt: ${task.id} — ${task.title}`;
      const notifContent = [
        `Sprint: ${sprint.id} (${sprint.name})`,
        `Task: ${task.id} — ${task.title}`,
        `Complexity: ${generateJob.data.estimatedComplexity || 'medium'}`,
        `Methodology: ${generateJob.data.geniusInspiration || 'Multi-framework'}`,
        `---`,
        `The prompt has been copied to clipboard and is ready for execution.`,
        `Open the Quantum Tracker project in Manus and paste the prompt to begin.`,
      ].join('\n');
      try {
        await notifyMutation.mutateAsync({ title: notifTitle, content: notifContent });
      } catch {
        // Notification is best-effort, don't block execution
      }

      // Step 3: Open Manus in a new tab (project deep-link)
      const manusUrl = `https://manus.im/projects/YzFuXJ5UQHnucUHVv5uSCb`;
      window.open(manusUrl, '_blank', 'noopener,noreferrer');

      // Step 4: Update execution status
      setExecutionStatus('executed');
      setExecuted(true);
      if (savedPromptId) {
        updateStatusMutation.mutate({ id: savedPromptId, status: 'executed' as any });
      }

      toast.success(
        'Prompt copied & Manus opened — paste the prompt in the new dialogue to execute',
        { duration: 6000 }
      );
    } catch (err) {
      toast.error('Failed to execute — please copy manually and open Manus');
    } finally {
      setExecuting(false);
      setShowExecuteConfirm(false);
    }
  }, [generateJob.data, task, sprint, savedPromptId, updateStatusMutation, notifyMutation]);

  const handleStatusChange = useCallback((newStatus: string) => {
    setExecutionStatus(newStatus);
    if (savedPromptId) {
      updateStatusMutation.mutate({
        id: savedPromptId,
        status: newStatus as any,
      });
      toast.success(`Status updated to: ${newStatus}`);
    }
  }, [savedPromptId, updateStatusMutation]);

  // Reset state when dialog closes
  useEffect(() => {
    if (!open) {
      setSavedPromptId(null);
      setCopied(false);
      setExecutionStatus("generated");
      setShowExecuteConfirm(false);
      setExecuting(false);
      setExecuted(false);
      isSavingRef.current = false;
      generateJob.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const data = generateJob.data;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-background border-white/10">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-display">
            <Brain className="w-5 h-5 text-primary" />
            Anti-Drift Prompt Generator
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            <span className="font-mono text-primary">{task.id}</span> — {task.title}
          </DialogDescription>
        </DialogHeader>

        {/* Pre-generation state */}
        {!generateJob.isLoading && !data && !generateJob.error && (
          <div className="space-y-6 py-4">
            {/* Context Preview */}
            <div className="glass-panel rounded-lg p-4 space-y-3">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" />
                Context to be injected
              </h3>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-muted-foreground">Sprint:</span>{" "}
                  <span className="font-mono text-foreground">{sprint.id}</span> — {sprint.name}
                </div>
                <div>
                  <span className="text-muted-foreground">Horizon:</span>{" "}
                  <Badge variant="outline" className="text-[10px]">{sprint.horizon}</Badge>
                </div>
                <div>
                  <span className="text-muted-foreground">Priority:</span>{" "}
                  <Badge variant="outline" className="text-[10px]">{sprint.priority}</Badge>
                </div>
                <div>
                  <span className="text-muted-foreground">Progress:</span>{" "}
                  <span className="font-mono text-primary">{sprint.progress}%</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Product Line:</span>{" "}
                  <span className="text-foreground">{sprint.productLine}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Dependencies:</span>{" "}
                  <span className="font-mono">{sprint.dependencies?.join(", ") || "None"}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-muted-foreground">Sibling Tasks:</span>{" "}
                  <span className="font-mono">{sprint.tasks.length - 1} other tasks in this sprint</span>
                </div>
                <div className="col-span-2">
                  <span className="text-muted-foreground">Related Gaps:</span>{" "}
                  <span className="font-mono">{sprint.gapsResolved.length > 0 ? sprint.gapsResolved.join(", ") : "None"}</span>
                </div>
              </div>
            </div>

            {/* Theoretical Framework Preview */}
            <div className="glass-panel rounded-lg p-4 space-y-2">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-purple-400" />
                Frameworks Applied
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "Cognitive Load Theory", "Predictive Processing", "Dual Process Theory",
                  "PNL Anchoring", "PNL Reframing", "Cybernetics",
                  "Complex Adaptive Systems", "Information Theory", "Game Theory",
                  "CoT", "ToT", "ReAct", "Meta-Prompting", "KERNEL",
                ].map(fw => (
                  <Badge key={fw} variant="outline" className="text-[9px] border-purple-500/20 text-purple-300/80">
                    {fw}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Anti-Drift Guards Preview */}
            <div className="glass-panel rounded-lg p-4 space-y-2">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Shield className="w-4 h-4 text-green-400" />
                Anti-Drift Guards (10 mechanisms)
              </h3>
              <div className="grid grid-cols-2 gap-1 text-[10px] text-muted-foreground">
                {[
                  "Architectural Anchoring", "Dependency Chain Validation",
                  "File Evolution Tracking", "Tech Debt Prevention",
                  "Documentation Sync", "ADR Logging",
                  "Regression Guard", "SSOT Synchronization",
                  "Version Coherence", "Cross-Repo Awareness",
                ].map(guard => (
                  <div key={guard} className="flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-green-500/50" />
                    {guard}
                  </div>
                ))}
              </div>
            </div>

            <Button
              onClick={handleGenerate}
              className="w-full gap-2 bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90"
              size="lg"
            >
              <Sparkles className="w-5 h-5" />
              Generate Anti-Drift Manus Prompt
            </Button>
          </div>
        )}

        {/* Loading state */}
        {generateJob.isLoading && (
          <div className="flex flex-col items-center justify-center py-12 space-y-4">
            <div className="relative">
              <div className="w-16 h-16 rounded-full border-2 border-primary/30 flex items-center justify-center">
                <Brain className="w-8 h-8 text-primary animate-pulse" />
              </div>
              <div className="absolute inset-0 rounded-full border-2 border-t-primary animate-spin" />
            </div>
            <div className="text-center space-y-1">
              <p className="text-sm font-medium text-foreground">AEGIS-1 Generating Prompt...</p>
              <p className="text-xs text-muted-foreground">{generateJob.progress || "Analyzing context and dependencies..."}</p>
            </div>
          </div>
        )}

        {/* Error state */}
        {generateJob.error && (
          <div className="space-y-4 py-4">
            <div className="glass-panel rounded-lg p-4 border-red-500/20">
              <div className="flex items-center gap-2 text-red-400 mb-2">
                <AlertTriangle className="w-5 h-5" />
                <span className="font-semibold text-sm">Generation Failed</span>
              </div>
              <p className="text-xs text-muted-foreground">{generateJob.error}</p>
            </div>
            <Button onClick={handleGenerate} variant="outline" className="w-full gap-2">
              <Sparkles className="w-4 h-4" />
              Retry Generation
            </Button>
          </div>
        )}

        {/* Result state */}
        {data && (
          <div className="space-y-4 py-2">
            {/* Header with metadata */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className={complexityColors[data.estimatedComplexity || "medium"]}>
                  {data.estimatedComplexity || "medium"} complexity
                </Badge>
                <Badge variant="outline" className="text-[10px] border-purple-500/30 text-purple-400">
                  {data.geniusInspiration || "Multi-framework"}
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                {/* Execution Status Selector */}
                <Select value={executionStatus} onValueChange={handleStatusChange}>
                  <SelectTrigger className="w-[140px] h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptions.map(opt => {
                      const Icon = opt.icon;
                      return (
                        <SelectItem key={opt.value} value={opt.value}>
                          <div className="flex items-center gap-1.5">
                            <Icon className={`w-3 h-3 ${opt.color}`} />
                            <span>{opt.label}</span>
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
                <TooltipProvider delayDuration={300}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        onClick={handleCopy}
                        variant="default"
                        size="sm"
                        className="gap-1.5 bg-gradient-to-r from-primary to-purple-600"
                      >
                        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        {copied ? "Copied!" : "Copy"}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">
                      <p className="text-xs">Copy prompt to clipboard</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                <TooltipProvider delayDuration={300}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        onClick={() => setShowExecuteConfirm(true)}
                        variant="default"
                        size="sm"
                        disabled={executing || executed}
                        className="gap-1.5 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white"
                      >
                        {executing ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : executed ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <Play className="w-4 h-4" />
                        )}
                        {executing ? "Sending..." : executed ? "Sent" : "Execute"}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">
                      <p className="text-xs">Copy prompt, notify owner, and open Manus to execute</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            </div>

            <Separator className="bg-white/5" />

            {/* Tabbed content */}
            <Tabs defaultValue="prompt" className="w-full">
              <TabsList className="glass-panel w-full">
                <TabsTrigger value="prompt" className="gap-1.5 text-xs">
                  <FileText className="w-3.5 h-3.5" />
                  Full Prompt
                </TabsTrigger>
                <TabsTrigger value="methodology" className="gap-1.5 text-xs">
                  <Brain className="w-3.5 h-3.5" />
                  Methodology
                </TabsTrigger>
                <TabsTrigger value="guards" className="gap-1.5 text-xs">
                  <Shield className="w-3.5 h-3.5" />
                  Anti-Drift
                </TabsTrigger>
                <TabsTrigger value="validation" className="gap-1.5 text-xs">
                  <ListChecks className="w-3.5 h-3.5" />
                  Validation
                </TabsTrigger>
              </TabsList>

              {/* Full Prompt Tab */}
              <TabsContent value="prompt" className="mt-4">
                <div className="glass-panel rounded-lg p-4 max-h-[50vh] overflow-y-auto">
                  <div className="prose prose-invert prose-sm max-w-none">
                    <Streamdown>{data.prompt || "No prompt generated"}</Streamdown>
                  </div>
                </div>
              </TabsContent>

              {/* Methodology Tab */}
              <TabsContent value="methodology" className="mt-4 space-y-3">
                <div className="glass-panel rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
                    <Brain className="w-4 h-4 text-purple-400" />
                    Prompt Engineering Methodology
                  </h4>
                  <div className="text-xs text-muted-foreground prose prose-invert prose-xs max-w-none">
                    <Streamdown>{data.methodology || "N/A"}</Streamdown>
                  </div>
                </div>
                <div className="glass-panel rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-cyan-400" />
                    Scientific Rationale
                  </h4>
                  <div className="text-xs text-muted-foreground prose prose-invert prose-xs max-w-none">
                    <Streamdown>{data.scientificRationale || "N/A"}</Streamdown>
                  </div>
                </div>
                {data.prerequisites && data.prerequisites.length > 0 && (
                  <div className="glass-panel rounded-lg p-4">
                    <h4 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-yellow-400" />
                      Prerequisites
                    </h4>
                    <ul className="space-y-1">
                      {data.prerequisites.map((p: string, i: number) => (
                        <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                          <span className="text-yellow-400 mt-0.5">•</span>
                          {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </TabsContent>

              {/* Anti-Drift Tab */}
              <TabsContent value="guards" className="mt-4">
                <div className="glass-panel rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-green-400" />
                    Anti-Drift Checks for This Task
                  </h4>
                  {data.antiDriftChecks && data.antiDriftChecks.length > 0 ? (
                    <ul className="space-y-2">
                      {data.antiDriftChecks.map((check: string, i: number) => (
                        <li key={i} className="flex items-start gap-2 text-xs">
                          <CheckCircle2 className="w-3.5 h-3.5 text-green-400 mt-0.5 shrink-0" />
                          <span className="text-muted-foreground">{check}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-muted-foreground">No specific anti-drift checks generated.</p>
                  )}
                </div>
              </TabsContent>

              {/* Validation Tab */}
              <TabsContent value="validation" className="mt-4">
                <div className="glass-panel rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                    <ListChecks className="w-4 h-4 text-blue-400" />
                    Validation Steps
                  </h4>
                  {data.validationSteps && data.validationSteps.length > 0 ? (
                    <ul className="space-y-2">
                      {data.validationSteps.map((step: string, i: number) => (
                        <li key={i} className="flex items-start gap-2 text-xs">
                          <span className="font-mono text-primary shrink-0 w-5">{i + 1}.</span>
                          <span className="text-muted-foreground">{step}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-muted-foreground">No validation steps generated.</p>
                  )}
                </div>
              </TabsContent>
            </Tabs>

            {/* Regenerate button */}
            <div className="flex justify-between items-center pt-2">
              <p className="text-[10px] text-muted-foreground">
                Generated at {data.generatedAt ? new Date(data.generatedAt).toLocaleString() : "—"}
                {savedPromptId && <span className="ml-2">• Saved as #{savedPromptId}</span>}
                {!savedPromptId && isSavingRef.current && <span className="ml-2">• Saving...</span>}
              </p>
              <Button onClick={handleGenerate} variant="ghost" size="sm" className="text-xs gap-1.5">
                <Sparkles className="w-3 h-3" />
                Regenerate
              </Button>
            </div>
          </div>
        )}
      </DialogContent>

      {/* Execute Confirmation Dialog */}
      <AlertDialog open={showExecuteConfirm} onOpenChange={setShowExecuteConfirm}>
        <AlertDialogContent className="bg-background border-white/10">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Play className="w-5 h-5 text-green-400" />
              Execute Prompt in Manus
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-3">
              <p>This action will:</p>
              <div className="space-y-2 text-xs">
                <div className="flex items-center gap-2">
                  <Copy className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span><strong>Copy</strong> the full prompt to your clipboard</span>
                </div>
                <div className="flex items-center gap-2">
                  <Bell className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
                  <span><strong>Notify</strong> the project owner with task context</span>
                </div>
                <div className="flex items-center gap-2">
                  <ExternalLink className="w-3.5 h-3.5 text-green-400 shrink-0" />
                  <span><strong>Open</strong> the Quantum Tracker project in Manus (new tab)</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground pt-1">
                You will need to <strong>paste the prompt</strong> into the new Manus dialogue to start execution.
              </p>
              <div className="glass-panel rounded p-2 mt-2">
                <p className="text-[10px] text-muted-foreground font-mono">
                  Task: {task.id} — {task.title}
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-white/10">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleExecute}
              disabled={executing}
              className="gap-1.5 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white"
            >
              {executing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              {executing ? "Executing..." : "Confirm & Execute"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}
