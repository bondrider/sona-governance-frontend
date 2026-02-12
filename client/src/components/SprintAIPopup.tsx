import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Sprint } from "@/lib/sprints";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import {
  Brain, Loader2, RefreshCw, Shield, AlertTriangle,
  CheckCircle2, Lightbulb, Microscope, TrendingUp
} from "lucide-react";
import { useState } from "react";

interface SprintAIPopupProps {
  sprint: Sprint;
}

interface SprintAnalysis {
  healthScore: number;
  riskLevel: string;
  summary: string;
  strengths: string[];
  concerns: string[];
  recommendation: string;
  scientificInsight: string;
}

const riskConfig: Record<string, { color: string; bgColor: string; icon: typeof Shield }> = {
  low: { color: 'text-green-400', bgColor: 'bg-green-500/10', icon: Shield },
  medium: { color: 'text-amber-400', bgColor: 'bg-amber-500/10', icon: AlertTriangle },
  high: { color: 'text-orange-400', bgColor: 'bg-orange-500/10', icon: AlertTriangle },
  critical: { color: 'text-red-400', bgColor: 'bg-red-500/10', icon: AlertTriangle },
};

function HealthScoreRing({ score }: { score: number }) {
  const color = score >= 75 ? 'text-green-400' : score >= 50 ? 'text-amber-400' : score >= 25 ? 'text-orange-400' : 'text-red-400';
  return (
    <div className="relative w-20 h-20">
      <svg viewBox="0 0 40 40" className="w-full h-full -rotate-90">
        <circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="3" className="text-muted/30" />
        <circle
          cx="20" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="3"
          strokeDasharray={`${score * 1.005} ${100.5 - score * 1.005}`}
          strokeLinecap="round"
          className={color}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className={cn("text-lg font-mono font-bold", color)}>{score}</span>
      </div>
    </div>
  );
}

export function SprintAIPopup({ sprint }: SprintAIPopupProps) {
  const [analysis, setAnalysis] = useState<SprintAnalysis | null>(null);
  const [open, setOpen] = useState(false);

  const analyzeMutation = trpc.aiInsights.analyzeSprint.useMutation({
    onSuccess: (data) => {
      setAnalysis(data as SprintAnalysis);
    },
  });

  const handleAnalyze = () => {
    const completedCount = sprint.tasks.filter(t => t.status === 'completed').length;
    const blockedCount = sprint.tasks.filter(t => t.status === 'blocked').length;
    analyzeMutation.mutate({
      sprintId: sprint.id,
      sprintName: sprint.name,
      sprintFocus: sprint.focus,
      sprintProgress: sprint.progress,
      sprintHorizon: sprint.horizon,
      taskCount: sprint.tasks.length,
      completedCount,
      blockedCount,
    });
  };

  const handleOpen = (isOpen: boolean) => {
    setOpen(isOpen);
    if (isOpen && !analysis && !analyzeMutation.isPending) {
      handleAnalyze();
    }
  };

  const risk = analysis ? riskConfig[analysis.riskLevel] || riskConfig.medium : riskConfig.medium;
  const RiskIcon = risk.icon;

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 w-7 p-0 text-muted-foreground hover:text-purple-400 hover:bg-purple-500/10"
          onClick={(e) => e.stopPropagation()}
        >
          <Brain className="w-4 h-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] bg-background border-white/10 max-h-[85vh]" onClick={(e) => e.stopPropagation()}>
        <DialogHeader>
          <DialogTitle className="font-display flex items-center gap-2">
            <Brain className="w-5 h-5 text-purple-400" />
            AI Analysis — {sprint.id}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            {sprint.name}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[65vh]">
          {analyzeMutation.isPending ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
              <p className="text-sm text-muted-foreground">AEGIS-1 is analyzing {sprint.id}...</p>
              <p className="text-xs text-muted-foreground/60">Applying neuroscience, CAS, and cybernetics frameworks</p>
            </div>
          ) : analysis ? (
            <div className="space-y-5 pr-4">
              {/* Health Score & Risk */}
              <div className="flex items-center gap-6">
                <HealthScoreRing score={analysis.healthScore} />
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={cn("text-xs", risk.color, risk.bgColor)}>
                      <RiskIcon className="w-3 h-3 mr-1" />
                      {analysis.riskLevel.toUpperCase()} RISK
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{analysis.summary}</p>
                </div>
              </div>

              <Separator className="border-white/5" />

              {/* Strengths */}
              <div>
                <h4 className="text-sm font-bold text-green-400 flex items-center gap-1.5 mb-2">
                  <CheckCircle2 className="w-4 h-4" />
                  Strengths
                </h4>
                <ul className="space-y-1.5">
                  {analysis.strengths.map((s, i) => (
                    <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                      <TrendingUp className="w-3.5 h-3.5 text-green-400/60 mt-0.5 shrink-0" />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Concerns */}
              <div>
                <h4 className="text-sm font-bold text-amber-400 flex items-center gap-1.5 mb-2">
                  <AlertTriangle className="w-4 h-4" />
                  Concerns
                </h4>
                <ul className="space-y-1.5">
                  {analysis.concerns.map((c, i) => (
                    <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400/60 mt-0.5 shrink-0" />
                      {c}
                    </li>
                  ))}
                </ul>
              </div>

              <Separator className="border-white/5" />

              {/* Recommendation */}
              <div className="glass-panel rounded-lg p-4">
                <h4 className="text-sm font-bold text-primary flex items-center gap-1.5 mb-2">
                  <Lightbulb className="w-4 h-4" />
                  Key Recommendation
                </h4>
                <p className="text-sm text-foreground">{analysis.recommendation}</p>
              </div>

              {/* Scientific Insight */}
              <div className="glass-panel rounded-lg p-4 border-l-4 border-purple-500/50">
                <h4 className="text-sm font-bold text-purple-400 flex items-center gap-1.5 mb-2">
                  <Microscope className="w-4 h-4" />
                  Scientific Insight
                </h4>
                <p className="text-sm text-muted-foreground italic">{analysis.scientificInsight}</p>
              </div>

              {/* Refresh */}
              <div className="flex justify-end">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:text-purple-400"
                  onClick={handleAnalyze}
                  disabled={analyzeMutation.isPending}
                >
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                  Re-analyze
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <Brain className="w-8 h-8 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">Click to analyze this sprint with AEGIS-1</p>
              <Button variant="outline" size="sm" onClick={handleAnalyze}>
                <Brain className="w-4 h-4 mr-2" />
                Analyze Sprint
              </Button>
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
