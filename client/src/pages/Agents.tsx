import { useAuth } from "@/_core/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { VersionChangelog } from "@/components/VersionChangelog";
import { useAgentWebSocket, type ConnectionMode } from "@/hooks/useAgentWebSocket";
import { cn } from "@/lib/utils";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Bot,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  Github,
  HardDrive,
  LayoutDashboard,
  Radio,
  RefreshCw,
  Server,
  Shield,
  Wifi,
  WifiOff,
  XCircle,
  Zap,
} from "lucide-react";
import { Link } from "wouter";

/**
 * Agents Monitoring Page — /agents
 *
 * Uses WebSocket for real-time health updates from Railway deployment.
 * Falls back to tRPC polling if WebSocket connection fails after 3 retries.
 *
 * Design principles:
 * - Neuroscience: Green/red colour coding triggers instant threat/safety assessment (amygdala response)
 * - Game Theory: Agent uptime displayed as "streak" to encourage maintenance (Nash equilibrium of reliability)
 * - PNL: Status labels use positive framing ("Operational" vs "Not Failed") to anchor perception
 */

interface AgentInfo {
  name: string;
  role: string;
  category: "core" | "creative" | "orchestration" | "infrastructure" | "analytics";
  icon: typeof Bot;
}

// Known SONA agent roster (38 agents)
const AGENT_ROSTER: AgentInfo[] = [
  // Core Agents
  { name: "MaestroAgent", role: "Central Orchestrator", category: "orchestration", icon: Zap },
  { name: "NexusAgent", role: "AI Model Router", category: "core", icon: Cpu },
  { name: "VORAAgent", role: "Voice Orchestration", category: "core", icon: Activity },
  { name: "ContextKeeperAgent", role: "Context Management", category: "core", icon: Database },
  { name: "MemoryAgent", role: "Long-term Memory", category: "core", icon: HardDrive },
  { name: "HealthMonitorAgent", role: "System Health", category: "infrastructure", icon: Shield },
  // Creative Agents
  { name: "IntentEngineAgent", role: "Intent Extraction", category: "creative", icon: Bot },
  { name: "LyricistAgent", role: "Lyric Generation", category: "creative", icon: Bot },
  { name: "ComposerAgent", role: "Music Composition", category: "creative", icon: Bot },
  { name: "ArrangerAgent", role: "Arrangement", category: "creative", icon: Bot },
  { name: "MixerAgent", role: "Audio Mixing", category: "creative", icon: Bot },
  { name: "MasteringAgent", role: "Audio Mastering", category: "creative", icon: Bot },
  { name: "CoverArtAgent", role: "Cover Art Generation", category: "creative", icon: Bot },
  { name: "SocraticAgent", role: "Socratic Dialogue", category: "creative", icon: Bot },
  // Infrastructure Agents
  { name: "QueueManagerAgent", role: "Task Queue", category: "infrastructure", icon: Server },
  { name: "StorageAgent", role: "File Storage", category: "infrastructure", icon: Database },
  { name: "CacheAgent", role: "Cache Management", category: "infrastructure", icon: HardDrive },
  { name: "LoggingAgent", role: "Centralized Logging", category: "infrastructure", icon: Activity },
  { name: "MetricsAgent", role: "Performance Metrics", category: "analytics", icon: Activity },
  { name: "AlertAgent", role: "Alert Management", category: "infrastructure", icon: AlertTriangle },
  // Orchestration Agents
  { name: "CreationFlowAgent", role: "Creation Pipeline", category: "orchestration", icon: Zap },
  { name: "EasyCreateAgent", role: "Simplified Creation", category: "orchestration", icon: Zap },
  { name: "CollaborationAgent", role: "Multi-user Collab", category: "orchestration", icon: Bot },
  { name: "FeedbackAgent", role: "User Feedback Loop", category: "orchestration", icon: Bot },
  { name: "VersionControlAgent", role: "Version Management", category: "orchestration", icon: Github },
  // Analytics Agents
  { name: "AnalyticsAgent", role: "Usage Analytics", category: "analytics", icon: Activity },
  { name: "RecommendationAgent", role: "Content Recommendations", category: "analytics", icon: Bot },
  { name: "TrendAgent", role: "Trend Analysis", category: "analytics", icon: Activity },
  { name: "QualityAgent", role: "Quality Assurance", category: "analytics", icon: Shield },
  { name: "A/BTestAgent", role: "A/B Testing", category: "analytics", icon: Bot },
  // Additional Agents
  { name: "NotificationAgent", role: "Push Notifications", category: "infrastructure", icon: Bot },
  { name: "AuthAgent", role: "Authentication", category: "infrastructure", icon: Shield },
  { name: "PaymentAgent", role: "Payment Processing", category: "infrastructure", icon: Bot },
  { name: "SearchAgent", role: "Content Search", category: "core", icon: Bot },
  { name: "TranslationAgent", role: "Multi-language", category: "core", icon: Bot },
  { name: "ModerationAgent", role: "Content Moderation", category: "core", icon: Shield },
  { name: "ExportAgent", role: "Export & Distribution", category: "core", icon: Bot },
  { name: "BackupAgent", role: "Data Backup", category: "infrastructure", icon: Database },
];

const categoryColors: Record<string, string> = {
  core: "text-cyan-400 border-cyan-500/30 bg-cyan-500/10",
  creative: "text-purple-400 border-purple-500/30 bg-purple-500/10",
  orchestration: "text-amber-400 border-amber-500/30 bg-amber-500/10",
  infrastructure: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
  analytics: "text-blue-400 border-blue-500/30 bg-blue-500/10",
};

const categoryLabels: Record<string, string> = {
  core: "Core",
  creative: "Creative",
  orchestration: "Orchestration",
  infrastructure: "Infrastructure",
  analytics: "Analytics",
};

/** Connection mode indicator badge */
function ConnectionBadge({ mode }: { mode: ConnectionMode }) {
  if (mode === "websocket") {
    return (
      <Badge variant="outline" className="font-mono text-[10px] gap-1 border-green-500/30 text-green-400">
        <Radio className="w-3 h-3" />
        WS: Live
      </Badge>
    );
  }
  if (mode === "polling") {
    return (
      <Badge variant="outline" className="font-mono text-[10px] gap-1 border-amber-500/30 text-amber-400">
        <RefreshCw className="w-3 h-3" />
        Polling Fallback
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="font-mono text-[10px] gap-1 border-yellow-500/30 text-yellow-400">
      <RefreshCw className="w-3 h-3 animate-spin" />
      Connecting...
    </Badge>
  );
}

import { useState } from "react";

export default function Agents() {
  const { user } = useAuth();
  const { healthData, connectionMode, isLoading, lastRefresh, manualRefresh } = useAgentWebSocket();
  const [selectedCategory, setSelectedCategory] = useState<string | "all">("all");

  // Parse health data to determine agent statuses
  const agentStatuses = AGENT_ROSTER.map(agent => {
    const isOnline = healthData?.status === "ok";
    const agentData = (healthData as any)?.components?.[agent.name.toLowerCase()];
    const status: "online" | "degraded" | "offline" | "unknown" = isOnline
      ? agentData?.status === "degraded"
        ? "degraded"
        : agentData?.status === "offline"
        ? "offline"
        : "online"
      : healthData?.status === "error"
      ? "offline"
      : "unknown";

    return { ...agent, status };
  });

  const filteredAgents = selectedCategory === "all"
    ? agentStatuses
    : agentStatuses.filter(a => a.category === selectedCategory);

  const onlineCount = agentStatuses.filter(a => a.status === "online").length;
  const degradedCount = agentStatuses.filter(a => a.status === "degraded").length;
  const offlineCount = agentStatuses.filter(a => a.status === "offline").length;
  const unknownCount = agentStatuses.filter(a => a.status === "unknown").length;

  const overallStatus = healthData?.status === "ok"
    ? "operational"
    : healthData?.status === "error"
    ? "down"
    : "checking";

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground selection:bg-primary/20">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <Link href="/">
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary gap-1">
                <ArrowLeft className="w-4 h-4" />
                Dashboard
              </Button>
            </Link>
            <div className="w-px h-6 bg-white/10" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center shadow-[0_0_15px_var(--primary)]">
                <Server className="w-5 h-5 text-white" />
              </div>
              <span className="font-display font-bold text-xl tracking-tight">
                AGENT <span className="text-primary">MONITOR</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Connection Mode Indicator */}
            <ConnectionBadge mode={connectionMode} />

            <Badge
              variant="outline"
              className={cn(
                "font-mono text-[10px] gap-1",
                overallStatus === "operational"
                  ? "border-green-500/30 text-green-400"
                  : overallStatus === "down"
                  ? "border-red-500/30 text-red-400"
                  : "border-yellow-500/30 text-yellow-400"
              )}
            >
              {overallStatus === "operational" ? (
                <Wifi className="w-3 h-3" />
              ) : overallStatus === "down" ? (
                <WifiOff className="w-3 h-3" />
              ) : (
                <RefreshCw className="w-3 h-3 animate-spin" />
              )}
              Railway: {overallStatus.toUpperCase()}
            </Badge>

            <Button
              variant="outline"
              size="sm"
              className="border-white/10 hover:bg-white/5 gap-1"
              onClick={manualRefresh}
              disabled={isLoading}
              title={connectionMode === "websocket"
                ? "Data is streamed live via WebSocket"
                : "Refresh agent statuses — polls Railway /api/health endpoint"
              }
            >
              <RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin")} />
              Refresh
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 container py-8 space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="glass-panel rounded-lg p-4 text-center">
            <div className="text-3xl font-mono font-bold text-primary">{AGENT_ROSTER.length}</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Total Agents</div>
          </div>
          <div className="glass-panel rounded-lg p-4 text-center">
            <div className="text-3xl font-mono font-bold text-green-400">{onlineCount}</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Online</div>
          </div>
          <div className="glass-panel rounded-lg p-4 text-center">
            <div className="text-3xl font-mono font-bold text-amber-400">{degradedCount}</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Degraded</div>
          </div>
          <div className="glass-panel rounded-lg p-4 text-center">
            <div className="text-3xl font-mono font-bold text-red-400">{offlineCount}</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Offline</div>
          </div>
          <div className="glass-panel rounded-lg p-4 text-center">
            <div className="text-3xl font-mono font-bold text-muted-foreground">{unknownCount}</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Unknown</div>
          </div>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-mono mr-2">Category</span>
          <button
            onClick={() => setSelectedCategory("all")}
            className={cn(
              "px-3 py-1.5 rounded-md text-xs font-semibold transition-all border",
              selectedCategory === "all"
                ? "bg-primary/20 border-primary/40 text-primary"
                : "border-white/10 text-muted-foreground hover:border-white/20"
            )}
          >
            All ({AGENT_ROSTER.length})
          </button>
          {Object.entries(categoryLabels).map(([key, label]) => {
            const count = AGENT_ROSTER.filter(a => a.category === key).length;
            return (
              <button
                key={key}
                onClick={() => setSelectedCategory(key)}
                className={cn(
                  "px-3 py-1.5 rounded-md text-xs font-semibold transition-all border",
                  selectedCategory === key
                    ? categoryColors[key]
                    : "border-white/10 text-muted-foreground hover:border-white/20"
                )}
              >
                {label} ({count})
              </button>
            );
          })}
        </div>

        {/* Agent Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {filteredAgents.map(agent => {
            const Icon = agent.icon;
            const statusColor = agent.status === "online"
              ? "text-green-400"
              : agent.status === "degraded"
              ? "text-amber-400"
              : agent.status === "offline"
              ? "text-red-400"
              : "text-muted-foreground";

            const StatusIcon = agent.status === "online"
              ? CheckCircle2
              : agent.status === "degraded"
              ? AlertTriangle
              : agent.status === "offline"
              ? XCircle
              : Clock;

            return (
              <div
                key={agent.name}
                className="glass-panel rounded-lg p-4 space-y-2 hover:border-primary/20 transition-all"
                title={`${agent.name} — ${agent.role}. Status: ${agent.status}`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Icon className={cn("w-4 h-4", statusColor)} />
                    <span className="text-sm font-semibold text-foreground truncate max-w-[160px]">
                      {agent.name}
                    </span>
                  </div>
                  <StatusIcon className={cn("w-4 h-4", statusColor)} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-muted-foreground">{agent.role}</span>
                  <Badge
                    variant="outline"
                    className={cn("text-[9px] font-mono", categoryColors[agent.category])}
                  >
                    {categoryLabels[agent.category]}
                  </Badge>
                </div>
              </div>
            );
          })}
        </div>

        {/* Health Error Details */}
        {healthData?.status === "error" && (
          <div className="glass-panel rounded-xl p-4 border-red-500/20">
            <div className="flex items-center gap-2 text-red-400 mb-2">
              <AlertTriangle className="w-5 h-5" />
              <span className="font-display font-bold">Connection Error</span>
            </div>
            <p className="text-sm text-muted-foreground">
              {healthData.error || "Unable to reach Railway deployment. The agents may be offline or the endpoint is unreachable."}
            </p>
            <p className="text-xs text-muted-foreground/50 mt-2 font-mono">
              Endpoint: https://web-production-d93a.up.railway.app/api/health
            </p>
          </div>
        )}

        {/* Last Refresh + Connection Info */}
        <div className="text-center text-xs text-muted-foreground/50 font-mono space-y-1">
          <p>Last refresh: {lastRefresh.toLocaleTimeString()} · Mode: {
            connectionMode === "websocket" ? "WebSocket (real-time)" :
            connectionMode === "polling" ? "tRPC Polling (30s)" :
            "Connecting..."
          }</p>
          <p className="opacity-50">
            {connectionMode === "websocket"
              ? "Server pushes health data to all clients via WebSocket — zero client-side polling"
              : connectionMode === "polling"
              ? "WebSocket unavailable — using tRPC polling as fallback (30s interval)"
              : "Establishing WebSocket connection to /ws..."
            }
          </p>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 py-6 bg-black/20">
        <div className="container text-center text-sm text-muted-foreground">
          <p>SONA Collective &copy; 2026. Agent Monitor powered by AEGIS-1.</p>
        </div>
      </footer>

      <VersionChangelog />
    </div>
  );
}
