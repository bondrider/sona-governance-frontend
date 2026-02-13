import { trpc } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Brain, CheckCircle2, Copy, Zap, Clock, TrendingUp, Target, Sparkles } from "lucide-react";
import { Link } from "wouter";

// ═══════════════════════════════════════════════════════
// PROMPT GENIUS-MODE METRICS WIDGET
// ═══════════════════════════════════════════════════════

export function PromptMetrics() {
  const { data: prompts, isLoading } = trpc.promptHistory.list.useQuery({});

  if (isLoading) {
    return (
      <div className="glass-panel rounded-xl p-4 animate-pulse">
        <div className="h-6 bg-white/5 rounded w-48 mb-4" />
        <div className="grid grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-20 bg-white/5 rounded" />
          ))}
        </div>
      </div>
    );
  }

  if (!prompts || prompts.length === 0) {
    return (
      <div className="glass-panel rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-display font-bold flex items-center gap-2">
            <Brain className="w-4 h-4 text-purple-400" />
            Genius-Mode Prompt Metrics
          </h3>
          <Link href="/prompts/history">
            <Badge variant="outline" className="text-[10px] text-purple-400 border-purple-500/30 cursor-pointer hover:bg-purple-500/10">
              View History
            </Badge>
          </Link>
        </div>
        <p className="text-xs text-muted-foreground text-center py-4">
          No prompts generated yet. Use the Gaps & Recommendations tab in Sprint Detail to generate your first anti-drift prompt.
        </p>
      </div>
    );
  }

  // Calculate metrics
  const total = prompts.length;
  const generated = prompts.filter((p: any) => p.status === 'generated').length;
  const copied = prompts.filter((p: any) => p.status === 'copied').length;
  const executed = prompts.filter((p: any) => p.status === 'executed').length;
  const verified = prompts.filter((p: any) => p.status === 'verified').length;

  const successRate = total > 0 ? Math.round(((executed + verified) / total) * 100) : 0;
  const copyRate = total > 0 ? Math.round(((copied + executed + verified) / total) * 100) : 0;
  const verificationRate = (executed + verified) > 0 ? Math.round((verified / (executed + verified)) * 100) : 0;

  // Gap type breakdown
  const gapTypeMap: Record<string, { count: number; executed: number; verified: number }> = {};
  prompts.forEach((p: any) => {
    const gapId = p.gapId || 'unknown';
    // Extract gap type prefix (DRIFT, R, Insight, etc.)
    let gapType = 'Other';
    if (gapId.startsWith('DRIFT')) gapType = 'DRIFT';
    else if (gapId.startsWith('R')) gapType = 'Recommendation';
    else if (gapId.startsWith('Insight')) gapType = 'Insight';
    else if (gapId.startsWith('§')) gapType = 'Section';
    else if (gapId.startsWith('G')) gapType = 'Gap';
    else if (gapId.startsWith('Patent')) gapType = 'Patent';

    if (!gapTypeMap[gapType]) gapTypeMap[gapType] = { count: 0, executed: 0, verified: 0 };
    gapTypeMap[gapType].count++;
    if (p.status === 'executed' || p.status === 'verified') gapTypeMap[gapType].executed++;
    if (p.status === 'verified') gapTypeMap[gapType].verified++;
  });

  // Sprint breakdown
  const sprintMap: Record<string, number> = {};
  prompts.forEach((p: any) => {
    const sid = p.sprintId || 'unknown';
    sprintMap[sid] = (sprintMap[sid] || 0) + 1;
  });
  const topSprints = Object.entries(sprintMap)
    .sort(([, a], [, b]) => (b as number) - (a as number))
    .slice(0, 5);

  // Pipeline stages for visual funnel
  const pipeline = [
    { label: 'Generated', count: total, color: 'text-blue-400', bg: 'bg-blue-500/10' },
    { label: 'Copied', count: copied + executed + verified, color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
    { label: 'Executed', count: executed + verified, color: 'text-amber-400', bg: 'bg-amber-500/10' },
    { label: 'Verified', count: verified, color: 'text-green-400', bg: 'bg-green-500/10' },
  ];

  return (
    <div className="glass-panel rounded-xl p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-display font-bold flex items-center gap-2">
          <Brain className="w-4 h-4 text-purple-400" />
          Genius-Mode Prompt Metrics
        </h3>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-[10px] text-purple-400 border-purple-500/30">
            {total} prompts
          </Badge>
          <Link href="/prompts/history">
            <Badge variant="outline" className="text-[10px] text-primary border-primary/30 cursor-pointer hover:bg-primary/10">
              View All →
            </Badge>
          </Link>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-4 gap-3">
        <Tooltip>
          <TooltipTrigger asChild>
            <Card className="glass-card cursor-default">
              <CardContent className="pt-3 pb-3 text-center">
                <div className="text-2xl font-mono font-bold text-primary">{successRate}%</div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider mt-0.5 flex items-center justify-center gap-1">
                  <Target className="w-3 h-3" /> Execution Rate
                </div>
              </CardContent>
            </Card>
          </TooltipTrigger>
          <TooltipContent><p className="text-xs">Percentage of generated prompts that were actually executed in Manus ({executed + verified}/{total})</p></TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Card className="glass-card cursor-default">
              <CardContent className="pt-3 pb-3 text-center">
                <div className="text-2xl font-mono font-bold text-cyan-400">{copyRate}%</div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider mt-0.5 flex items-center justify-center gap-1">
                  <Copy className="w-3 h-3" /> Copy Rate
                </div>
              </CardContent>
            </Card>
          </TooltipTrigger>
          <TooltipContent><p className="text-xs">Percentage of prompts that were copied to clipboard for use ({copied + executed + verified}/{total})</p></TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Card className="glass-card cursor-default">
              <CardContent className="pt-3 pb-3 text-center">
                <div className="text-2xl font-mono font-bold text-green-400">{verificationRate}%</div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider mt-0.5 flex items-center justify-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Verified
                </div>
              </CardContent>
            </Card>
          </TooltipTrigger>
          <TooltipContent><p className="text-xs">Of executed prompts, how many were verified as successfully resolving the gap ({verified}/{executed + verified})</p></TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Card className="glass-card cursor-default">
              <CardContent className="pt-3 pb-3 text-center">
                <div className="text-2xl font-mono font-bold text-amber-400">{generated}</div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider mt-0.5 flex items-center justify-center gap-1">
                  <Clock className="w-3 h-3" /> Pending
                </div>
              </CardContent>
            </Card>
          </TooltipTrigger>
          <TooltipContent><p className="text-xs">Prompts generated but not yet copied or executed — consider reviewing these for action</p></TooltipContent>
        </Tooltip>
      </div>

      {/* Pipeline Funnel */}
      <div className="flex items-center gap-1">
        {pipeline.map((stage, idx) => {
          const width = total > 0 ? Math.max(15, (stage.count / total) * 100) : 25;
          return (
            <Tooltip key={stage.label}>
              <TooltipTrigger asChild>
                <div
                  className={`${stage.bg} rounded py-1.5 text-center transition-all cursor-default`}
                  style={{ width: `${width}%` }}
                >
                  <div className={`text-xs font-mono font-bold ${stage.color}`}>{stage.count}</div>
                  <div className="text-[9px] text-muted-foreground">{stage.label}</div>
                </div>
              </TooltipTrigger>
              <TooltipContent><p className="text-xs">{stage.count} prompts at the "{stage.label}" stage</p></TooltipContent>
            </Tooltip>
          );
        })}
      </div>

      {/* Bottom Row: Gap Type Breakdown + Top Sprints */}
      <div className="grid grid-cols-2 gap-4">
        {/* Gap Type Breakdown */}
        <div>
          <h4 className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-purple-400" /> By Gap Type
          </h4>
          <div className="space-y-1">
            {Object.entries(gapTypeMap).map(([type, data]) => (
              <div key={type} className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{type}</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-foreground">{data.count}</span>
                  {data.executed > 0 && (
                    <Badge variant="outline" className="text-[8px] text-green-400 bg-green-500/10">
                      {data.executed} exec
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Sprints */}
        <div>
          <h4 className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1">
            <TrendingUp className="w-3 h-3 text-cyan-400" /> Top Sprints
          </h4>
          <div className="space-y-1">
            {topSprints.map(([sprintId, count]) => (
              <div key={sprintId} className="flex items-center justify-between text-xs">
                <Link href={`/sprint/${sprintId}`}>
                  <span className="text-primary hover:underline cursor-pointer">{sprintId}</span>
                </Link>
                <div className="flex items-center gap-2">
                  <div className="h-1.5 rounded-full bg-primary/20 w-16">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${Math.min(100, ((count as number) / total) * 100)}%` }}
                    />
                  </div>
                  <span className="font-mono text-muted-foreground w-4 text-right">{count as number}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
