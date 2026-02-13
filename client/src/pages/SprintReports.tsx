import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Activity, ArrowLeft, Loader2, FileText, Download, CheckCircle2,
  XCircle, AlertTriangle, BarChart3, Target, TrendingUp,
  Clock, Zap, Music, Gauge, Filter, RefreshCw, FileDown
} from "lucide-react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useState, useMemo } from "react";
import { toast } from "sonner";

type ReportType = 'executive' | 'technical' | 'detailed' | 'project-management';
type ProductLineFilter = 'all' | 'sona-music' | 'sona-tracker';
type StatusFilter = 'all' | 'active' | 'planned' | 'completed';

const REPORT_TYPES: { value: ReportType; label: string; icon: typeof FileText; color: string; description: string }[] = [
  { value: 'executive', label: 'Executive Summary', icon: TrendingUp, color: 'text-primary', description: 'High-level overview for C-level stakeholders' },
  { value: 'technical', label: 'Technical Report', icon: Zap, color: 'text-purple-400', description: 'Architecture & code details for engineers' },
  { value: 'detailed', label: 'Detailed Report', icon: FileText, color: 'text-amber-400', description: 'Comprehensive report with all data' },
  { value: 'project-management', label: 'PM Report', icon: Target, color: 'text-green-400', description: 'Timeline, risks, dependencies for PM' },
];

const PRIORITY_COLORS: Record<string, string> = {
  critical: 'text-red-400 bg-red-500/10',
  high: 'text-orange-400 bg-orange-500/10',
  medium: 'text-amber-400 bg-amber-500/10',
  low: 'text-green-400 bg-green-500/10',
};

const STATUS_COLORS: Record<string, string> = {
  active: 'text-green-400 bg-green-500/10',
  planned: 'text-blue-400 bg-blue-500/10',
  completed: 'text-primary bg-primary/10',
};

export default function SprintReports() {
  const [selectedReportType, setSelectedReportType] = useState<ReportType>('executive');
  const [productLineFilter, setProductLineFilter] = useState<ProductLineFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [generatingSprintId, setGeneratingSprintId] = useState<string | null>(null);
  const [generatedReports, setGeneratedReports] = useState<Record<string, { pdfUrl: string; generatedAt: string }>>({});
  const [batchGenerating, setBatchGenerating] = useState(false);

  const summary = trpc.sprintReports.summary.useQuery(
    { productLine: productLineFilter },
    { retry: 1 }
  );

  const generateMutation = trpc.sprintReports.generate.useMutation({
    onSuccess: (data: any) => {
      if (data.success) {
        setGeneratedReports(prev => ({
          ...prev,
          [generatingSprintId!]: { pdfUrl: data.pdfUrl, generatedAt: data.generatedAt },
        }));
        toast.success(`Report generated for sprint`, { description: `${data.reportType} report ready` });
      } else {
        toast.error('Report generation failed', { description: data.error });
      }
      setGeneratingSprintId(null);
    },
    onError: (error: any) => {
      toast.error('Report generation failed', { description: error.message });
      setGeneratingSprintId(null);
    },
  });

  const batchMutation = trpc.sprintReports.generateBatch.useMutation({
    onSuccess: (data: any) => {
      toast.success(`Batch generation complete`, {
        description: `${data.successful}/${data.totalRequested} reports generated`,
      });
      // Add all successful reports to the generated map
      data.reports.filter((r: any) => r.success).forEach((r: any) => {
        setGeneratedReports(prev => ({
          ...prev,
          [r.sprintId]: { pdfUrl: r.pdfUrl, generatedAt: r.generatedAt },
        }));
      });
      setBatchGenerating(false);
    },
    onError: (error: any) => {
      toast.error('Batch generation failed', { description: error.message });
      setBatchGenerating(false);
    },
  });

  const handleGenerate = (sprintId: string) => {
    setGeneratingSprintId(sprintId);
    generateMutation.mutate({ sprintId, reportType: selectedReportType });
  };

  const handleBatchGenerate = () => {
    setBatchGenerating(true);
    batchMutation.mutate({
      productLine: productLineFilter,
      reportType: selectedReportType,
      statusFilter,
    });
  };

  const summaryData = summary.data;
  const sprints = summaryData?.sprints || [];

  const filteredSprints = useMemo(() => {
    let result = sprints;
    if (statusFilter !== 'all') {
      result = result.filter((s: any) => s.status === statusFilter);
    }
    return result;
  }, [sprints, statusFilter]);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground selection:bg-primary/20">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Dashboard
              </Button>
            </Link>
            <Separator orientation="vertical" className="h-6 bg-white/10" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-[0_0_15px_rgba(245,158,11,0.4)]">
                <FileDown className="w-5 h-5 text-white" />
              </div>
              <span className="font-display font-bold text-xl tracking-tight">
                Sprint <span className="text-amber-400">Reports</span>
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono text-[10px] border-amber-500/30 text-amber-400">
              Auto-Generate
            </Badge>
          </div>
        </div>
      </header>

      <main className="flex-1 container py-8 space-y-8">
        {/* KPI Summary */}
        {summaryData && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="glass-panel p-4 rounded-xl border border-white/5">
              <div className="text-xs text-muted-foreground mb-1">Total Sprints</div>
              <div className="text-2xl font-mono font-bold text-primary">{summaryData.totalSprints}</div>
            </div>
            <div className="glass-panel p-4 rounded-xl border border-white/5">
              <div className="text-xs text-muted-foreground mb-1">Active</div>
              <div className="text-2xl font-mono font-bold text-green-400">{summaryData.activeSprints}</div>
            </div>
            <div className="glass-panel p-4 rounded-xl border border-white/5">
              <div className="text-xs text-muted-foreground mb-1">Tasks Done</div>
              <div className="text-2xl font-mono font-bold text-amber-400">
                {summaryData.completedTasks}/{summaryData.totalTasks}
              </div>
            </div>
            <div className="glass-panel p-4 rounded-xl border border-white/5">
              <div className="text-xs text-muted-foreground mb-1">Completion</div>
              <div className="text-2xl font-mono font-bold text-purple-400">{summaryData.completionRate}%</div>
            </div>
            <div className="glass-panel p-4 rounded-xl border border-white/5">
              <div className="text-xs text-muted-foreground mb-1">Blocked</div>
              <div className="text-2xl font-mono font-bold text-red-400">{summaryData.blockedTasks}</div>
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="glass-panel rounded-xl border border-white/5 p-6 space-y-4">
          <h3 className="text-lg font-display font-bold flex items-center gap-2">
            <Filter className="w-5 h-5 text-primary" />
            Report Configuration
          </h3>

          {/* Report Type Selection */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            {REPORT_TYPES.map(rt => {
              const Icon = rt.icon;
              const isSelected = selectedReportType === rt.value;
              return (
                <button
                  key={rt.value}
                  onClick={() => setSelectedReportType(rt.value)}
                  className={`p-4 rounded-lg border transition-all text-left ${
                    isSelected
                      ? 'border-primary/50 bg-primary/5'
                      : 'border-white/5 hover:border-white/10 bg-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <Icon className={`w-4 h-4 ${rt.color}`} />
                    <span className={`text-sm font-medium ${isSelected ? 'text-foreground' : 'text-muted-foreground'}`}>
                      {rt.label}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">{rt.description}</p>
                </button>
              );
            })}
          </div>

          {/* Filters */}
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Product Line:</span>
              {(['all', 'sona-music', 'sona-tracker'] as const).map(pl => (
                <Button
                  key={pl}
                  variant={productLineFilter === pl ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setProductLineFilter(pl)}
                  className={productLineFilter === pl ? '' : 'text-muted-foreground'}
                >
                  {pl === 'all' ? 'All' : pl === 'sona-music' ? (
                    <><Music className="w-3 h-3 mr-1" /> Music</>
                  ) : (
                    <><Gauge className="w-3 h-3 mr-1" /> Tracker</>
                  )}
                </Button>
              ))}
            </div>
            <Separator orientation="vertical" className="h-6 bg-white/10" />
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Status:</span>
              {(['all', 'active', 'planned', 'completed'] as const).map(st => (
                <Button
                  key={st}
                  variant={statusFilter === st ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setStatusFilter(st)}
                  className={statusFilter === st ? '' : 'text-muted-foreground'}
                >
                  {st.charAt(0).toUpperCase() + st.slice(1)}
                </Button>
              ))}
            </div>
            <div className="ml-auto">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="default"
                    size="sm"
                    onClick={handleBatchGenerate}
                    disabled={batchGenerating || filteredSprints.length === 0}
                    className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700"
                  >
                    {batchGenerating ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <FileDown className="w-4 h-4 mr-2" />
                    )}
                    Generate All ({filteredSprints.length})
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Generate {selectedReportType} reports for all {filteredSprints.length} filtered sprints</TooltipContent>
              </Tooltip>
            </div>
          </div>
        </div>

        {/* Sprint List */}
        {summary.isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <span className="ml-3 text-muted-foreground">Loading sprint data...</span>
          </div>
        ) : filteredSprints.length === 0 ? (
          <div className="glass-panel p-8 rounded-xl border border-white/5 text-center">
            <FileText className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No sprints match the current filters</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredSprints.map((sprint: any) => {
              const isGenerating = generatingSprintId === sprint.id;
              const report = generatedReports[sprint.id];
              const completionPct = sprint.taskCount > 0
                ? Math.round((sprint.completedCount / sprint.taskCount) * 100)
                : 0;

              return (
                <div key={sprint.id} className="glass-panel rounded-xl border border-white/5 p-5 hover:border-white/10 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge className={`${STATUS_COLORS[sprint.status] || 'text-gray-400 bg-gray-500/10'} border-0 text-[10px] font-mono`}>
                          {sprint.status}
                        </Badge>
                        <Badge className={`${PRIORITY_COLORS[sprint.priority] || ''} border-0 text-[10px] font-mono`}>
                          {sprint.priority}
                        </Badge>
                        <Badge variant="outline" className={`text-[10px] font-mono ${sprint.productLine === 'sona-music' ? 'border-purple-500/30 text-purple-400' : 'border-cyan-500/30 text-cyan-400'}`}>
                          {sprint.productLine === 'sona-music' ? '♪ Music' : '◎ Tracker'}
                        </Badge>
                        <span className="text-xs text-muted-foreground font-mono">{sprint.horizon}</span>
                      </div>
                      <h4 className="text-sm font-medium text-foreground">{sprint.name}</h4>
                      <div className="flex items-center gap-4 mt-2">
                        <div className="flex items-center gap-2 flex-1 max-w-xs">
                          <div className="flex-1 h-1.5 rounded-full bg-white/5 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-primary to-purple-500 transition-all"
                              style={{ width: `${completionPct}%` }}
                            />
                          </div>
                          <span className="text-xs font-mono text-muted-foreground">{completionPct}%</span>
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {sprint.completedCount}/{sprint.taskCount} tasks
                        </span>
                        {sprint.blockedCount > 0 && (
                          <span className="text-xs text-red-400 flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            {sprint.blockedCount} blocked
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 ml-4">
                      {report ? (
                        <div className="flex items-center gap-2">
                          <Badge className="bg-green-500/10 text-green-400 border-0 text-[10px]">
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Generated
                          </Badge>
                          <a href={report.pdfUrl} target="_blank" rel="noopener noreferrer">
                            <Button variant="outline" size="sm" className="border-green-500/30 text-green-400 hover:bg-green-500/10">
                              <Download className="w-4 h-4 mr-1" />
                              PDF
                            </Button>
                          </a>
                        </div>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleGenerate(sprint.id)}
                          disabled={isGenerating}
                          className="border-amber-500/30 text-amber-400 hover:bg-amber-500/10"
                        >
                          {isGenerating ? (
                            <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                          ) : (
                            <FileText className="w-4 h-4 mr-1" />
                          )}
                          Generate {selectedReportType === 'project-management' ? 'PM' : selectedReportType.charAt(0).toUpperCase() + selectedReportType.slice(1)}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 py-6 mt-8 bg-black/20">
        <div className="container text-center text-sm text-muted-foreground">
          <p>SONA Collective &copy; 2026. Powered by Manus AI (AEGIS-1).</p>
          <p className="mt-1 font-mono text-xs opacity-50">
            Report Engine: LLM + Mermaid Diagrams + PDF Export
          </p>
        </div>
      </footer>
    </div>
  );
}
