import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { useAsyncJob } from "@/hooks/useAsyncJob";
import {
  Activity, AlertTriangle, ArrowDown, ArrowRight, ArrowUp,
  Brain, CheckCircle2, Clock, Code2, Loader2, Microscope,
  RefreshCw, Rocket, Shield, Target, TrendingUp, Zap
} from "lucide-react";
import { useCallback } from "react";

interface EvolutionData {
  evolutionPhase: string;
  maturityScore: number;
  trajectoryDirection: string;
  milestones: { title: string; status: string; impact: string }[];
  technicalDebt: { score: number; hotspots: string[] };
  architecturalHealth: { score: number; strengths: string[]; weaknesses: string[] };
  teamVelocityAssessment: string;
  sixMonthProjection: string;
  criticalPathAnalysis: string;
  innovationIndex: number;
  generatedAt: string;
}

function ScoreGauge({ score, label, color }: { score: number; label: string; color: string }) {
  return (
    <div className="text-center">
      <div className="relative w-24 h-24 mx-auto">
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
          <span className={cn("text-xl font-mono font-bold", color)}>{score}</span>
        </div>
      </div>
      <p className="text-xs text-muted-foreground mt-2 uppercase tracking-wider">{label}</p>
    </div>
  );
}

const trajectoryIcons: Record<string, { icon: typeof ArrowUp; color: string; label: string }> = {
  ascending: { icon: ArrowUp, color: 'text-green-400', label: 'Ascending' },
  stable: { icon: ArrowRight, color: 'text-amber-400', label: 'Stable' },
  declining: { icon: ArrowDown, color: 'text-red-400', label: 'Declining' },
  pivoting: { icon: RefreshCw, color: 'text-purple-400', label: 'Pivoting' },
};

const milestoneStatusConfig: Record<string, { icon: typeof CheckCircle2; color: string }> = {
  achieved: { icon: CheckCircle2, color: 'text-green-400' },
  'in-progress': { icon: Clock, color: 'text-primary' },
  upcoming: { icon: Target, color: 'text-muted-foreground' },
};

export function ProjectEvolution() {
  // V0.2.14: DB-backed async
  const mutation = trpc.aiInsights.analyzeEvolution.useMutation();
  const asyncJob = useAsyncJob<EvolutionData>();

  const handleAnalyze = useCallback(() => {
    asyncJob.submit(async () => {
      const result = await mutation.mutateAsync();
      return result as { jobId: string };
    });
  }, [mutation, asyncJob]);

  const data = asyncJob.data;

  if (!data && !asyncJob.isLoading && !asyncJob.error) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-4">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary/20 to-purple-600/20 flex items-center justify-center">
          <Activity className="w-8 h-8 text-primary" />
        </div>
        <h3 className="text-xl font-display font-bold">Project Evolution Analysis</h3>
        <p className="text-sm text-muted-foreground max-w-md text-center">
          AEGIS-1 will analyze the full trajectory of the Quantum Collective — maturity, technical debt,
          architectural health, velocity, and a 6-month projection.
        </p>
        <Button onClick={handleAnalyze} className="mt-2">
          <Brain className="w-4 h-4 mr-2" />
          Run Evolution Analysis
        </Button>
      </div>
    );
  }

  if (asyncJob.isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3">
        <Loader2 className="w-10 h-10 text-purple-400 animate-spin" />
        <p className="text-sm text-muted-foreground">AEGIS-1 is analyzing project evolution...</p>
        <p className="text-xs text-muted-foreground/60">
          {asyncJob.progress || 'Evaluating maturity, debt, architecture, and trajectory'}
        </p>
        {asyncJob.jobId && (
          <p className="text-[10px] text-muted-foreground/30 font-mono">Job: {asyncJob.jobId}</p>
        )}
      </div>
    );
  }

  if (asyncJob.error) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-4">
        <AlertTriangle className="w-10 h-10 text-red-400" />
        <p className="text-lg font-display font-bold text-red-400">Analysis Failed</p>
        <p className="text-sm text-muted-foreground max-w-md text-center">{asyncJob.error}</p>
        <Button onClick={handleAnalyze} className="mt-2">
          <RefreshCw className="w-4 h-4 mr-2" />
          Retry
        </Button>
      </div>
    );
  }

  if (!data) return null;

  const trajectory = trajectoryIcons[data.trajectoryDirection] || trajectoryIcons.stable;
  const TrajectoryIcon = trajectory.icon;

  return (
    <div className="space-y-6">
      {/* Top Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <ScoreGauge
          score={data.maturityScore}
          label="Maturity"
          color={data.maturityScore >= 60 ? 'text-green-400' : data.maturityScore >= 40 ? 'text-amber-400' : 'text-red-400'}
        />
        <ScoreGauge
          score={100 - data.technicalDebt.score}
          label="Debt-Free"
          color={data.technicalDebt.score <= 30 ? 'text-green-400' : data.technicalDebt.score <= 60 ? 'text-amber-400' : 'text-red-400'}
        />
        <ScoreGauge
          score={data.architecturalHealth.score}
          label="Architecture"
          color={data.architecturalHealth.score >= 60 ? 'text-green-400' : data.architecturalHealth.score >= 40 ? 'text-amber-400' : 'text-red-400'}
        />
        <ScoreGauge
          score={data.innovationIndex}
          label="Innovation"
          color={data.innovationIndex >= 60 ? 'text-purple-400' : data.innovationIndex >= 40 ? 'text-amber-400' : 'text-muted-foreground'}
        />
      </div>

      {/* Evolution Phase & Trajectory */}
      <Card className="glass-card">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-display font-bold flex items-center gap-2">
                <Rocket className="w-5 h-5 text-primary" />
                Evolution Phase
              </h3>
              <p className="text-sm text-muted-foreground mt-1">{data.evolutionPhase}</p>
            </div>
            <Badge variant="outline" className={cn("text-sm gap-1", trajectory.color)}>
              <TrajectoryIcon className="w-4 h-4" />
              {trajectory.label}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Milestones */}
      {data.milestones.length > 0 && (
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="text-lg font-display flex items-center gap-2">
              <Target className="w-5 h-5 text-primary" />
              Key Milestones
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.milestones.map((m, i) => {
                const statusCfg = milestoneStatusConfig[m.status] || milestoneStatusConfig.upcoming;
                const StatusIcon = statusCfg.icon;
                return (
                  <div key={i} className="flex items-start gap-3 glass-panel rounded-lg p-3">
                    <StatusIcon className={cn("w-5 h-5 mt-0.5 shrink-0", statusCfg.color)} />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{m.title}</span>
                        <Badge variant="outline" className="text-[10px] h-5">
                          {m.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{m.impact}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Technical Debt & Architecture — Side by Side */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Technical Debt */}
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="text-lg font-display flex items-center gap-2">
              <Code2 className="w-5 h-5 text-amber-400" />
              Technical Debt
              <Badge variant="outline" className={cn(
                "ml-auto text-xs",
                data.technicalDebt.score <= 30 ? "text-green-400 border-green-500/30" :
                data.technicalDebt.score <= 60 ? "text-amber-400 border-amber-500/30" :
                "text-red-400 border-red-500/30"
              )}>
                {data.technicalDebt.score}/100
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Progress value={data.technicalDebt.score} className="h-2 mb-4" />
            {data.technicalDebt.hotspots.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-bold">Hotspots</p>
                {data.technicalDebt.hotspots.map((h, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400/60 mt-0.5 shrink-0" />
                    {h}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Architectural Health */}
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="text-lg font-display flex items-center gap-2">
              <Shield className="w-5 h-5 text-green-400" />
              Architecture Health
              <Badge variant="outline" className={cn(
                "ml-auto text-xs",
                data.architecturalHealth.score >= 60 ? "text-green-400 border-green-500/30" :
                data.architecturalHealth.score >= 40 ? "text-amber-400 border-amber-500/30" :
                "text-red-400 border-red-500/30"
              )}>
                {data.architecturalHealth.score}/100
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Progress value={data.architecturalHealth.score} className="h-2 mb-4" />
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-green-400 uppercase tracking-wider font-bold mb-2">Strengths</p>
                {data.architecturalHealth.strengths.map((s, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm text-muted-foreground mb-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-400/60 mt-0.5 shrink-0" />
                    {s}
                  </div>
                ))}
              </div>
              <div>
                <p className="text-xs text-red-400 uppercase tracking-wider font-bold mb-2">Weaknesses</p>
                {data.architecturalHealth.weaknesses.map((w, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm text-muted-foreground mb-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-400/60 mt-0.5 shrink-0" />
                    {w}
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Projections */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="glass-card">
          <CardContent className="pt-6">
            <h4 className="text-sm font-bold text-primary flex items-center gap-1.5 mb-2">
              <TrendingUp className="w-4 h-4" />
              Velocity Assessment
            </h4>
            <p className="text-sm text-muted-foreground">{data.teamVelocityAssessment}</p>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardContent className="pt-6">
            <h4 className="text-sm font-bold text-purple-400 flex items-center gap-1.5 mb-2">
              <Microscope className="w-4 h-4" />
              Critical Path
            </h4>
            <p className="text-sm text-muted-foreground">{data.criticalPathAnalysis}</p>
          </CardContent>
        </Card>

        <Card className="glass-card border-l-4 border-primary/50">
          <CardContent className="pt-6">
            <h4 className="text-sm font-bold text-cyan-400 flex items-center gap-1.5 mb-2">
              <Zap className="w-4 h-4" />
              6-Month Projection
            </h4>
            <p className="text-sm text-muted-foreground">{data.sixMonthProjection}</p>
          </CardContent>
        </Card>
      </div>

      {/* Refresh & Timestamp */}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Generated: {data.generatedAt ? new Date(data.generatedAt).toLocaleString() : 'N/A'}</span>
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:text-purple-400"
          onClick={handleAnalyze}
          disabled={asyncJob.isLoading}
        >
          <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
          Re-analyze
        </Button>
      </div>
    </div>
  );
}
