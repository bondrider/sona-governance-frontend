/**
 * SprintPromptGenerator — Generates comprehensive Manus execution prompts
 * for an entire sprint, including interdependencies, anti-drift guards,
 * and post-execution protocol.
 *
 * V0.2.21: New component — Supreme Genius Mode sprint prompt generation
 * Uses useAsyncJob hook (same pattern as AIInsightsPanel, ProjectEvolution).
 *
 * Sprint: S10 — Quality, Observability & Hardening
 */

import { Badge } from "@/components/ui/badge";
import { MermaidDiagram } from "@/components/MermaidDiagram";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Sprint } from "@/hooks/useSprintData";
import { useAsyncJob } from "@/hooks/useAsyncJob";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import {
  Wand2, Loader2, Copy, Check, CheckCircle2, AlertTriangle,
  Rocket, Shield, ListChecks, ArrowRight, Clock, Brain,
  BookOpen, Zap, RefreshCw
} from "lucide-react";
import { useState, useCallback } from "react";
import { toast } from "sonner";

interface SprintPromptGeneratorProps {
  sprint: Sprint;
}

interface MermaidDiagramData {
  title: string;
  code: string;
  description?: string;
}

interface SprintPromptResult {
  prompt: string;
  title: string;
  methodology: string;
  scientificRationale: string;
  geniusInspiration: string;
  estimatedComplexity: string;
  executionOrder: string[];
  prerequisites: string[];
  validationSteps: string[];
  antiDriftChecks: string[];
  postExecutionSteps: string[];
  nextSprintHint: string;
  mermaidDiagrams?: MermaidDiagramData[];
  generatedAt: string;
  savedToHistory: boolean;
}

const complexityConfig: Record<string, { color: string; bgColor: string }> = {
  low: { color: 'text-green-400', bgColor: 'bg-green-500/10' },
  medium: { color: 'text-amber-400', bgColor: 'bg-amber-500/10' },
  high: { color: 'text-orange-400', bgColor: 'bg-orange-500/10' },
  extreme: { color: 'text-red-400', bgColor: 'bg-red-500/10' },
};

export function SprintPromptGenerator({ sprint }: SprintPromptGeneratorProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const generateMut = trpc.context.generateSprintPrompt.useMutation();
  const asyncJob = useAsyncJob<SprintPromptResult>();

  const handleGenerate = useCallback(() => {
    asyncJob.submit(async () => {
      const result = await generateMut.mutateAsync({
        sprintId: sprint.id,
        sprintName: sprint.name,
        sprintFocus: sprint.focus,
        sprintHorizon: sprint.horizon,
        sprintPriority: sprint.priority,
        sprintProgress: sprint.progress,
        sprintStatus: sprint.status,
        tasks: sprint.tasks.map(t => ({ id: t.id, title: t.title, status: t.status })),
        dependencies: sprint.dependencies,
        gapsResolved: sprint.gapsResolved,
        productLine: sprint.productLine,
      });
      return result as { jobId: string };
    });
  }, [sprint, generateMut, asyncJob]);

  const handleOpen = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) {
      // Don't reset — keep result for re-opening
    }
  };

  const handleCopy = () => {
    if (!asyncJob.data?.prompt) return;
    navigator.clipboard.writeText(asyncJob.data.prompt).then(() => {
      setCopied(true);
      toast.success('Prompt copied to clipboard!', {
        description: 'Paste it into a new Manus dialogue to execute this sprint.',
      });
      setTimeout(() => setCopied(false), 3000);
    });
  };

  const result = asyncJob.data;
  const isGenerating = asyncJob.status === 'submitting' || asyncJob.status === 'processing';
  const complexity = result ? complexityConfig[result.estimatedComplexity] || complexityConfig.medium : complexityConfig.medium;

  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0 text-muted-foreground hover:text-cyan-400 hover:bg-cyan-500/10"
            onClick={() => setOpen(true)}
          >
            <Wand2 className="w-4 h-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="text-xs">
          Generate Manus Execution Prompt
        </TooltipContent>
      </Tooltip>
      <Dialog open={open} onOpenChange={handleOpen}>
      <DialogContent className="sm:max-w-[750px] bg-background border-white/10 max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
        <DialogHeader>
          <DialogTitle className="font-display flex items-center gap-2">
            <Wand2 className="w-5 h-5 text-cyan-400" />
            Sprint Prompt Generator — {sprint.id}
            {result?.savedToHistory && (
              <Badge variant="outline" className="text-[10px] text-green-400 bg-green-500/10">
                Saved to History
              </Badge>
            )}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            {sprint.name} — Generate a comprehensive Manus execution prompt with anti-drift guards
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[75vh]">
          <div className="space-y-4 p-1">
            {/* Generate / Regenerate button */}
            {!isGenerating && !result && !asyncJob.error && (
              <div className="text-center py-8 space-y-4">
                <div className="w-16 h-16 mx-auto rounded-full bg-cyan-500/10 flex items-center justify-center">
                  <Wand2 className="w-8 h-8 text-cyan-400" />
                </div>
                <div>
                  <h3 className="text-lg font-display font-bold">Supreme Genius Mode</h3>
                  <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
                    Generate a comprehensive, self-contained prompt with full sprint context,
                    interdependencies, anti-drift guards, and post-execution protocol.
                  </p>
                </div>
                <Button
                  onClick={handleGenerate}
                  className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white"
                >
                  <Zap className="w-4 h-4 mr-2" />
                  Generate Sprint Prompt
                </Button>
              </div>
            )}

            {/* Loading state */}
            {isGenerating && (
              <div className="text-center py-12 space-y-4">
                <Loader2 className="w-10 h-10 text-cyan-400 animate-spin mx-auto" />
                <div>
                  <p className="text-sm font-medium">
                    {asyncJob.progress || 'Generating supreme genius-mode prompt...'}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Applying CoT, ToT, ReAct, and 10+ scientific disciplines
                  </p>
                </div>
                {asyncJob.jobId && (
                  <p className="text-[10px] text-muted-foreground/40 font-mono">
                    Job: {asyncJob.jobId}
                  </p>
                )}
              </div>
            )}

            {/* Error state */}
            {asyncJob.error && (
              <div className="text-center py-8 space-y-4">
                <AlertTriangle className="w-10 h-10 text-red-400 mx-auto" />
                <p className="text-sm text-red-400">{asyncJob.error}</p>
                <Button variant="outline" size="sm" onClick={() => { asyncJob.reset(); handleGenerate(); }}>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Retry
                </Button>
              </div>
            )}

            {/* Result */}
            {result && (
              <div className="space-y-4">
                {/* Header with metadata */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display font-bold text-lg">{result.title}</h3>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <Badge variant="outline" className={cn("text-[10px]", complexity.color, complexity.bgColor)}>
                        {result.estimatedComplexity?.toUpperCase()} complexity
                      </Badge>
                      {result.geniusInspiration && (
                        <Badge variant="outline" className="text-[10px] text-purple-400 bg-purple-500/10">
                          <Brain className="w-3 h-3 mr-0.5" />
                          {result.geniusInspiration}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10"
                      onClick={handleCopy}
                    >
                      {copied ? <Check className="w-4 h-4 mr-1" /> : <Copy className="w-4 h-4 mr-1" />}
                      {copied ? 'Copied!' : 'Copy Prompt'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-muted-foreground hover:text-cyan-400"
                      onClick={() => { asyncJob.reset(); handleGenerate(); }}
                    >
                      <RefreshCw className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <Separator className="bg-white/5" />

                {/* Execution Order */}
                {result.executionOrder && result.executionOrder.length > 0 && (
                  <div>
                    <h4 className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                      <ListChecks className="w-3.5 h-3.5" />
                      Execution Order
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {result.executionOrder.map((taskId, i) => (
                        <div key={taskId} className="flex items-center gap-1">
                          <Badge variant="outline" className="text-[10px] border-cyan-500/30 text-cyan-400 bg-cyan-500/5">
                            {i + 1}. {taskId}
                          </Badge>
                          {i < result.executionOrder.length - 1 && (
                            <ArrowRight className="w-3 h-3 text-muted-foreground/50" />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Prerequisites */}
                {result.prerequisites && result.prerequisites.length > 0 && (
                  <div>
                    <h4 className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5" />
                      Prerequisites
                    </h4>
                    <div className="space-y-1">
                      {result.prerequisites.map((p, i) => (
                        <div key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                          <CheckCircle2 className="w-3.5 h-3.5 text-amber-400/60 mt-0.5 shrink-0" />
                          {p}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Anti-Drift Checks */}
                {result.antiDriftChecks && result.antiDriftChecks.length > 0 && (
                  <div>
                    <h4 className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                      Anti-Drift Guards
                    </h4>
                    <div className="space-y-1">
                      {result.antiDriftChecks.map((check, i) => (
                        <div key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                          <Shield className="w-3.5 h-3.5 text-red-400/60 mt-0.5 shrink-0" />
                          {check}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Post-Execution Steps */}
                {result.postExecutionSteps && result.postExecutionSteps.length > 0 && (
                  <div>
                    <h4 className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                      <Rocket className="w-3.5 h-3.5 text-green-400" />
                      Post-Execution Protocol
                    </h4>
                    <div className="space-y-1">
                      {result.postExecutionSteps.map((step, i) => (
                        <div key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                          <span className="text-green-400/60 font-mono text-xs mt-0.5 shrink-0">{i + 1}.</span>
                          {step}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Next Sprint Hint */}
                {result.nextSprintHint && (
                  <div className="bg-primary/5 border border-primary/20 rounded-lg p-3">
                    <h4 className="text-xs font-mono uppercase tracking-wider text-primary mb-1 flex items-center gap-1.5">
                      <ArrowRight className="w-3.5 h-3.5" />
                      Next Sprint Focus
                    </h4>
                    <p className="text-sm text-muted-foreground">{result.nextSprintHint}</p>
                  </div>
                )}

                <Separator className="bg-white/5" />

                {/* Methodology & Science */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {result.methodology && (
                    <div>
                      <h4 className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5" />
                        Methodology
                      </h4>
                      <p className="text-xs text-muted-foreground/80">{result.methodology}</p>
                    </div>
                  )}
                  {result.scientificRationale && (
                    <div>
                      <h4 className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1.5">
                        <Brain className="w-3.5 h-3.5" />
                        Scientific Rationale
                      </h4>
                      <p className="text-xs text-muted-foreground/80">{result.scientificRationale}</p>
                    </div>
                  )}
                </div>

                {/* Mermaid Diagrams */}
                {result.mermaidDiagrams && result.mermaidDiagrams.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M3 3h18v18H3z" />
                        <path d="M3 9h18" />
                        <path d="M9 3v18" />
                      </svg>
                      Architecture Diagrams
                    </h4>
                    {result.mermaidDiagrams.map((diagram, i) => (
                      <div key={i} className="space-y-1">
                        <MermaidDiagram
                          code={diagram.code}
                          title={diagram.title}
                          className=""
                        />
                        {diagram.description && (
                          <p className="text-xs text-muted-foreground/70 italic pl-1">{diagram.description}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Prompt Preview */}
                <div>
                  <h4 className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-2">
                    Prompt Preview (first 500 chars)
                  </h4>
                  <div className="bg-muted/20 border border-white/5 rounded-lg p-3 font-mono text-xs text-muted-foreground whitespace-pre-wrap max-h-[200px] overflow-y-auto">
                    {result.prompt?.slice(0, 500)}
                    {result.prompt && result.prompt.length > 500 && (
                      <span className="text-primary">... ({result.prompt.length} chars total — click Copy to get full prompt)</span>
                    )}
                  </div>
                </div>

                {/* Validation Steps */}
                {result.validationSteps && result.validationSteps.length > 0 && (
                  <div>
                    <h4 className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />
                      Validation Checklist
                    </h4>
                    <div className="space-y-1">
                      {result.validationSteps.map((step, i) => (
                        <div key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                          <CheckCircle2 className="w-3.5 h-3.5 text-green-400/40 mt-0.5 shrink-0" />
                          {step}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Footer */}
                <div className="flex items-center justify-between text-xs text-muted-foreground/50 pt-2">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    Generated {result.generatedAt ? new Date(result.generatedAt).toLocaleString() : 'now'}
                  </span>
                  <span>AEGIS-1 Supreme Genius Mode</span>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
    </>
  );
}
