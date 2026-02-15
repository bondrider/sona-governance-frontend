import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { trpc } from "@/lib/trpc";
import { useState, useCallback, useEffect } from "react";
import { useAsyncJob } from "@/hooks/useAsyncJob";
import { toast } from "sonner";
import { Streamdown } from "streamdown";
import {
  Brain,
  ChevronDown,
  ChevronUp,
  ClipboardCopy,
  Code2,
  FileText,
  Loader2,
  Rocket,
  Search,
  Server,
  Shield,
  TestTube2,
  Zap,
  Check,
  AlertTriangle,
  Target,
  Share2,
} from "lucide-react";

// ── Types ──────────────────────────────────────────────
interface Gap {
  title: string;
  severity: "critical" | "high" | "medium" | "low";
  description: string;
  affectedSprint: string | null;
  prompt: string;
}

interface Dimension {
  name: string;
  score: number;
  gaps: Gap[];
}

interface GapAnalysisResult {
  overallScore: number;
  summary: string;
  dimensions: Dimension[];
}

// ── Config ─────────────────────────────────────────────
const SEVERITY_CONFIG: Record<string, { color: string; bg: string }> = {
  critical: { color: "text-red-400", bg: "bg-red-500/10 border-red-500/20" },
  high: { color: "text-orange-400", bg: "bg-orange-500/10 border-orange-500/20" },
  medium: { color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/20" },
  low: { color: "text-blue-400", bg: "bg-blue-500/10 border-blue-500/20" },
};

const DIMENSION_ICONS: Record<string, any> = {
  Code: Code2,
  Tests: TestTube2,
  Documentation: FileText,
  Functionality: Zap,
  Deployment: Server,
};

const DIMENSION_COLORS: Record<string, string> = {
  Code: "text-cyan-400",
  Tests: "text-green-400",
  Documentation: "text-amber-400",
  Functionality: "text-purple-400",
  Deployment: "text-pink-400",
};

// ── Copy Button ────────────────────────────────────────
function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      toast.success(`${label} copied to clipboard`);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [text, label]);

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleCopy}
      className="h-7 px-2 text-[10px] gap-1 text-muted-foreground hover:text-primary"
    >
      {copied ? <Check className="w-3 h-3 text-green-400" /> : <ClipboardCopy className="w-3 h-3" />}
      {copied ? "Copied" : `Copy ${label}`}
    </Button>
  );
}

// ── Share Button ──────────────────────────────────────
function ShareButton({ text, title, label }: { text: string; title: string; label: string }) {
  const [shared, setShared] = useState(false);
  const handleShare = useCallback(async () => {
    const shareData = {
      title: `SONA Gap Analysis — ${title}`,
      text: text,
    };
    try {
      if (navigator.share && navigator.canShare?.(shareData)) {
        await navigator.share(shareData);
        setShared(true);
        toast.success(`${label} shared`);
      } else {
        // Fallback: copy formatted text with context
        const formatted = `🔍 SONA Gap Analysis — ${title}\n\n${text}`;
        await navigator.clipboard.writeText(formatted);
        setShared(true);
        toast.success(`${label} copied to clipboard (share not available)`);
      }
    } catch (err: any) {
      if (err?.name !== "AbortError") {
        await navigator.clipboard.writeText(text);
        setShared(true);
        toast.success(`${label} copied to clipboard`);
      }
    }
    setTimeout(() => setShared(false), 2000);
  }, [text, title, label]);

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleShare}
      className="h-7 px-2 text-[10px] gap-1 text-muted-foreground hover:text-purple-400"
    >
      {shared ? <Check className="w-3 h-3 text-green-400" /> : <Share2 className="w-3 h-3" />}
      {shared ? "Shared" : `Share ${label}`}
    </Button>
  );
}

// ── Score Ring ──────────────────────────────────────────
function ScoreRing({ score, size = 80, label }: { score: number; size?: number; label?: string }) {
  const radius = (size - 8) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = score >= 80 ? "#22c55e" : score >= 60 ? "#eab308" : score >= 40 ? "#f97316" : "#ef4444";

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={size} height={size} className="transform -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="4" />
        <circle
          cx={size / 2} cy={size / 2} r={radius} fill="none"
          stroke={color} strokeWidth="4" strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 1s ease" }}
        />
        <text
          x={size / 2} y={size / 2}
          textAnchor="middle" dominantBaseline="central"
          fill={color} fontSize={size * 0.28} fontWeight="bold"
          transform={`rotate(90, ${size / 2}, ${size / 2})`}
        >
          {score}
        </text>
      </svg>
      {label && <span className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</span>}
    </div>
  );
}

// ── Main Component ─────────────────────────────────────
export default function VersionGapAnalysis() {
  const { data: versions = [], isLoading: versionsLoading } = trpc.versions.list.useQuery();
  const [selectedVersion, setSelectedVersion] = useState<string | null>(null);
  const [result, setResult] = useState<GapAnalysisResult | null>(null);
  const [expandedDim, setExpandedDim] = useState<string | null>(null);
  const [expandedGap, setExpandedGap] = useState<string | null>(null);

  // ASYNC JOB PATTERN: Use useAsyncJob for proxy-timeout-resilient LLM calls
  const asyncJob = useAsyncJob<GapAnalysisResult>();
  const analyzeMut = trpc.gapAnalysis.analyzeVersion.useMutation();

  // When async job completes, update the result state
  useEffect(() => {
    if (asyncJob.status === 'completed' && asyncJob.data) {
      setResult(asyncJob.data);
      toast.success("Gap analysis complete");
    }
    if (asyncJob.status === 'failed') {
      toast.error(asyncJob.error || 'Gap analysis failed');
    }
  }, [asyncJob.status, asyncJob.data]);

  const handleAnalyze = () => {
    if (!selectedVersion) return;
    setResult(null);
    setExpandedDim(null);
    setExpandedGap(null);
    asyncJob.submit(() => analyzeMut.mutateAsync({ versionTag: selectedVersion }));
  };

  const totalGaps = result?.dimensions.reduce((acc, d) => acc + d.gaps.length, 0) || 0;
  const criticalGaps = result?.dimensions.reduce((acc, d) => acc + d.gaps.filter(g => g.severity === "critical").length, 0) || 0;
  const highGaps = result?.dimensions.reduce((acc, d) => acc + d.gaps.filter(g => g.severity === "high").length, 0) || 0;

  // Generate a combined prompt for all gaps
  const allPromptsText = result?.dimensions.flatMap(d =>
    d.gaps.map(g => `## [${d.name}] ${g.title} (${g.severity})\n\n${g.prompt}`)
  ).join("\n\n---\n\n") || "";

  return (
    <>
      <PageHeader title="Version Gap Analysis" badge="AEGIS-1" />

      <main className="container py-6 space-y-6">
        {/* Version Selector */}
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-end">
          <div className="flex-1 space-y-2">
            <label className="text-xs text-muted-foreground uppercase tracking-wider">Select Version</label>
            <div className="flex gap-2 flex-wrap">
              {versionsLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
              ) : versions.length === 0 ? (
                <p className="text-sm text-muted-foreground">No versions found. Create versions in the Versions page first.</p>
              ) : (
                versions.map((v: any) => (
                  <Button
                    key={v.versionTag}
                    variant={selectedVersion === v.versionTag ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedVersion(v.versionTag)}
                    className={`gap-2 ${selectedVersion === v.versionTag ? "bg-primary text-primary-foreground" : "border-white/10"}`}
                  >
                    <span className="font-mono text-xs">{v.versionTag}</span>
                    <span className="text-muted-foreground">{v.name}</span>
                  </Button>
                ))
              )}
            </div>
          </div>

          <Button
            onClick={handleAnalyze}
            disabled={!selectedVersion || asyncJob.isLoading}
            className="bg-gradient-to-r from-purple-600 to-pink-600 text-white gap-2 shadow-[0_0_20px_rgba(168,85,247,0.3)]"
          >
            {asyncJob.isLoading ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> {asyncJob.progress || 'Analyzing...'}</>
            ) : (
              <><Search className="w-4 h-4" /> Analyze Gaps</>
            )}
          </Button>
        </div>

        {/* Loading State */}
{asyncJob.isLoading && (
           <div className="flex flex-col items-center justify-center py-16 gap-4">
            <div className="relative">
              <Brain className="w-16 h-16 text-purple-400 animate-pulse" />
              <div className="absolute -inset-4 rounded-full bg-purple-500/10 animate-ping" />
            </div>
            <p className="text-muted-foreground text-sm">AEGIS-1 is analyzing version gaps across 5 dimensions...</p>
            <p className="text-[10px] text-muted-foreground font-mono">Cybernetics · Theory of Constraints · Cognitive Load · Information Theory</p>
          </div>
        )}

        {/* Results */}
        {result && (
          <div className="space-y-6">
            {/* Overview Bar */}
            <div className="glass-panel rounded-xl p-6 flex flex-col md:flex-row gap-6 items-center">
              <ScoreRing score={result.overallScore} size={100} label="Overall" />

              <div className="flex-1 space-y-3">
                <h3 className="text-lg font-display font-bold">Gap Analysis Results</h3>
                <p className="text-sm text-muted-foreground">{result.summary}</p>
                <div className="flex gap-4 text-xs">
                  <span className="flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3 text-red-400" />
                    <span className="text-red-400 font-bold">{criticalGaps}</span> critical
                  </span>
                  <span className="flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3 text-orange-400" />
                    <span className="text-orange-400 font-bold">{highGaps}</span> high
                  </span>
                  <span className="flex items-center gap-1">
                    <Target className="w-3 h-3 text-muted-foreground" />
                    <span className="font-bold">{totalGaps}</span> total gaps
                  </span>
                </div>
              </div>

              {/* Dimension Scores */}
              <div className="flex gap-3">
                {result.dimensions.map(d => (
                  <ScoreRing key={d.name} score={d.score} size={60} label={d.name} />
                ))}
              </div>
            </div>

            {/* Copy & Share All Prompts */}
            <div className="flex justify-end gap-2">
              <ShareButton
                text={allPromptsText}
                title={`${selectedVersion} — All Gaps (${totalGaps})`}
                label="All Prompts"
              />
              <CopyButton text={allPromptsText} label="All Prompts" />
            </div>

            {/* Dimensions */}
            {result.dimensions.map(dim => {
              const Icon = DIMENSION_ICONS[dim.name] || Code2;
              const color = DIMENSION_COLORS[dim.name] || "text-cyan-400";
              const isExpanded = expandedDim === dim.name;

              return (
                <div key={dim.name} className="glass-panel rounded-xl overflow-hidden">
                  {/* Dimension Header */}
                  <button
                    onClick={() => setExpandedDim(isExpanded ? null : dim.name)}
                    className="w-full flex items-center gap-4 p-4 hover:bg-white/[0.02] transition-colors"
                  >
                    <Icon className={`w-5 h-5 ${color}`} />
                    <span className={`font-display font-bold ${color}`}>{dim.name}</span>
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {dim.score}/100
                    </Badge>
                    <div className="flex-1 mx-4">
                      <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-1000"
                          style={{
                            width: `${dim.score}%`,
                            background: dim.score >= 80 ? "#22c55e" : dim.score >= 60 ? "#eab308" : dim.score >= 40 ? "#f97316" : "#ef4444",
                          }}
                        />
                      </div>
                    </div>
                    <Badge variant="outline" className="text-[10px] border-white/10">
                      {dim.gaps.length} gaps
                    </Badge>
                    {isExpanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                  </button>

                  {/* Gaps List */}
                  {isExpanded && (
                    <div className="border-t border-white/5 divide-y divide-white/5">
                      {dim.gaps.map((gap, i) => {
                        const gapKey = `${dim.name}-${i}`;
                        const isGapExpanded = expandedGap === gapKey;
                        const sev = SEVERITY_CONFIG[gap.severity] || SEVERITY_CONFIG.medium;

                        return (
                          <div key={gapKey} className="group">
                            {/* Gap Header */}
                            <button
                              onClick={() => setExpandedGap(isGapExpanded ? null : gapKey)}
                              className="w-full flex items-center gap-3 p-4 pl-12 hover:bg-white/[0.02] transition-colors"
                            >
                              <Badge variant="outline" className={`text-[10px] ${sev.color} border-current/30`}>
                                {gap.severity}
                              </Badge>
                              <span className="text-sm font-medium text-left flex-1">{gap.title}</span>
                              {gap.affectedSprint && (
                                <Badge variant="outline" className="text-[10px] border-primary/30 text-primary font-mono">
                                  {gap.affectedSprint}
                                </Badge>
                              )}
                              {isGapExpanded ? <ChevronUp className="w-3 h-3 text-muted-foreground" /> : <ChevronDown className="w-3 h-3 text-muted-foreground" />}
                            </button>

                            {/* Gap Detail */}
                            {isGapExpanded && (
                              <div className="px-12 pb-4 space-y-3">
                                <p className="text-sm text-muted-foreground">{gap.description}</p>

                                <Separator className="bg-white/5" />

                                {/* Prompt */}
                                <div className="space-y-2">
                                  <div className="flex items-center justify-between">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-purple-400 flex items-center gap-1.5">
                                      <Rocket className="w-3.5 h-3.5" />
                                      Manus Prompt to Close Gap
                                    </h4>
                                    <div className="flex gap-1">
                                      <ShareButton
                                        text={`[${dim.name}] ${gap.title} (${gap.severity})\n\n${gap.description}\n\n--- PROMPT ---\n\n${gap.prompt}`}
                                        title={`${selectedVersion} — ${gap.title}`}
                                        label="Prompt"
                                      />
                                      <CopyButton text={gap.prompt} label="Prompt" />
                                    </div>
                                  </div>
                                  <div className="p-4 rounded-lg bg-purple-500/5 border border-purple-500/10 prose prose-invert prose-sm max-w-none">
                                    <Streamdown>{gap.prompt}</Streamdown>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Empty State */}
        {!result && !asyncJob.isLoading && (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <Shield className="w-16 h-16 text-muted-foreground/30" />
            <h3 className="text-lg font-display font-bold text-muted-foreground">Version Gap Analysis</h3>
            <p className="text-sm text-muted-foreground text-center max-w-md">
              Select a version above and click <strong>Analyze Gaps</strong> to run a deep AI analysis across 5 dimensions:
              Code, Tests, Documentation, Functionality, and Deployment.
            </p>
            <p className="text-[10px] text-muted-foreground font-mono">
              AEGIS-1 applies Cybernetics, Theory of Constraints, and Information Theory
            </p>
          </div>
        )}
      </main>
    </>
  );
}
