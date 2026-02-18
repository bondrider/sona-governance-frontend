import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { useAsyncJob } from "@/hooks/useAsyncJob";
import {
  AlertTriangle, Brain, ChevronDown, ChevronUp, Copy, Check, Cpu, Lightbulb,
  Loader2, RefreshCw, Shield, Sparkles, Target, TrendingUp, Zap
} from "lucide-react";
import { useState, useCallback } from "react";
import { toast } from "sonner";
import { AITaskIntegration } from "./AITaskIntegration";

interface AIInsight {
  id: string;
  category: string;
  severity: string;
  title: string;
  analysis: string;
  recommendation: string;
  affectedSprints: string[];
  scientificBasis: string;
  newTask?: { sprintId: string; taskTitle: string; rationale: string };
}

interface AIInsightsResult {
  overallAssessment: string;
  riskScore: number;
  maturityLevel: string;
  insights: AIInsight[];
  nextPriorityActions: string[];
  generatedAt: string;
}

const categoryConfig: Record<string, any> = {
  architecture: { icon: Cpu, color: 'text-cyan-400', bgColor: 'bg-cyan-500/10', borderColor: 'border-cyan-500/30', label: 'Architecture' },
  process: { icon: TrendingUp, color: 'text-amber-400', bgColor: 'bg-amber-500/10', borderColor: 'border-amber-500/30', label: 'Process' },
  risk: { icon: AlertTriangle, color: 'text-red-400', bgColor: 'bg-red-500/10', borderColor: 'border-red-500/30', label: 'Risk' },
  opportunity: { icon: Lightbulb, color: 'text-emerald-400', bgColor: 'bg-emerald-500/10', borderColor: 'border-emerald-500/30', label: 'Opportunity' },
  governance: { icon: Shield, color: 'text-purple-400', bgColor: 'bg-purple-500/10', borderColor: 'border-purple-500/30', label: 'Governance' },
};

const severityConfig: Record<string, any> = {
  critical: { label: 'CRITICAL', className: 'bg-red-500/20 text-red-400 border-red-500/40' },
  high: { label: 'HIGH', className: 'bg-orange-500/20 text-orange-400 border-orange-500/40' },
  medium: { label: 'MEDIUM', className: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/40' },
  info: { label: 'INFO', className: 'bg-slate-500/20 text-slate-400 border-slate-500/40' },
};

const maturityColors: Record<string, string> = {
  embryonic: 'text-red-400',
  emerging: 'text-orange-400',
  developing: 'text-yellow-400',
  maturing: 'text-cyan-400',
  mature: 'text-green-400',
};

function RiskGauge({ score }: { score: number }) {
  const riskColor = score >= 70 ? 'text-red-400' : score >= 40 ? 'text-amber-400' : 'text-green-400';
  const riskLabel = score >= 70 ? 'HIGH RISK' : score >= 40 ? 'MODERATE' : 'LOW RISK';

  return (
    <div className="text-center">
      <div className="relative w-24 h-24 mx-auto">
        <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeWidth="6" className="text-muted/20" />
          <circle
            cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeWidth="6"
            strokeDasharray={`${score * 2.51} ${251 - score * 2.51}`}
            strokeLinecap="round"
            className={riskColor}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={cn("text-xl font-mono font-bold", riskColor)}>{score}</span>
        </div>
      </div>
      <p className={cn("text-[10px] uppercase tracking-wider mt-1 font-bold", riskColor)}>{riskLabel}</p>
    </div>
  );
}

export function AIInsightsPanel() {
  const [focusArea, setFocusArea] = useState<'all' | 'architecture' | 'process' | 'risk' | 'governance'>('all');
  const [expandedInsight, setExpandedInsight] = useState<string | null>(null);
  const [copiedInsightId, setCopiedInsightId] = useState<string | null>(null);

  const copyInsightToManus = useCallback((insight: AIInsight) => {
    const prompt = `Execute the following AEGIS-1 insight as a Manus task for the governed product portfolio:

## ${insight.title}
**Category:** ${insight.category} | **Severity:** ${insight.severity}
**Affected Sprints:** ${insight.affectedSprints.join(', ')}

### Analysis
${insight.analysis}

### Recommendation
${insight.recommendation}

### Scientific Basis
${insight.scientificBasis}${insight.newTask ? `\n\n### Proposed Task\n- Sprint: ${insight.newTask.sprintId}\n- Task: ${insight.newTask.taskTitle}\n- Rationale: ${insight.newTask.rationale}` : ''}

Implement this recommendation following the SSOT roadmap. Write tests, update documentation, and save a checkpoint.`;
    navigator.clipboard.writeText(prompt).then(() => {
      setCopiedInsightId(insight.id);
      toast.success('Prompt copied to clipboard — paste into Manus to execute');
      setTimeout(() => setCopiedInsightId(null), 2000);
    });
  }, []);

  // V0.2.14: DB-backed async — submit returns { jobId }, hook polls DB for result
  const analyzeMutation = trpc.aiInsights.analyze.useMutation();
  const asyncJob = useAsyncJob<AIInsightsResult>();

  const runAnalysis = useCallback(() => {
    asyncJob.submit(async () => {
      const result = await analyzeMutation.mutateAsync({ focusArea });
      return result as { jobId: string };
    });
  }, [focusArea, analyzeMutation, asyncJob]);

  const data = asyncJob.data;
  const isLoading = asyncJob.isLoading;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-panel rounded-xl p-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-600 to-cyan-500 flex items-center justify-center shadow-[0_0_20px_rgba(139,92,246,0.3)]">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-display font-bold flex items-center gap-2">
                AEGIS-1 <span className="text-primary">AI Insights</span>
              </h2>
              <p className="text-xs text-muted-foreground">
                LLM-powered strategic analysis grounded in 8 scientific disciplines
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Focus Area Selector */}
            <div className="flex gap-1">
              {(['all', 'architecture', 'process', 'risk', 'governance'] as const).map(area => (
                <button
                  key={area}
                  onClick={() => setFocusArea(area)}
                  className={cn(
                    "px-2 py-1 rounded text-[11px] font-medium transition-all border",
                    focusArea === area
                      ? "bg-primary/20 border-primary/40 text-primary"
                      : "border-white/10 text-muted-foreground hover:border-white/20"
                  )}
                >
                  {area === 'all' ? 'All' : area.charAt(0).toUpperCase() + area.slice(1)}
                </button>
              ))}
            </div>

            <Button
              onClick={runAnalysis}
              disabled={isLoading}
              size="sm"
              className="bg-gradient-to-r from-purple-600 to-cyan-500 hover:from-purple-500 hover:to-cyan-400 text-white border-0"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Run Analysis
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Loading State — Enhanced with progress from async job */}
      {isLoading && (
        <div className="glass-panel rounded-xl p-12 text-center">
          <div className="relative w-16 h-16 mx-auto mb-4">
            <Brain className="w-16 h-16 text-primary animate-pulse" />
            <Sparkles className="w-6 h-6 text-purple-400 absolute -top-1 -right-1 animate-bounce" />
          </div>
          <p className="text-lg font-display font-bold text-foreground">AEGIS-1 is analyzing...</p>
          <p className="text-sm text-muted-foreground mt-2">
            {asyncJob.progress || 'Applying neuroscience, CAS theory, cybernetics, and 5 more disciplines to your governed product portfolio'}
          </p>
          {asyncJob.jobId && (
            <p className="text-[10px] text-muted-foreground/40 mt-3 font-mono">
              Job: {asyncJob.jobId}
            </p>
          )}
          <div className="flex justify-center gap-2 mt-4">
            {['Neuroscience', 'CAS', 'Cybernetics', 'Game Theory', 'Info Theory'].map(d => (
              <Badge key={d} variant="outline" className="text-[9px] border-primary/20 text-primary/60 animate-pulse">
                {d}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Error State */}
      {asyncJob.error && !isLoading && (
        <div className="glass-panel rounded-xl p-8 text-center border border-red-500/20">
          <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-red-500/10 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6 text-red-400" />
          </div>
          <p className="text-lg font-display font-bold text-red-400">Analysis Failed</p>
          <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
            {asyncJob.error}
          </p>
          <Button
            onClick={runAnalysis}
            size="sm"
            className="mt-4 bg-gradient-to-r from-purple-600 to-cyan-500 hover:from-purple-500 hover:to-cyan-400 text-white border-0"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Retry Analysis
          </Button>
        </div>
      )}

      {/* Results */}
      {data && !isLoading && (
        <>
          {/* Overview Dashboard */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Risk Score */}
            <div className="glass-panel rounded-xl p-4">
              <RiskGauge score={data.riskScore} />
            </div>

            {/* Maturity Level */}
            <div className="glass-panel rounded-xl p-4 text-center flex flex-col justify-center">
              <div className={cn("text-2xl font-display font-bold uppercase", maturityColors[data.maturityLevel] || 'text-foreground')}>
                {data.maturityLevel}
              </div>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">Maturity Level</p>
            </div>

            {/* Insights Count */}
            <div className="glass-panel rounded-xl p-4 text-center flex flex-col justify-center">
              <div className="text-2xl font-mono font-bold text-primary">{data.insights?.length || 0}</div>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">Insights Generated</p>
            </div>

            {/* New Tasks Proposed */}
            <div className="glass-panel rounded-xl p-4 text-center flex flex-col justify-center">
              <div className="text-2xl font-mono font-bold text-purple-400">
                {data.insights?.filter((i: AIInsight) => i.newTask).length || 0}
              </div>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">New Tasks Proposed</p>
            </div>
          </div>

          {/* Overall Assessment */}
          <div className="glass-panel rounded-xl p-6">
            <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
              <Target className="w-4 h-4" />
              Overall Assessment
            </h3>
            <p className="text-foreground leading-relaxed">{data.overallAssessment}</p>
          </div>

          {/* Insights List */}
          <div className="space-y-4">
            <h3 className="text-lg font-display font-bold flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-primary" />
              Strategic Insights ({data.insights?.length || 0})
            </h3>

            {(data.insights || []).map((insight: AIInsight) => {
              const cat = categoryConfig[insight.category] || categoryConfig.architecture;
              const sev = severityConfig[insight.severity] || severityConfig.info;
              const CatIcon = cat.icon;
              const isExpanded = expandedInsight === insight.id;

              return (
                <Card key={insight.id} className={cn("glass-card border-l-4", cat.borderColor)}>
                  <CardHeader
                    className="cursor-pointer"
                    onClick={() => setExpandedInsight(isExpanded ? null : insight.id)}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 flex-1">
                        <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0", cat.bgColor)}>
                          <CatIcon className={cn("w-4 h-4", cat.color)} />
                        </div>
                        <div className="flex-1">
                          <CardTitle className="text-base font-display">{insight.title}</CardTitle>
                          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                            <Badge variant="outline" className={cn("text-[10px]", sev.className)}>{sev.label}</Badge>
                            <Badge variant="outline" className={cn("text-[10px]", cat.borderColor, cat.color, cat.bgColor)}>
                              {cat.label}
                            </Badge>
                            {insight.affectedSprints.map((s: string) => (
                              <Badge key={s} variant="outline" className="text-[10px] border-white/10 text-muted-foreground">
                                {s}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                      {isExpanded ? (
                        <ChevronUp className="w-5 h-5 text-muted-foreground shrink-0" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-muted-foreground shrink-0" />
                      )}
                    </div>
                  </CardHeader>

                  {isExpanded && (
                    <CardContent className="space-y-4 pt-0">
                      <Separator className="bg-white/5" />

                      {/* Analysis */}
                      <div>
                        <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Analysis</h4>
                        <p className="text-sm text-foreground/80 leading-relaxed">{insight.analysis}</p>
                      </div>

                      {/* Recommendation */}
                      <div>
                        <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Recommendation</h4>
                        <p className="text-sm text-primary/80 leading-relaxed">{insight.recommendation}</p>
                      </div>

                      {/* Scientific Basis */}
                      <div className="glass-panel rounded-lg p-3">
                        <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1 flex items-center gap-1">
                          <Brain className="w-3 h-3" />
                          Scientific Basis
                        </h4>
                        <p className="text-xs text-muted-foreground leading-relaxed">{insight.scientificBasis}</p>
                      </div>

                      {/* Proposed New Task */}
                      {insight.newTask && (
                        <div className="border border-purple-500/30 rounded-lg p-4 bg-purple-500/5">
                          <h4 className="text-xs font-bold text-purple-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                            <Zap className="w-3 h-3" />
                            Proposed New Task for SSOT
                          </h4>
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="text-[10px] border-purple-500/30 text-purple-400">
                                {insight.newTask.sprintId}
                              </Badge>
                              <span className="text-sm font-medium text-foreground">{insight.newTask.taskTitle}</span>
                            </div>
                            <p className="text-xs text-muted-foreground">{insight.newTask.rationale}</p>
                          </div>
                        </div>
                      )}

                      {/* Prompt-to-Manus Button (ST1-T42) */}
                      <Separator className="bg-white/5" />
                      <div className="flex justify-end">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => { e.stopPropagation(); copyInsightToManus(insight); }}
                          className={cn(
                            "gap-2 text-xs transition-all",
                            copiedInsightId === insight.id
                              ? "border-green-500/50 text-green-400 bg-green-500/10"
                              : "border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10"
                          )}
                        >
                          {copiedInsightId === insight.id ? (
                            <><Check className="w-3.5 h-3.5" /> Copied!</>
                          ) : (
                            <><Copy className="w-3.5 h-3.5" /> Prompt to Manus</>
                          )}
                        </Button>
                      </div>
                    </CardContent>
                  )}
                </Card>
              );
            })}
          </div>

          {/* SSOT Task Integration */}
          <AITaskIntegration insights={data.insights || []} />

          {/* Priority Actions */}
          {data.nextPriorityActions && data.nextPriorityActions.length > 0 && (
            <div className="glass-panel rounded-xl p-6">
              <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
                <Zap className="w-4 h-4 text-primary" />
                Next Priority Actions
              </h3>
              <div className="space-y-2">
                {data.nextPriorityActions.map((action: string, i: number) => (
                  <div key={i} className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-primary/20 text-primary text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <p className="text-sm text-foreground/80">{action}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Timestamp */}
          <div className="text-center text-xs text-muted-foreground">
            Analysis generated at {data.generatedAt ? new Date(data.generatedAt).toLocaleString() : 'N/A'} by AEGIS-1
          </div>
        </>
      )}

      {/* Error State */}
      {asyncJob.error && !isLoading && (
        <div className="glass-panel rounded-xl p-8 text-center border border-red-500/20">
          <AlertTriangle className="w-10 h-10 text-red-400 mx-auto mb-3" />
          <p className="text-lg font-display font-bold text-red-400">Analysis Failed</p>
          <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
            {asyncJob.error}
          </p>
          <Button
            onClick={runAnalysis}
            size="sm"
            className="mt-4 bg-gradient-to-r from-purple-600 to-cyan-500 hover:from-purple-500 hover:to-cyan-400 text-white border-0"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Retry Analysis
          </Button>
        </div>
      )}

      {/* Empty State */}
      {!data && !isLoading && !asyncJob.error && (
        <div className="glass-panel rounded-xl p-12 text-center">
          <Brain className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
          <p className="text-lg font-display font-bold text-muted-foreground">No analysis yet</p>
          <p className="text-sm text-muted-foreground/60 mt-2 max-w-md mx-auto">
            Click "Run Analysis" to have AEGIS-1 analyze the governed product portfolio using neuroscience, CAS theory, cybernetics, game theory, and more.
          </p>
        </div>
      )}
    </div>
  );
}
