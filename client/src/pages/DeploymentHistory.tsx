import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Activity, Loader2, Rocket, GitCommit, Clock,
  CheckCircle2, XCircle, AlertTriangle, ExternalLink, RefreshCw,
  Server, GitBranch, ChevronDown, ChevronUp, Music, Gauge, Filter
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useState, useMemo } from "react";

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; icon: typeof CheckCircle2 }> = {
  SUCCESS: { label: 'Success', color: 'text-green-400', bg: 'bg-green-500/10', icon: CheckCircle2 },
  DEPLOYING: { label: 'Deploying', color: 'text-blue-400', bg: 'bg-blue-500/10', icon: Loader2 },
  BUILDING: { label: 'Building', color: 'text-amber-400', bg: 'bg-amber-500/10', icon: Loader2 },
  FAILED: { label: 'Failed', color: 'text-red-400', bg: 'bg-red-500/10', icon: XCircle },
  CRASHED: { label: 'Crashed', color: 'text-red-400', bg: 'bg-red-500/10', icon: XCircle },
  REMOVED: { label: 'Removed', color: 'text-gray-400', bg: 'bg-gray-500/10', icon: XCircle },
  SLEEPING: { label: 'Sleeping', color: 'text-purple-400', bg: 'bg-purple-500/10', icon: Clock },
  INITIALIZING: { label: 'Initializing', color: 'text-cyan-400', bg: 'bg-cyan-500/10', icon: Loader2 },
};

type StatusFilter = 'all' | 'SUCCESS' | 'FAILED' | 'DEPLOYING' | 'BUILDING';
type TimeRange = 'all' | '24h' | '7d' | '30d';

function formatDate(dateStr: string) {
  try {
    const d = new Date(dateStr);
    return d.toLocaleString('pt-PT', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
}

function timeAgo(dateStr: string) {
  try {
    const now = new Date();
    const d = new Date(dateStr);
    const diff = now.getTime() - d.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  } catch {
    return '';
  }
}

function isWithinTimeRange(dateStr: string, range: TimeRange): boolean {
  if (range === 'all') return true;
  const now = Date.now();
  const d = new Date(dateStr).getTime();
  const diff = now - d;
  const hours = diff / (1000 * 60 * 60);
  if (range === '24h') return hours <= 24;
  if (range === '7d') return hours <= 24 * 7;
  if (range === '30d') return hours <= 24 * 30;
  return true;
}

export default function DeploymentHistory() {
  const [activeTab, setActiveTab] = useState<'deployments' | 'music-commits' | 'tracker-commits'>('deployments');
  const [expandedDeploy, setExpandedDeploy] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [timeRange, setTimeRange] = useState<TimeRange>('all');

  const deployments = trpc.deploymentHistory.list.useQuery(undefined, {
    retry: 1,
    refetchInterval: 30000,
  });

  const musicCommits = trpc.deploymentHistory.githubCommits.useQuery(undefined, {
    retry: 1,
  });

  const trackerCommits = trpc.deploymentHistory.trackerCommits.useQuery(undefined, {
    retry: 1,
  });

  const deployData = deployments.data?.deployments || [];
  const musicData = musicCommits.data?.commits || [];
  const trackerData = trackerCommits.data?.commits || [];

  // Apply filters to deployment data
  const filteredDeployData = useMemo(() => {
    return deployData.filter((d: any) => {
      const matchesStatus = statusFilter === 'all' || d.status === statusFilter ||
        (statusFilter === 'FAILED' && ['FAILED', 'CRASHED'].includes(d.status));
      const matchesTime = isWithinTimeRange(d.createdAt, timeRange);
      return matchesStatus && matchesTime;
    });
  }, [deployData, statusFilter, timeRange]);

  const stats = useMemo(() => {
    const total = deployData.length;
    const success = deployData.filter((d: any) => d.status === 'SUCCESS').length;
    const failed = deployData.filter((d: any) => ['FAILED', 'CRASHED'].includes(d.status)).length;
    const latest = deployData[0];
    return { total, success, failed, latest };
  }, [deployData]);

  const handleRefresh = () => {
    deployments.refetch();
    musicCommits.refetch();
    trackerCommits.refetch();
  };

  return (
    <>
      {/* Header */}
      <PageHeader title="DEPLOYMENTS" />

      <main className="flex-1 container py-8 space-y-8">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="glass-panel p-5 rounded-xl border border-white/5">
            <div className="flex items-center gap-3 mb-2">
              <Server className="w-5 h-5 text-primary" />
              <span className="text-sm text-muted-foreground">Total Deployments</span>
            </div>
            <div className="text-3xl font-mono font-bold text-primary">{stats.total}</div>
          </div>
          <div className="glass-panel p-5 rounded-xl border border-white/5">
            <div className="flex items-center gap-3 mb-2">
              <CheckCircle2 className="w-5 h-5 text-green-400" />
              <span className="text-sm text-muted-foreground">Successful</span>
            </div>
            <div className="text-3xl font-mono font-bold text-green-400">{stats.success}</div>
          </div>
          <div className="glass-panel p-5 rounded-xl border border-white/5">
            <div className="flex items-center gap-3 mb-2">
              <XCircle className="w-5 h-5 text-red-400" />
              <span className="text-sm text-muted-foreground">Failed</span>
            </div>
            <div className="text-3xl font-mono font-bold text-red-400">{stats.failed}</div>
          </div>
          <div className="glass-panel p-5 rounded-xl border border-white/5">
            <div className="flex items-center gap-3 mb-2">
              <Clock className="w-5 h-5 text-amber-400" />
              <span className="text-sm text-muted-foreground">Latest Deploy</span>
            </div>
            <div className="text-lg font-mono font-bold text-amber-400">
              {stats.latest ? timeAgo(stats.latest.createdAt) : 'N/A'}
            </div>
            {stats.latest && (
              <div className="text-xs text-muted-foreground mt-1 truncate">
                {stats.latest.commitMessage?.slice(0, 50)}
              </div>
            )}
          </div>
        </div>

        {/* Tab Navigation + Refresh */}
        <div className="flex items-center justify-between border-b border-white/5 pb-2">
          <div className="flex items-center gap-2">
            <Button
              variant={activeTab === 'deployments' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setActiveTab('deployments')}
              className={activeTab === 'deployments' ? '' : 'text-muted-foreground'}
            >
              <Rocket className="w-4 h-4 mr-2" />
              Railway Deployments
              <Badge variant="outline" className="ml-2 text-[10px]">{filteredDeployData.length}</Badge>
            </Button>
            <Button
              variant={activeTab === 'music-commits' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setActiveTab('music-commits')}
              className={activeTab === 'music-commits' ? '' : 'text-muted-foreground'}
            >
              <Music className="w-4 h-4 mr-2" />
              SONAMUSIC Commits
              <Badge variant="outline" className="ml-2 text-[10px]">{musicData.length}</Badge>
            </Button>
            <Button
              variant={activeTab === 'tracker-commits' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setActiveTab('tracker-commits')}
              className={activeTab === 'tracker-commits' ? '' : 'text-muted-foreground'}
            >
              <Gauge className="w-4 h-4 mr-2" />
              Quantum Tracker Commits
              <Badge variant="outline" className="ml-2 text-[10px]">{trackerData.length}</Badge>
            </Button>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={deployments.isFetching || musicCommits.isFetching || trackerCommits.isFetching}
            className="border-white/10"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${(deployments.isFetching || musicCommits.isFetching || trackerCommits.isFetching) ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Filters (only for deployments tab) */}
        {activeTab === 'deployments' && (
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Status:</span>
              {(['all', 'SUCCESS', 'FAILED', 'DEPLOYING', 'BUILDING'] as StatusFilter[]).map((filter) => (
                <Button
                  key={filter}
                  variant={statusFilter === filter ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setStatusFilter(filter)}
                  className={`text-xs h-7 ${statusFilter !== filter ? 'border-white/10 text-muted-foreground' : ''}`}
                >
                  {filter === 'all' ? 'All' : filter.charAt(0) + filter.slice(1).toLowerCase()}
                </Button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Time:</span>
              {(['all', '24h', '7d', '30d'] as TimeRange[]).map((range) => (
                <Button
                  key={range}
                  variant={timeRange === range ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setTimeRange(range)}
                  className={`text-xs h-7 ${timeRange !== range ? 'border-white/10 text-muted-foreground' : ''}`}
                >
                  {range === 'all' ? 'All Time' : range}
                </Button>
              ))}
            </div>
            {(statusFilter !== 'all' || timeRange !== 'all') && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => { setStatusFilter('all'); setTimeRange('all'); }}
                className="text-xs text-muted-foreground h-7"
              >
                Clear Filters
              </Button>
            )}
          </div>
        )}

        {/* Deployments Tab */}
        {activeTab === 'deployments' && (
          <div className="space-y-3">
            {deployments.isLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <span className="ml-3 text-muted-foreground">Loading Railway deployments...</span>
              </div>
            ) : deployments.data?.source === 'no-token' ? (
              <div className="glass-panel p-8 rounded-xl border border-amber-500/20 text-center">
                <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto mb-3" />
                <p className="text-amber-400 font-medium">Railway API Token Not Configured</p>
                <p className="text-sm text-muted-foreground mt-2">
                  Set the RAILWAY_API_TOKEN environment variable to enable deployment tracking.
                </p>
              </div>
            ) : filteredDeployData.length === 0 ? (
              <div className="glass-panel p-8 rounded-xl border border-white/5 text-center">
                <Server className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">
                  {deployData.length === 0
                    ? 'No deployments found'
                    : `No deployments match the current filters (${deployData.length} total)`}
                </p>
              </div>
            ) : (
              <div className="relative">
                {/* Timeline line */}
                <div className="absolute left-6 top-0 bottom-0 w-px bg-gradient-to-b from-primary/50 via-purple-500/30 to-transparent" />

                {filteredDeployData.map((deploy: any, idx: number) => {
                  const config = STATUS_CONFIG[deploy.status] || STATUS_CONFIG.SUCCESS;
                  const StatusIcon = config.icon;
                  const isExpanded = expandedDeploy === deploy.id;

                  return (
                    <div key={deploy.id} className="relative pl-14 pb-6">
                      {/* Timeline dot */}
                      <div className={`absolute left-4 top-2 w-5 h-5 rounded-full ${config.bg} border-2 border-current ${config.color} flex items-center justify-center`}>
                        <StatusIcon className={`w-3 h-3 ${deploy.status === 'DEPLOYING' || deploy.status === 'BUILDING' ? 'animate-spin' : ''}`} />
                      </div>

                      <div
                        className="glass-panel rounded-xl border border-white/5 hover:border-white/10 transition-colors cursor-pointer"
                        onClick={() => setExpandedDeploy(isExpanded ? null : deploy.id)}
                      >
                        <div className="p-4">
                          <div className="flex items-start justify-between">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <Badge className={`${config.bg} ${config.color} border-0 text-[10px] font-mono`}>
                                  {config.label}
                                </Badge>
                                {deploy.branch && (
                                  <Badge variant="outline" className="text-[10px] font-mono border-purple-500/30 text-purple-400">
                                    <GitBranch className="w-3 h-3 mr-1" />
                                    {deploy.branch}
                                  </Badge>
                                )}
                                {idx === 0 && statusFilter === 'all' && timeRange === 'all' && (
                                  <Badge className="bg-primary/20 text-primary border-0 text-[10px]">
                                    LATEST
                                  </Badge>
                                )}
                              </div>
                              <p className="text-sm font-medium text-foreground truncate">
                                {deploy.commitMessage}
                              </p>
                              <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {formatDate(deploy.createdAt)}
                                </span>
                                {deploy.commitHash && (
                                  <span className="flex items-center gap-1 font-mono">
                                    <GitCommit className="w-3 h-3" />
                                    {deploy.commitHash.slice(0, 7)}
                                  </span>
                                )}
                                <span className="text-muted-foreground/50">{timeAgo(deploy.createdAt)}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4 text-muted-foreground" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-muted-foreground" />
                              )}
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="mt-4 pt-4 border-t border-white/5 space-y-3">
                              <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                  <span className="text-muted-foreground text-xs">Deployment ID</span>
                                  <p className="font-mono text-xs text-foreground mt-1">{deploy.id}</p>
                                </div>
                                <div>
                                  <span className="text-muted-foreground text-xs">Updated At</span>
                                  <p className="text-xs text-foreground mt-1">{formatDate(deploy.updatedAt)}</p>
                                </div>
                                {deploy.staticUrl && (
                                  <div className="col-span-2">
                                    <span className="text-muted-foreground text-xs">Static URL</span>
                                    <p className="text-xs text-primary mt-1 flex items-center gap-1">
                                      <ExternalLink className="w-3 h-3" />
                                      <a href={`https://${deploy.staticUrl}`} target="_blank" rel="noopener noreferrer" className="hover:underline">
                                        {deploy.staticUrl}
                                      </a>
                                    </p>
                                  </div>
                                )}
                                {deploy.image && (
                                  <div className="col-span-2">
                                    <span className="text-muted-foreground text-xs">Docker Image</span>
                                    <p className="font-mono text-xs text-foreground mt-1 truncate">{deploy.image}</p>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Music Commits Tab */}
        {activeTab === 'music-commits' && (
          <div className="space-y-2">
            {musicCommits.isLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <span className="ml-3 text-muted-foreground">Loading GitHub commits...</span>
              </div>
            ) : musicData.length === 0 ? (
              <div className="glass-panel p-8 rounded-xl border border-white/5 text-center">
                <GitCommit className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">No commits found for bondrider/sonamusic</p>
              </div>
            ) : (
              <div className="relative">
                <div className="absolute left-6 top-0 bottom-0 w-px bg-gradient-to-b from-green-500/50 via-green-500/20 to-transparent" />
                {musicData.map((commit: any, idx: number) => (
                  <div key={commit.fullSha} className="relative pl-14 pb-4">
                    <div className="absolute left-4 top-2 w-5 h-5 rounded-full bg-green-500/10 border-2 border-green-400 flex items-center justify-center">
                      <GitCommit className="w-3 h-3 text-green-400" />
                    </div>
                    <div className="glass-panel rounded-xl border border-white/5 p-4 hover:border-white/10 transition-colors">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground">
                            {commit.message.split('\n')[0]}
                          </p>
                          <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                            <span className="font-mono text-green-400">{commit.sha}</span>
                            <span>{commit.author}</span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatDate(commit.date)}
                            </span>
                          </div>
                        </div>
                        <a
                          href={commit.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-muted-foreground hover:text-primary transition-colors"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tracker Commits Tab */}
        {activeTab === 'tracker-commits' && (
          <div className="space-y-2">
            {trackerCommits.isLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <span className="ml-3 text-muted-foreground">Loading GitHub commits...</span>
              </div>
            ) : trackerData.length === 0 ? (
              <div className="glass-panel p-8 rounded-xl border border-white/5 text-center">
                <GitCommit className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">No commits found for bondrider/sona-sprint-tracker</p>
              </div>
            ) : (
              <div className="relative">
                <div className="absolute left-6 top-0 bottom-0 w-px bg-gradient-to-b from-cyan-500/50 via-cyan-500/20 to-transparent" />
                {trackerData.map((commit: any, idx: number) => (
                  <div key={commit.fullSha} className="relative pl-14 pb-4">
                    <div className="absolute left-4 top-2 w-5 h-5 rounded-full bg-cyan-500/10 border-2 border-cyan-400 flex items-center justify-center">
                      <GitCommit className="w-3 h-3 text-cyan-400" />
                    </div>
                    <div className="glass-panel rounded-xl border border-white/5 p-4 hover:border-white/10 transition-colors">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground">
                            {commit.message.split('\n')[0]}
                          </p>
                          <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                            <span className="font-mono text-cyan-400">{commit.sha}</span>
                            <span>{commit.author}</span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatDate(commit.date)}
                            </span>
                          </div>
                        </div>
                        <a
                          href={commit.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-muted-foreground hover:text-primary transition-colors"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </>
  );
}
