/**
 * ErrorLogViewer — Error capture, AI analysis, and sprint traceability.
 *
 * Sprint: S10 — Quality, Observability & Hardening
 *
 * V0.2.8 Enhancements:
 * - Delete button per error entry
 * - Archive button per error entry (marks as "wont-fix" with archived flag)
 * - Export to JSON button (full error data for Manus dev environment)
 * - Multi-criteria sorting (date, severity, source, status, confidence)
 * - Full timestamps with HH:MM:SS in both list and detail views
 * - Copy/Share buttons for original error and AI analysis
 * - Filter by status, severity, source type, and date range
 * - Sprint/task traceability with direct links
 */

import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { trpc } from "@/lib/trpc";
import { useSprintData } from "@/hooks/useSprintData";
import { useState, useMemo, useCallback } from "react";
import { toast } from "sonner";
import { Streamdown } from "streamdown";
import {
  AlertTriangle, Bug, Brain, Copy, Check, ChevronDown, ChevronUp,
  Filter, Loader2, Plus, Shield, Target, Zap, XCircle,
  CheckCircle2, Clock, ArrowRight, Flame, Share2, Calendar, X,
  Trash2, Archive, Download, ArrowUpDown, SortAsc, SortDesc
} from "lucide-react";

const SEVERITY_CONFIG = {
  critical: { icon: Flame, color: "text-red-400", bg: "bg-red-500/10", border: "border-red-500/30", label: "Critical", sortOrder: 0 },
  high: { icon: Zap, color: "text-orange-400", bg: "bg-orange-500/10", border: "border-orange-500/30", label: "High", sortOrder: 1 },
  medium: { icon: AlertTriangle, color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/30", label: "Medium", sortOrder: 2 },
  low: { icon: Shield, color: "text-green-400", bg: "bg-green-500/10", border: "border-green-500/30", label: "Low", sortOrder: 3 },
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

type SortField = "date" | "severity" | "source" | "status" | "confidence" | "id";
type SortDirection = "asc" | "desc";

/** Format a Date to full timestamp with seconds */
function formatFullTimestamp(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleString("en-GB", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

/** Format a Date to compact timestamp for list view */
function formatCompactTimestamp(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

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
  const [sortField, setSortField] = useState<SortField>("date");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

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

  const deleteMut = trpc.errorLogs.delete.useMutation({
    onSuccess: () => {
      toast.success("Error deleted");
      setConfirmDeleteId(null);
      setExpandedError(null);
      utils.errorLogs.list.invalidate();
      utils.errorLogs.stats.invalidate();
    },
    onError: () => toast.error("Failed to delete error"),
  });

  const archiveMut = trpc.errorLogs.markWontFix.useMutation({
    onSuccess: () => {
      toast.success("Error archived");
      utils.errorLogs.list.invalidate();
      utils.errorLogs.stats.invalidate();
    },
    onError: () => toast.error("Failed to archive error"),
  });

  // V0.2.19: Archive & Clear — saves all errors to archive table before deleting
  const archiveAndClearMut = trpc.errorLogs.archiveAndClear.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.errorCount} errors archived and cleared`);
      setConfirmClearAll(false);
      setExpandedError(null);
      utils.errorLogs.list.invalidate();
      utils.errorLogs.stats.invalidate();
    },
    onError: () => toast.error("Failed to archive and clear errors"),
  });

  const clearAllMut = trpc.errorLogs.clearAll.useMutation({
    onSuccess: () => {
      toast.success("All errors cleared");
      setConfirmClearAll(false);
      setExpandedError(null);
      utils.errorLogs.list.invalidate();
      utils.errorLogs.stats.invalidate();
    },
    onError: () => toast.error("Failed to clear errors"),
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

  const rawErrors = errorListQuery.data ?? [];
  const stats = statsQuery.data;

  // ═══ Sorting Logic ═══
  const errors = useMemo(() => {
    const sorted = [...rawErrors];
    sorted.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case "date":
          cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
        case "severity": {
          const aOrder = SEVERITY_CONFIG[a.severity as keyof typeof SEVERITY_CONFIG]?.sortOrder ?? 99;
          const bOrder = SEVERITY_CONFIG[b.severity as keyof typeof SEVERITY_CONFIG]?.sortOrder ?? 99;
          cmp = aOrder - bOrder;
          break;
        }
        case "source":
          cmp = ((a as any).source || "").localeCompare((b as any).source || "");
          break;
        case "status":
          cmp = (a.status || "").localeCompare(b.status || "");
          break;
        case "confidence":
          cmp = (a.aiConfidence ?? -1) - (b.aiConfidence ?? -1);
          break;
        case "id":
          cmp = a.id - b.id;
          break;
      }
      return sortDirection === "desc" ? -cmp : cmp;
    });
    return sorted;
  }, [rawErrors, sortField, sortDirection]);

  const toggleSort = useCallback((field: SortField) => {
    if (sortField === field) {
      setSortDirection(d => d === "desc" ? "asc" : "desc");
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
  }, [sortField]);

  // ═══ Export to JSON ═══
  const handleExportJSON = useCallback(() => {
    const exportData = errors.map(err => ({
      id: err.id,
      severity: err.severity,
      status: err.status,
      source: (err as any).source,
      errorText: err.errorText,
      context: err.context,
      component: (err as any).component,
      pageUrl: (err as any).pageUrl,
      metadata: (err as any).metadata,
      sprintId: err.sprintId,
      taskId: err.taskId,
      aiSprintMapping: err.aiSprintMapping,
      aiTaskMapping: err.aiTaskMapping,
      aiAnalysis: err.aiAnalysis,
      aiSuggestedFix: err.aiSuggestedFix,
      aiConfidence: err.aiConfidence,
      userName: err.userName,
      createdAt: err.createdAt,
      updatedAt: (err as any).updatedAt,
      resolvedAt: (err as any).resolvedAt,
    }));

    const jsonStr = JSON.stringify({
      exportedAt: new Date().toISOString(),
      totalErrors: exportData.length,
      filters: {
        status: filterStatus,
        severity: filterSeverity,
        source: filterSource,
        dateFrom: filterDateFrom || null,
        dateTo: filterDateTo || null,
      },
      sortBy: { field: sortField, direction: sortDirection },
      errors: exportData,
    }, null, 2);

    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sona-errors-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`Exported ${exportData.length} errors to JSON`);
  }, [errors, filterStatus, filterSeverity, filterSource, filterDateFrom, filterDateTo, sortField, sortDirection]);

  const formatErrorForShare = (err: any) => {
    let text = `SONA Error #${err.id}\n`;
    text += `Severity: ${err.severity}\n`;
    text += `Status: ${err.status}\n`;
    text += `Timestamp: ${formatFullTimestamp(err.createdAt)}\n`;
    if (err.sprintId || err.aiSprintMapping) text += `Sprint: ${err.aiSprintMapping || err.sprintId}\n`;
    text += `\n--- Error ---\n${err.errorText}\n`;
    if (err.context) text += `\n--- Context ---\n${err.context}\n`;
    if (err.aiAnalysis) text += `\n--- AI Analysis ---\n${err.aiAnalysis}\n`;
    if (err.aiSuggestedFix) text += `\n--- Suggested Fix ---\n${err.aiSuggestedFix}\n`;
    return text;
  };

  const SortIcon = sortDirection === "desc" ? SortDesc : SortAsc;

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
            {/* Export JSON */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportJSON}
                  disabled={errors.length === 0}
                  className="gap-1.5 text-xs border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export JSON
                </Button>
              </TooltipTrigger>
              <TooltipContent>Export all visible errors to JSON for Manus dev environment</TooltipContent>
            </Tooltip>
            {/* Clear All */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setConfirmClearAll(true)}
                  disabled={errors.length === 0}
                  className="gap-1.5 text-xs border-red-500/30 text-red-400 hover:bg-red-500/10"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear All
                </Button>
              </TooltipTrigger>
              <TooltipContent>Delete all error log entries permanently</TooltipContent>
            </Tooltip>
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

        {/* ═══ Sort Bar ═══ */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider flex items-center gap-1">
            <ArrowUpDown className="w-3 h-3" />
            Sort by:
          </span>
          {([
            { field: "date" as SortField, label: "Date" },
            { field: "severity" as SortField, label: "Severity" },
            { field: "status" as SortField, label: "Status" },
            { field: "source" as SortField, label: "Source" },
            { field: "confidence" as SortField, label: "AI Confidence" },
            { field: "id" as SortField, label: "ID" },
          ]).map(s => (
            <Button
              key={s.field}
              variant={sortField === s.field ? "default" : "outline"}
              size="sm"
              className={`h-6 text-[10px] px-2 gap-1 ${sortField === s.field ? "" : "border-white/10"}`}
              onClick={() => toggleSort(s.field)}
            >
              {s.label}
              {sortField === s.field && <SortIcon className="w-3 h-3" />}
            </Button>
          ))}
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
                      {/* V0.2.8: Full timestamp with HH:MM:SS */}
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {formatCompactTimestamp(err.createdAt)}
                      </span>
                      {/* V0.2.8: Quick action buttons (stop propagation to prevent expand toggle) */}
                      <div className="flex items-center gap-0.5" onClick={e => e.stopPropagation()}>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0 text-muted-foreground hover:text-amber-400"
                              onClick={() => archiveMut.mutate({ id: err.id })}
                              disabled={archiveMut.isPending}
                            >
                              <Archive className="w-3 h-3" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Archive error</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0 text-muted-foreground hover:text-red-400"
                              onClick={() => setConfirmDeleteId(err.id)}
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Delete error</TooltipContent>
                        </Tooltip>
                      </div>
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </div>

                  {/* Delete Confirmation */}
                  {confirmDeleteId === err.id && (
                    <div className="border-t border-red-500/20 p-3 bg-red-500/5 flex items-center justify-between">
                      <span className="text-xs text-red-400">Confirm delete error #{err.id}? This cannot be undone.</span>
                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm" className="h-6 text-[10px]" onClick={() => setConfirmDeleteId(null)}>
                          Cancel
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          className="h-6 text-[10px] gap-1"
                          onClick={() => deleteMut.mutate({ id: err.id })}
                          disabled={deleteMut.isPending}
                        >
                          {deleteMut.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
                          Delete
                        </Button>
                      </div>
                    </div>
                  )}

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
                        {/* V0.2.8: Full timestamp with seconds */}
                        <span className="text-[10px] text-muted-foreground font-mono">
                          by {err.userName} • {formatFullTimestamp(err.createdAt)}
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

                      {/* Status Actions + Delete/Archive */}
                      <div className="flex items-center justify-between pt-2 flex-wrap gap-2">
                        <div className="flex items-center gap-2">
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
                        <div className="flex items-center gap-1">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-6 text-[10px] px-2 gap-1 border-amber-500/30 text-amber-400 hover:bg-amber-500/10"
                                onClick={() => archiveMut.mutate({ id: err.id })}
                                disabled={archiveMut.isPending}
                              >
                                <Archive className="w-3 h-3" />
                                Archive
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Archive this error (marks as Won't Fix)</TooltipContent>
                          </Tooltip>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-6 text-[10px] px-2 gap-1 border-red-500/30 text-red-400 hover:bg-red-500/10"
                                onClick={() => setConfirmDeleteId(err.id)}
                              >
                                <Trash2 className="w-3 h-3" />
                                Delete
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Permanently delete this error</TooltipContent>
                          </Tooltip>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* ═══ Clear All Confirmation Overlay ═══ */}
      {confirmClearAll && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="glass-panel rounded-xl p-6 max-w-md w-full mx-4 border border-red-500/30 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center">
                <Trash2 className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <h3 className="font-bold text-lg">Clear All Errors</h3>
                <p className="text-sm text-muted-foreground">This action cannot be undone.</p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              This will affect <span className="text-red-400 font-mono font-bold">{errors.length}</span> error log entries.
              You can archive them first to preserve a historical record.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2 flex-wrap">
              <Button variant="ghost" onClick={() => setConfirmClearAll(false)} disabled={clearAllMut.isPending || archiveAndClearMut.isPending}>
                Cancel
              </Button>
              <Button
                variant="outline"
                onClick={() => archiveAndClearMut.mutate()}
                disabled={clearAllMut.isPending || archiveAndClearMut.isPending || errors.length === 0}
                className="gap-2 border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10"
              >
                {archiveAndClearMut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Archive className="w-4 h-4" />}
                {archiveAndClearMut.isPending ? "Archiving..." : "Archive & Clear"}
              </Button>
              <Button
                variant="destructive"
                onClick={() => clearAllMut.mutate()}
                disabled={clearAllMut.isPending || archiveAndClearMut.isPending}
                className="gap-2"
              >
                {clearAllMut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                {clearAllMut.isPending ? "Clearing..." : "Delete Only"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
