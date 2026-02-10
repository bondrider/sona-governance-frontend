/**
 * Agent Collective Health — Governance Dashboard
 * 
 * Real-time monitoring of the 38-agent SONA Collective Intelligence,
 * grouped by 9 Intelligence Cells. Consumes the /api/health/agents
 * endpoint from the SONA Music backend.
 * 
 * @context PRISMA HiC/MUSIC
 * @version v0.1.24-alpha
 */
import { useEffect, useState, useCallback } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Activity, Brain, Shield, Zap, Users, AlertTriangle, 
  CheckCircle2, XCircle, Clock, RefreshCw, Cpu, Heart 
} from "lucide-react";
import { Button } from "@/components/ui/button";

// =============================================================================
// TYPES
// =============================================================================
interface AgentInfo {
  name: string;
  status: "healthy" | "degraded" | "unhealthy" | "unknown";
  uptime: number;
  lastHeartbeat: string;
  taskCount: number;
  errorCount: number;
  avgResponseTime: number;
}

interface CellTelemetry {
  cellName: string;
  criticality: "critical" | "high" | "medium" | "low";
  status: "healthy" | "degraded" | "unhealthy";
  agentCount: { total: number; active: number; unhealthy: number };
  agents: AgentInfo[];
  avgResponseTime: number;
  totalTasks: number;
  totalErrors: number;
}

interface CollectiveSummary {
  totalAgents: number;
  activeAgents: number;
  cellCount: number;
  healthPercentage: number;
}

interface DynamicInterval {
  currentIntervalMs: number;
  minIntervalMs: number;
  maxIntervalMs: number;
  consecutiveHealthyChecks: number;
  consecutiveUnhealthyChecks: number;
  checksUntilIncrease: number;
  isAtMinInterval: boolean;
  isAtMaxInterval: boolean;
}

interface AgentTelemetryResponse {
  status: "healthy" | "degraded" | "unhealthy";
  version: string;
  timestamp: string;
  uptime: number;
  collective: CollectiveSummary;
  cells: CellTelemetry[];
  dynamicInterval: DynamicInterval;
}

// =============================================================================
// CONSTANTS
// =============================================================================
const SONA_API_BASE = import.meta.env.VITE_SONA_API_URL || "https://web-production-d93a.up.railway.app";

const CELL_ICONS: Record<string, typeof Brain> = {
  Core: Brain,
  Creative: Zap,
  Visual: Activity,
  Support: Heart,
  Governance: Shield,
  Business: Cpu,
  Marketing: Users,
  Infrastructure: Cpu,
  Development: Activity,
};

const CRITICALITY_COLORS: Record<string, string> = {
  critical: "text-red-400 bg-red-400/10 border-red-400/30",
  high: "text-orange-400 bg-orange-400/10 border-orange-400/30",
  medium: "text-yellow-400 bg-yellow-400/10 border-yellow-400/30",
  low: "text-green-400 bg-green-400/10 border-green-400/30",
};

const STATUS_CONFIG = {
  healthy: { color: "text-primary", bg: "bg-primary/10", icon: CheckCircle2, label: "HEALTHY" },
  degraded: { color: "text-yellow-400", bg: "bg-yellow-400/10", icon: AlertTriangle, label: "DEGRADED" },
  unhealthy: { color: "text-red-400", bg: "bg-red-400/10", icon: XCircle, label: "UNHEALTHY" },
  unknown: { color: "text-zinc-400", bg: "bg-zinc-400/10", icon: Clock, label: "UNKNOWN" },
};

// =============================================================================
// HELPERS
// =============================================================================
function formatUptime(ms: number): string {
  const hours = Math.floor(ms / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  if (hours > 24) {
    const days = Math.floor(hours / 24);
    return `${days}d ${hours % 24}h`;
  }
  return `${hours}h ${minutes}m`;
}

function formatTimestamp(ts: string): string {
  try {
    const date = new Date(ts);
    return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  } catch {
    return "—";
  }
}

// =============================================================================
// COMPONENTS
// =============================================================================

/** System-wide status banner */
function SystemStatusBanner({ data }: { data: AgentTelemetryResponse }) {
  const config = STATUS_CONFIG[data.status];
  const StatusIcon = config.icon;

  return (
    <div className={`flex items-center justify-between p-4 border ${config.color} ${config.bg} border-current/30 mb-8`}>
      <div className="flex items-center gap-3">
        <StatusIcon className={`w-6 h-6 ${config.color}`} />
        <div>
          <span className={`text-lg font-bold ${config.color}`}>COLLECTIVE {config.label}</span>
          <span className="text-muted-foreground ml-4 text-sm">
            {data.collective.activeAgents}/{data.collective.totalAgents} agents active · 
            {data.collective.cellCount} cells · 
            Uptime: {formatUptime(data.uptime)}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-4 text-sm text-muted-foreground">
        <span>v{data.version}</span>
        <span>{formatTimestamp(data.timestamp)}</span>
      </div>
    </div>
  );
}

/** Summary metric cards */
function MetricCards({ data }: { data: AgentTelemetryResponse }) {
  const totalTasks = data.cells.reduce((sum, c) => sum + c.totalTasks, 0);
  const totalErrors = data.cells.reduce((sum, c) => sum + c.totalErrors, 0);
  const avgResponse = data.cells.length > 0
    ? Math.round(data.cells.reduce((sum, c) => sum + c.avgResponseTime, 0) / data.cells.length)
    : 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      <Card className="cyber-card">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">HEALTH</CardTitle>
          <Heart className="h-4 w-4 text-primary" />
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-foreground">{data.collective.healthPercentage}%</div>
          <Progress value={data.collective.healthPercentage} className="mt-2 h-1" />
        </CardContent>
      </Card>
      <Card className="cyber-card">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">ACTIVE AGENTS</CardTitle>
          <Users className="h-4 w-4 text-primary" />
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-foreground">
            {data.collective.activeAgents}<span className="text-lg text-muted-foreground">/{data.collective.totalAgents}</span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">{data.collective.cellCount} Intelligence Cells</p>
        </CardContent>
      </Card>
      <Card className="cyber-card">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">TOTAL TASKS</CardTitle>
          <Zap className="h-4 w-4 text-secondary" />
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-foreground">{totalTasks.toLocaleString()}</div>
          <p className="text-xs text-muted-foreground mt-1">
            Error rate: {totalTasks > 0 ? ((totalErrors / totalTasks) * 100).toFixed(1) : 0}%
          </p>
        </CardContent>
      </Card>
      <Card className="cyber-card">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">AVG LATENCY</CardTitle>
          <Activity className="h-4 w-4 text-accent" />
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-foreground">{avgResponse}<span className="text-lg text-muted-foreground">ms</span></div>
          <p className="text-xs text-muted-foreground mt-1">
            Check interval: {(data.dynamicInterval.currentIntervalMs / 1000).toFixed(0)}s
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

/** Individual Intelligence Cell card */
function CellCard({ cell }: { cell: CellTelemetry }) {
  const CellIcon = CELL_ICONS[cell.cellName] || Brain;
  const statusConfig = STATUS_CONFIG[cell.status];
  const StatusIcon = statusConfig.icon;

  return (
    <Card className="cyber-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CellIcon className="w-5 h-5 text-primary" />
            <CardTitle className="text-base font-bold">{cell.cellName}</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className={CRITICALITY_COLORS[cell.criticality]}>
              {cell.criticality.toUpperCase()}
            </Badge>
            <StatusIcon className={`w-4 h-4 ${statusConfig.color}`} />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* Cell metrics */}
        <div className="grid grid-cols-3 gap-3 mb-4 text-center">
          <div>
            <div className="text-lg font-bold text-foreground">
              {cell.agentCount.active}/{cell.agentCount.total}
            </div>
            <div className="text-xs text-muted-foreground">Agents</div>
          </div>
          <div>
            <div className="text-lg font-bold text-foreground">{cell.avgResponseTime}ms</div>
            <div className="text-xs text-muted-foreground">Latency</div>
          </div>
          <div>
            <div className="text-lg font-bold text-foreground">{cell.totalTasks}</div>
            <div className="text-xs text-muted-foreground">Tasks</div>
          </div>
        </div>

        {/* Agent list */}
        <div className="space-y-1">
          {cell.agents.length > 0 ? (
            cell.agents.map((agent) => {
              const agentStatus = STATUS_CONFIG[agent.status] || STATUS_CONFIG.unknown;
              const AgentStatusIcon = agentStatus.icon;
              return (
                <div key={agent.name} className="flex items-center justify-between py-1.5 px-2 hover:bg-primary/5 transition-colors text-sm">
                  <div className="flex items-center gap-2">
                    <AgentStatusIcon className={`w-3 h-3 ${agentStatus.color}`} />
                    <span className="text-foreground font-mono text-xs">{agent.name}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span>{agent.taskCount} tasks</span>
                    <span>{agent.avgResponseTime}ms</span>
                  </div>
                </div>
              );
            })
          ) : (
            // Show expected agents as offline when no data
            <div className="text-xs text-muted-foreground italic py-2">
              No agent telemetry data available
            </div>
          )}
        </div>

        {/* Error indicator */}
        {cell.totalErrors > 0 && (
          <div className="mt-3 pt-3 border-t border-primary/10 flex items-center gap-2 text-xs text-red-400">
            <AlertTriangle className="w-3 h-3" />
            <span>{cell.totalErrors} errors detected</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** Dynamic health check interval monitor */
function IntervalMonitor({ interval }: { interval: DynamicInterval }) {
  return (
    <Card className="cyber-card">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">ADAPTIVE HEALTH CHECK</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-muted-foreground">Current Interval</span>
            <div className="text-foreground font-bold">{(interval.currentIntervalMs / 1000).toFixed(0)}s</div>
          </div>
          <div>
            <span className="text-muted-foreground">Range</span>
            <div className="text-foreground font-bold">
              {(interval.minIntervalMs / 1000).toFixed(0)}s – {(interval.maxIntervalMs / 1000).toFixed(0)}s
            </div>
          </div>
          <div>
            <span className="text-muted-foreground">Consecutive Healthy</span>
            <div className="text-primary font-bold">{interval.consecutiveHealthyChecks}</div>
          </div>
          <div>
            <span className="text-muted-foreground">Checks Until Increase</span>
            <div className="text-foreground font-bold">{interval.checksUntilIncrease}</div>
          </div>
        </div>
        {interval.isAtMinInterval && (
          <div className="mt-3 flex items-center gap-2 text-xs text-yellow-400">
            <AlertTriangle className="w-3 h-3" />
            <span>At minimum interval — system under stress</span>
          </div>
        )}
        {interval.isAtMaxInterval && (
          <div className="mt-3 flex items-center gap-2 text-xs text-primary">
            <CheckCircle2 className="w-3 h-3" />
            <span>At maximum interval — system stable</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// =============================================================================
// MAIN PAGE
// =============================================================================
export default function AgentCollectiveHealth() {
  const [data, setData] = useState<AgentTelemetryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  const fetchTelemetry = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`${SONA_API_BASE}/api/health/agents`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const json = await response.json();
      setData(json);
      setLastRefresh(new Date());
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTelemetry();
    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchTelemetry, 30000);
    return () => clearInterval(interval);
  }, [fetchTelemetry]);

  return (
    <DashboardLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-3xl font-bold text-foreground">AGENT COLLECTIVE</h2>
          <p className="text-muted-foreground mt-1">
            Real-time monitoring of the SONA Intelligence Collective — PRISMA HiC/MUSIC
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">
            Last refresh: {lastRefresh.toLocaleTimeString("en-GB")}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchTelemetry}
            disabled={loading}
            className="border-primary/30 text-primary hover:bg-primary/10"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="flex items-center gap-3 p-4 mb-8 border border-red-400/30 bg-red-400/10 text-red-400">
          <XCircle className="w-5 h-5" />
          <div>
            <span className="font-bold">Connection Error:</span> {error}
            <p className="text-xs mt-1 text-red-400/70">
              Ensure the SONA Music backend is running at {SONA_API_BASE}
            </p>
          </div>
        </div>
      )}

      {/* Loading state */}
      {loading && !data && (
        <div className="flex items-center justify-center py-20">
          <RefreshCw className="w-8 h-8 text-primary animate-spin" />
          <span className="ml-3 text-muted-foreground">Connecting to SONA Collective...</span>
        </div>
      )}

      {/* Data display */}
      {data && (
        <>
          <SystemStatusBanner data={data} />
          <MetricCards data={data} />

          {/* Intelligence Cells Grid */}
          <div className="mb-6">
            <h3 className="text-lg font-bold text-foreground mb-4">INTELLIGENCE CELLS</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {data.cells
                .sort((a, b) => {
                  const order = { critical: 0, high: 1, medium: 2, low: 3 };
                  return order[a.criticality] - order[b.criticality];
                })
                .map((cell) => (
                  <CellCard key={cell.cellName} cell={cell} />
                ))}
            </div>
          </div>

          {/* Adaptive Health Check Monitor */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <IntervalMonitor interval={data.dynamicInterval} />
          </div>
        </>
      )}
    </DashboardLayout>
  );
}
