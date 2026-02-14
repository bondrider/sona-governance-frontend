/**
 * ErrorLogViewer — Error capture, AI analysis, and sprint traceability.
 *
 * Sprint: S10 — Quality, Observability & Hardening
 *
 * Features:
 * - Submit errors with context, severity, and sprint/task linking
 * - AI analysis via AEGIS-1 (root cause, impact, suggested fix)
 * - Copy buttons for original error and AI analysis
 * - Filter by status, severity, source type, and date range
 * - Share button for errors and AI analysis
 * - Sprint/task traceability with direct links
 */

import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { trpc } from "@/lib/trpc";
import { useSprintData } from "@/hooks/useSprintData";
import { useState, useMemo } from "react";
import { toast } from "sonner";
import { Streamdown } from "streamdown";
import {
  AlertTriangle, Bug, Brain, Copy, Check, ChevronDown, ChevronUp,
  Filter, Loader2, Plus, Search, Shield, Target, Zap, XCircle,
  CheckCircle2, Clock, ArrowRight, Flame, Share2, Calendar, X
} from "lucide-react";

const SEVERITY_CONFIG = {
  critical: { icon: Flame, color: "text-red-400", bg: "bg-red-500/10", border: "border-red-500/30", label: "Critical" },
  high: { icon: Zap, color: "text-orange-400", bg: "bg-orange-500/10", border: "border-orange-500/30", label: "High" },
  medium: { icon: AlertTriangle, color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/30", label: "Medium" },
  low: { icon: Shield, color: "text-green-400", bg: "bg-green-500/10", border: "border-green-500/30", label: "Low" },
};

const SOURCE_CONFIG: Record<string, { color: string; label: string }> = {
  manual: { color: "text-blue-400 border-blue-500/30", label: "Manual" },
  "frontend-crash": { color: "text-red-400 border-red-500/30", label: "React Crash" },
  "frontend-unhandled": { color: "text-orange-400 border-orange-500/30", label: "JS Error" },
  "frontend-promise": { color: "text-amber-400 border-amber-500/30", label: "Promise" },
  "trpc-query": { color: "text-cyan-400 border-cyan-500/30", label: "tRPC Query" },
  "trpc-mutation": { color: "text-purple-400 border-purple-500/30", label: "tRPC Mutation" },
  "server-middleware": { color: "text-pink-400 border-pink-500/30", label: "Server" },
  "server-cron": { color: "text-indigo-400 border-indigo-500/30", label: "Cron" },
};

const STATUS_CONFIG: Record<string, { icon: typeof Clock; color: string; label: string }> = {
  new: { icon: Plus, color: "text-blue-400", label: "New" },
  analyzing: { icon: Loader2, color: "text-amber-400", label: "Analyzing" },
  analyzed: { icon: Brain, color: "text-purple-400", label: "Analyzed" },
  resolved: { icon: CheckCircle2, color: "text-green-400", label: "Resolved" },
  "wont-fix": { icon: XCircle, color: "text-muted-foreground", label: "Won't Fix" },
};

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success(`${label} copied to clipboard`);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy");
    }
  };
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="sm" onClick={handleCopy} className="h-7 px-2 gap-1.5 text-xs">
          {copied ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
          {copied ? "Copied" : `Copy ${label}`}
        </Button>
      </TooltipTrigger>
      <TooltipContent>Copy {label} to clipboard</TooltipContent>
    </Tooltip>
  );
}

function ShareButton({ text, title }: { text: string; title: string }) {
  const [shared, setShared] = useState(false);
  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title, text });
        setShared(true);
      } else {
        await navigator.clipboard.writeText(text);
        setShared(true);
        toast.success("Copied to clipboard for sharing");
      }
      setTimeout(() => setShared(false), 2000);
    } catch {
      // User cancelled share dialog — not an error
    }
  };
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="sm" onClick={handleShare} className="h-7 px-2 gap-1.5 text-xs">
          {shared ? <Check className="w-3 h-3 text-green-400" /> : <Share2 className="w-3 h-3" />}
          {shared ? "Shared" : "Share"}
        </Button>
      </TooltipTrigger>
      <TooltipContent>Share via system share dialog or copy</TooltipContent>
    </Tooltip>
  );
}

export default function ErrorLogViewer() {
  const { sprints } = useSprintData();
  const [showSubmitForm, setShowSubmitForm] = useState(false);
  const [expandedError, setExpandedError] = useState<number | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterSeverity, setFilterSeverity] = useState<string>("all");
  const [filterSource, setFilterSource] = useState<string>("all");
  const [filterDateFrom, setFilterDateFrom] = useState<string>("");
  const [filterDateTo, setFilterDateTo] = useState<string>("");
  const [showFilters, setShowFilters] = useState(false);

  // Form state
  const [errorText, setErrorText] = useState("");
  const [context, setContext] = useState("");
  const [selectedSprint, setSelectedSprint] = useState("");
  const [selectedTask, setSelectedTask] = useState("");
  const [severity, setSeverity] = useState<"critical" | "high" | "medium" | "low">("medium");

  const utils = trpc.useUtils();

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filterStatus !== "all") count++;
    if (filterSeverity !== "all") count++;
    if (filterSource !== "all") count++;
    if (filterDateFrom) count++;
    if (filterDateTo) count++;
    return count;
  }, [filterStatus, filterSeverity, filterSource, filterDateFrom, filterDateTo]);

  const errorListQuery = trpc.errorLogs.list.useQuery(
    {
      ...(filterStatus !== "all" ? { status: filterStatus } : {}),
      ...(filterSeverity !== "all" ? { severity: filterSeverity } : {}),
      ...(filterSource !== "all" ? { source: filterSource } : {}),
      ...(filterDateFrom ? { dateFrom: new Date(filterDateFrom) } : {}),
      ...(filterDateTo ? { dateTo: new Date(filterDateTo + "T23:59:59") } : {}),
    },
    { refetchInterval: 30_000 }
  );

  const statsQuery = trpc.errorLogs.stats.useQuery(undefined, { refetchInterval: 30_000 });

  const submitMut = trpc.errorLogs.submit.useMutation({
    onSuccess: (data) => {
      toast.success(`Error #${data.id} submitted`);
      setErrorText("");
      setContext("");
      setSelectedSprint("");
      setSelectedTask("");
      setSeverity("medium");
      setShowSubmitForm(false);
      utils.errorLogs.list.invalidate();
      utils.errorLogs.stats.invalidate();
    },
    onError: () => toast.error("Failed to submit error"),
  });

  const analyzeMut = trpc.errorLogs.analyze.useMutation({
    onSuccess: () => {
      toast.success("AI analysis complete");
      utils.errorLogs.list.invalidate();
      utils.errorLogs.stats.invalidate();
    },
    onError: () => toast.error("AI analysis failed"),
  });

  const updateStatusMut = trpc.errorLogs.updateStatus.useMutation({
    onSuccess: () => {
      utils.errorLogs.list.invalidate();
      utils.errorLogs.stats.invalidate();
    },
  });

  const selectedSprintObj = useMemo(
    () => sprints.find(s => s.id === selectedSprint),
    [sprints, selectedSprint]
  );

  const clearAllFilters = () => {
    setFilterStatus("all");
    setFilterSeverity("all");
    setFilterSource("all");
    setFilterDateFrom("");
    setFilterDateTo("");
  };

  const errors = errorListQuery.data ?? [];
  const stats = statsQuery.data;

  const formatErrorForShare = (err: any) => {
    let text = `SONA Error #${err.id}\n`;
    text += `Severity: ${err.severity}\n`;
    text += `Status: ${err.status}\n`;
    if (err.sprintId || err.aiSprintMapping) text += `Sprint: ${err.aiSprintMapping || err.sprintId}\n`;
    text += `\n--- Error ---\n${err.errorText}\n`;
    if (err.context) text += `\n--- Context ---\n${err.context}\n`;
    if (err.aiAnalysis) text += `\n--- AI Analysis ---\n${err.aiAnalysis}\n`;
    if (err.aiSuggestedFix) text += `\n--- Suggested Fix ---\n${err.aiSuggestedFix}\n`;
    return text;
  };

  return (
    <>
      <PageHeader title="ERROR LOG" badge="AEGIS-1" badgeColor="red" icon={Bug} />

      <main className="flex-1 container py-8 space-y-6">
        {/* ═══ Stats Bar ═══ */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {[
              { label: "Total", value: stats.total, color: "text-white" },
              { label: "New", value: stats.new, color: "text-blue-400" },
              { label: "Analyzing", value: stats.analyzing, color: "text-amber-400" },
              { label: "Analyzed", value: stats.analyzed, color: "text-purple-400" },
              { label: "Resolved", value: stats.resolved, color: "text-green-400" },
            ].map(s => (
              <div key={s.label} className="glass-panel p-3 rounded-lg text-center">
                <div className={`text-2xl font-mono font-bold ${s.color}`}>{s.value}</div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* ═══ Action Bar ═══ */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <Brain className="w-5 h-5 text-primary" />
            <div>
              <h2 className="text-lg font-display font-bold">Error Diagnostic Engine</h2>
              <p className="text-xs text-muted-foreground">AI-powered error analysis with sprint traceability</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              className={`gap-1.5 text-xs ${activeFilterCount > 0 ? "border-primary/50 text-primary" : ""}`}
            >
              <Filter className="w-3.5 h-3.5" />
              Filters
              {activeFilterCount > 0 && (
                <Badge className="ml-1 h-4 w-4 p-0 flex items-center justify-center text-[9px] bg-primary text-primary-foreground rounded-full">
                  {activeFilterCount}
                </Badge>
              )}
            </Button>
            <Button
              onClick={() => setShowSubmitForm(!showSubmitForm)}
              className="bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 text-white gap-2"
            >
              <Plus className="w-4 h-4" />
              Submit Error
            </Button>
          </div>
        </div>

        {/* ═══ Filter Panel ═══ */}
        {showFilters && (
          <div className="glass-panel rounded-xl p-4 border border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5" />
                Filter Errors
              </h3>
              {activeFilterCount > 0 && (
                <Button variant="ghost" size="sm" onClick={clearAllFilters} className="h-6 text-[10px] gap-1 text-muted-foreground hover:text-foreground">
                  <X className="w-3 h-3" />
                  Clear All
                </Button>
              )}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {/* Status Filter */}
              <div>
                <label className="text-[10px] text-muted-foreground mb-1 block uppercase tracking-wider">Status</label>
                <select
                  value={filterStatus}
                  onChange={e => setFilterStatus(e.target.value)}
                  className="w-full h-8 px-2 rounded-md bg-white/5 border border-white/10 text-xs text-foreground"
                >
                  <option value="all">All Status</option>
                  <option value="new">New</option>
                  <option value="analyzing">Analyzing</option>
                  <option value="analyzed">Analyzed</option>
                  <option value="resolved">Resolved</option>
                  <option value="wont-fix">Won't Fix</option>
                </select>
              </div>
              {/* Severity Filter */}
              <div>
                <label className="text-[10px] text-muted-foreground mb-1 block uppercase tracking-wider">Severity</label>
                <select
                  value={filterSeverity}
                  onChange={e => setFilterSeverity(e.target.value)}
                  className="w-full h-8 px-2 rounded-md bg-white/5 border border-white/10 text-xs text-foreground"
                >
                  <option value="all">All Severity</option>
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
              {/* Source Type Filter */}
              <div>
                <label className="text-[10px] text-muted-foreground mb-1 block uppercase tracking-wider">Source Type</label>
                <select
                  value={filterSource}
                  onChange={e => setFilterSource(e.target.value)}
                  className="w-full h-8 px-2 rounded-md bg-white/5 border border-white/10 text-xs text-foreground"
                >
                  <option value="all">All Sources</option>
                  {Object.entries(SOURCE_CONFIG).map(([key, cfg]) => (
                    <option key={key} value={key}>{cfg.label}</option>
                  ))}
                </select>
              </div>
              {/* Date From */}
              <div>
                <label className="text-[10px] text-muted-foreground mb-1 block uppercase tracking-wider flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  From
                </label>
                <input
                  type="date"
                  value={filterDateFrom}
                  onChange={e => setFilterDateFrom(e.target.value)}
                  className="w-full h-8 px-2 rounded-md bg-white/5 border border-white/10 text-xs text-foreground"
                />
              </div>
              {/* Date To */}
              <div>
                <label className="text-[10px] text-muted-foreground mb-1 block uppercase tracking-wider flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  To
                </label>
                <input
                  type="date"
                  value={filterDateTo}
                  onChange={e => setFilterDateTo(e.target.value)}
                  className="w-full h-8 px-2 rounded-md bg-white/5 border border-white/10 text-xs text-foreground"
                />
              </div>
            </div>
          </div>
        )}

        {/* ═══ Submit Form ═══ */}
        {showSubmitForm && (
          <div className="glass-panel rounded-xl p-6 space-y-4 border border-red-500/20">
            <h3 className="font-display font-bold text-sm flex items-center gap-2">
              <Bug className="w-4 h-4 text-red-400" />
              Submit New Error
            </h3>

            <div className="space-y-3">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Error Text *</label>
                <textarea
                  value={errorText}
                  onChange={e => setErrorText(e.target.value)}
                  placeholder="Paste the full error message, stack trace, or error description here..."
                  className="w-full h-32 p-3 rounded-lg bg-black/40 border border-white/10 text-sm font-mono text-foreground placeholder:text-muted-foreground/50 resize-y"
                />
              </div>

              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Context (what were you doing?)</label>
                <textarea
                  value={context}
                  onChange={e => setContext(e.target.value)}
                  placeholder="Describe what you were doing when the error occurred..."
                  className="w-full h-16 p-3 rounded-lg bg-black/40 border border-white/10 text-sm text-foreground placeholder:text-muted-foreground/50 resize-y"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Severity</label>
                  <select
                    value={severity}
                    onChange={e => setSeverity(e.target.value as any)}
                    className="w-full h-9 px-3 rounded-lg bg-black/40 border border-white/10 text-sm text-foreground"
                  >
                    <option value="critical">Critical</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Sprint (optional)</label>
                  <select
                    value={selectedSprint}
                    onChange={e => { setSelectedSprint(e.target.value); setSelectedTask(""); }}
                    className="w-full h-9 px-3 rounded-lg bg-black/40 border border-white/10 text-sm text-foreground"
                  >
                    <option value="">Auto-detect</option>
                    {sprints.map(s => (
                      <option key={s.id} value={s.id}>{s.id}: {s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Task (optional)</label>
                  <select
                    value={selectedTask}
                    onChange={e => setSelectedTask(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-black/40 border border-white/10 text-sm text-foreground"
                    disabled={!selectedSprintObj}
                  >
                    <option value="">Auto-detect</option>
                    {selectedSprintObj?.tasks.map(t => (
                      <option key={t.id} value={t.id}>{t.id}: {t.title}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setShowSubmitForm(false)}>Cancel</Button>
              <Button
                onClick={() => submitMut.mutate({
                  errorText,
                  context: context || undefined,
                  sprintId: selectedSprint || undefined,
                  taskId: selectedTask || undefined,
                  severity,
                })}
                disabled={!errorText.trim() || submitMut.isPending}
                className="bg-gradient-to-r from-red-600 to-orange-600 text-white gap-2"
              >
                {submitMut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bug className="w-4 h-4" />}
                Submit Error
              </Button>
            </div>
          </div>
        )}

        {/* ═══ Error List ═══ */}
        {errorListQuery.isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : errors.length === 0 ? (
          <div className="text-center py-20 space-y-4">
            <Bug className="w-16 h-16 mx-auto text-muted-foreground/30" />
            <h3 className="text-xl font-display font-bold text-muted-foreground">
              {activeFilterCount > 0 ? "No Errors Match Filters" : "No Errors Logged"}
            </h3>
            <p className="text-sm text-muted-foreground/70 max-w-md mx-auto">
              {activeFilterCount > 0 ? (
                <>Adjust your filters or <button onClick={clearAllFilters} className="text-primary underline">clear all filters</button> to see all errors.</>
              ) : (
                <>Click <strong className="text-red-400">Submit Error</strong> to log an error for AI analysis.
                AEGIS-1 will analyze the root cause, suggest fixes, and map it to the relevant sprint and task.</>
              )}
            </p>
            {activeFilterCount === 0 && (
              <Button
                onClick={() => setShowSubmitForm(true)}
                className="bg-gradient-to-r from-red-600 to-orange-600 text-white gap-2 mt-4"
              >
                <Plus className="w-4 h-4" />
                Submit First Error
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {errors.map(err => {
              const sevConfig = SEVERITY_CONFIG[err.severity as keyof typeof SEVERITY_CONFIG] || SEVERITY_CONFIG.medium;
              const statusConfig = STATUS_CONFIG[err.status] || STATUS_CONFIG.new;
              const SevIcon = sevConfig.icon;
              const StatusIcon = statusConfig.icon;
              const isExpanded = expandedError === err.id;

              return (
                <div
                  key={err.id}
                  className={`glass-panel rounded-xl overflow-hidden border transition-colors ${
                    isExpanded ? "border-primary/30" : "border-white/5 hover:border-white/10"
                  }`}
                >
                  {/* Error Header Row */}
                  <div
                    className="flex items-center gap-3 p-4 cursor-pointer"
                    onClick={() => setExpandedError(isExpanded ? null : err.id)}
                  >
                    <div className={`w-8 h-8 rounded-lg ${sevConfig.bg} ${sevConfig.border} border flex items-center justify-center flex-shrink-0`}>
                      <SevIcon className={`w-4 h-4 ${sevConfig.color}`} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs text-muted-foreground">#{err.id}</span>
                        <Badge variant="outline" className={`text-[10px] ${sevConfig.color} ${sevConfig.border}`}>
                          {sevConfig.label}
                        </Badge>
                        <Badge variant="outline" className={`text-[10px] ${statusConfig.color}`}>
                          <StatusIcon className={`w-3 h-3 mr-1 ${err.status === "analyzing" ? "animate-spin" : ""}`} />
                          {statusConfig.label}
                        </Badge>
                        {(err as any).source && (err as any).source !== "manual" && (
                          <Badge variant="outline" className={`text-[10px] ${SOURCE_CONFIG[(err as any).source]?.color || "text-muted-foreground"}`}>
                            {SOURCE_CONFIG[(err as any).source]?.label || (err as any).source}
                          </Badge>
                        )}
                        {err.aiSprintMapping && (
                          <Badge variant="outline" className="text-[10px] text-cyan-400 border-cyan-500/30">
                            {err.aiSprintMapping}
                          </Badge>
                        )}
                        {err.aiConfidence !== null && err.aiConfidence !== undefined && (
                          <span className="text-[10px] text-muted-foreground">
                            {err.aiConfidence}% confidence
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-foreground/80 truncate mt-1 font-mono">
                        {err.errorText.substring(0, 120)}{err.errorText.length > 120 ? "..." : ""}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(err.createdAt).toLocaleDateString()}
                      </span>
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </div>

                  {/* Expanded Detail */}
                  {isExpanded && (
                    <div className="border-t border-white/5 p-4 space-y-4">
                      {/* Original Error */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Original Error</h4>
                          <div className="flex items-center gap-1">
                            <CopyButton text={err.errorText} label="Error" />
                            <ShareButton text={formatErrorForShare(err)} title={`SONA Error #${err.id}`} />
                          </div>
                        </div>
                        <pre className="p-3 rounded-lg bg-black/60 border border-white/5 text-xs font-mono text-red-300 whitespace-pre-wrap overflow-x-auto max-h-60 overflow-y-auto">
                          {err.errorText}
                        </pre>
                      </div>

                      {/* Context */}
                      {err.context && (
                        <div className="space-y-2">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Context</h4>
                          <p className="text-sm text-foreground/70 p-3 rounded-lg bg-black/30 border border-white/5">
                            {err.context}
                          </p>
                        </div>
                      )}

                      {/* Sprint/Task Traceability */}
                      <div className="flex items-center gap-3 flex-wrap">
                        {(err.sprintId || err.aiSprintMapping) && (
                          <a
                            href={`/sprint/${err.aiSprintMapping || err.sprintId}`}
                            className="flex items-center gap-1.5 text-xs text-cyan-400 hover:text-cyan-300 transition-colors"
                          >
                            <Target className="w-3 h-3" />
                            Sprint: {err.aiSprintMapping || err.sprintId}
                          </a>
                        )}
                        {(err.taskId || err.aiTaskMapping) && (
                          <span className="flex items-center gap-1.5 text-xs text-purple-400">
                            <ArrowRight className="w-3 h-3" />
                            Task: {err.aiTaskMapping || err.taskId}
                          </span>
                        )}
                        <span className="text-[10px] text-muted-foreground">
                          by {err.userName} • {new Date(err.createdAt).toLocaleString()}
                        </span>
                      </div>

                      {/* Auto-capture metadata */}
                      {((err as any).source && (err as any).source !== "manual") && (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-[10px]">
                          {(err as any).source && (
                            <div className="p-2 rounded bg-black/30 border border-white/5">
                              <span className="text-muted-foreground block">Source</span>
                              <span className="text-foreground font-mono">{SOURCE_CONFIG[(err as any).source]?.label || (err as any).source}</span>
                            </div>
                          )}
                          {(err as any).component && (
                            <div className="p-2 rounded bg-black/30 border border-white/5">
                              <span className="text-muted-foreground block">Component</span>
                              <span className="text-foreground font-mono">{(err as any).component}</span>
                            </div>
                          )}
                          {(err as any).pageUrl && (
                            <div className="p-2 rounded bg-black/30 border border-white/5 col-span-2">
                              <span className="text-muted-foreground block">URL</span>
                              <span className="text-foreground font-mono truncate block">{(err as any).pageUrl}</span>
                            </div>
                          )}
                        </div>
                      )}

                      <Separator className="bg-white/5" />

                      {/* AI Analysis */}
                      {err.aiAnalysis ? (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-purple-400 flex items-center gap-1.5">
                              <Brain className="w-3.5 h-3.5" />
                              AEGIS-1 Analysis
                              {err.aiConfidence !== null && err.aiConfidence !== undefined && (
                                <Badge variant="outline" className="text-[10px] ml-2 border-purple-500/30 text-purple-400">
                                  {err.aiConfidence}% confidence
                                </Badge>
                              )}
                            </h4>
                            <div className="flex items-center gap-1">
                              <CopyButton text={`${err.aiAnalysis}\n\n## Suggested Fix\n${err.aiSuggestedFix || ""}`} label="AI Analysis" />
                              <ShareButton
                                text={`AEGIS-1 Analysis for Error #${err.id}\n\n${err.aiAnalysis}\n\n## Suggested Fix\n${err.aiSuggestedFix || "N/A"}`}
                                title={`AEGIS-1 Analysis #${err.id}`}
                              />
                            </div>
                          </div>
                          <div className="p-4 rounded-lg bg-purple-500/5 border border-purple-500/10 prose prose-invert prose-sm max-w-none">
                            <Streamdown>{err.aiAnalysis}</Streamdown>
                          </div>

                          {err.aiSuggestedFix && (
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-green-400 flex items-center gap-1.5">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Suggested Fix
                                </h4>
                                <div className="flex items-center gap-1">
                                  <CopyButton text={err.aiSuggestedFix} label="Fix" />
                                  <ShareButton text={`Suggested Fix for Error #${err.id}\n\n${err.aiSuggestedFix}`} title={`Fix for Error #${err.id}`} />
                                </div>
                              </div>
                              <div className="p-4 rounded-lg bg-green-500/5 border border-green-500/10 prose prose-invert prose-sm max-w-none">
                                <Streamdown>{err.aiSuggestedFix}</Streamdown>
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center justify-center py-4">
                          <Button
                            onClick={() => analyzeMut.mutate({ id: err.id })}
                            disabled={analyzeMut.isPending}
                            className="bg-gradient-to-r from-purple-600 to-pink-600 text-white gap-2"
                          >
                            {analyzeMut.isPending ? (
                              <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing...</>
                            ) : (
                              <><Brain className="w-4 h-4" /> Run AI Analysis</>
                            )}
                          </Button>
                        </div>
                      )}

                      {/* Status Actions */}
                      <div className="flex items-center gap-2 pt-2">
                        <span className="text-[10px] text-muted-foreground uppercase tracking-wider">Status:</span>
                        {["new", "analyzed", "resolved", "wont-fix"].map(s => (
                          <Button
                            key={s}
                            variant={err.status === s ? "default" : "outline"}
                            size="sm"
                            className="h-6 text-[10px] px-2"
                            onClick={() => updateStatusMut.mutate({ id: err.id, status: s as any })}
                          >
                            {STATUS_CONFIG[s]?.label || s}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}
