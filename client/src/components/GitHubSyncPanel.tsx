import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import {
  ExternalLink, GitBranch, Github, Loader2, RefreshCw, GitCommit,
  GitPullRequest, AlertCircle, Clock, CheckCircle2, Activity
} from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface RepoSummary {
  repo: string;
  description: string;
  defaultBranch: string;
  stars: number;
  forks: number;
  openIssues: number;
  lastPush: string;
  language: string | null;
}

interface Commit {
  sha: string;
  message: string;
  author: string;
  date: string;
  repo: string;
  url: string;
}

interface Issue {
  number: number;
  title: string;
  state: string;
  labels: string[];
  createdAt: string;
  updatedAt: string;
  repo: string;
  url: string;
  body: string | null;
}

interface PR {
  number: number;
  title: string;
  state: string;
  createdAt: string;
  updatedAt: string;
  mergedAt: string | null;
  repo: string;
  url: string;
  body: string | null;
  headBranch: string;
}

interface Branch {
  name: string;
  sha: string;
  repo: string;
}

interface SprintMapping {
  sprintId: string;
  commits: Commit[];
  relevanceScore: number;
}

interface GitHubActivity {
  repos: RepoSummary[];
  recentCommits: Commit[];
  issues: Issue[];
  pullRequests: PR[];
  branches: Branch[];
  sprintMapping: SprintMapping[];
}

export function GitHubSyncPanel() {
  const { data, isLoading, refetch, isRefetching } = trpc.github.activity.useQuery(
    undefined,
    { refetchOnWindowFocus: false, staleTime: 5 * 60 * 1000 }
  );

  const activity = data as GitHubActivity | undefined;

  function timeAgo(dateStr: string): string {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  }

  return (
    <TooltipProvider>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-display font-bold flex items-center gap-2">
            <Github className="w-5 h-5 text-primary" />
            GitHub Activity
          </h3>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => refetch()}
                disabled={isLoading || isRefetching}
                className="text-muted-foreground hover:text-primary"
              >
                {(isLoading || isRefetching) ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>Refresh GitHub data from all repositories</TooltipContent>
          </Tooltip>
        </div>

        {isLoading && (
          <div className="glass-panel rounded-lg p-8 text-center">
            <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">Fetching live data from GitHub...</p>
          </div>
        )}

        {activity && (
          <>
            {/* Repo Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {activity.repos.map((repo: RepoSummary) => (
                <div key={repo.repo} className="glass-panel rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <Github className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm font-mono font-bold">{repo.repo.split('/')[1]}</span>
                    {repo.language && (
                      <Badge variant="outline" className="text-[10px] ml-auto">{repo.language}</Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{repo.description || 'No description'}</p>
                  <div className="flex gap-3 text-[10px] text-muted-foreground">
                    <span>⭐ {repo.stars}</span>
                    <span>🍴 {repo.forks}</span>
                    <span className="text-yellow-400">📋 {repo.openIssues} open</span>
                    <span className="ml-auto">
                      <Clock className="w-3 h-3 inline mr-1" />
                      {timeAgo(repo.lastPush)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-4 gap-2">
              <div className="glass-panel rounded-lg p-2 text-center">
                <div className="text-lg font-mono font-bold text-primary">{activity.recentCommits.length}</div>
                <div className="text-[10px] text-muted-foreground uppercase">Commits</div>
              </div>
              <div className="glass-panel rounded-lg p-2 text-center">
                <div className="text-lg font-mono font-bold text-green-400">{activity.pullRequests.length}</div>
                <div className="text-[10px] text-muted-foreground uppercase">PRs</div>
              </div>
              <div className="glass-panel rounded-lg p-2 text-center">
                <div className="text-lg font-mono font-bold text-yellow-400">{activity.issues.length}</div>
                <div className="text-[10px] text-muted-foreground uppercase">Issues</div>
              </div>
              <div className="glass-panel rounded-lg p-2 text-center">
                <div className="text-lg font-mono font-bold text-purple-400">{activity.sprintMapping.length}</div>
                <div className="text-[10px] text-muted-foreground uppercase">Sprint Links</div>
              </div>
            </div>

            {/* Tabs: Commits / Sprint Mapping / Branches */}
            <Tabs defaultValue="commits" className="w-full">
              <TabsList className="w-full grid grid-cols-4">
                <TabsTrigger value="commits" className="text-xs">
                  <GitCommit className="w-3 h-3 mr-1" /> Commits
                </TabsTrigger>
                <TabsTrigger value="sprints" className="text-xs">
                  <Activity className="w-3 h-3 mr-1" /> Sprint Map
                </TabsTrigger>
                <TabsTrigger value="prs" className="text-xs">
                  <GitPullRequest className="w-3 h-3 mr-1" /> PRs
                </TabsTrigger>
                <TabsTrigger value="branches" className="text-xs">
                  <GitBranch className="w-3 h-3 mr-1" /> Branches
                </TabsTrigger>
              </TabsList>

              {/* Recent Commits */}
              <TabsContent value="commits" className="space-y-1 max-h-[400px] overflow-y-auto">
                {activity.recentCommits.slice(0, 20).map((commit: Commit) => (
                  <div key={commit.sha} className="flex items-start gap-2 py-2 border-b border-white/5 last:border-0">
                    <code className="text-[10px] text-primary font-mono mt-0.5 shrink-0">{commit.sha}</code>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground truncate">{commit.message}</p>
                      <div className="flex gap-2 text-[10px] text-muted-foreground mt-0.5">
                        <span>{commit.author}</span>
                        <span>·</span>
                        <span>{timeAgo(commit.date)}</span>
                        <span>·</span>
                        <span className="font-mono">{commit.repo.split('/')[1]}</span>
                      </div>
                    </div>
                    <a href={commit.url} target="_blank" rel="noopener noreferrer" className="shrink-0">
                      <ExternalLink className="w-3 h-3 text-muted-foreground hover:text-primary" />
                    </a>
                  </div>
                ))}
              </TabsContent>

              {/* Sprint Mapping */}
              <TabsContent value="sprints" className="space-y-3">
                {activity.sprintMapping.length > 0 ? (
                  activity.sprintMapping.map((mapping: SprintMapping) => (
                    <Card key={mapping.sprintId} className="glass-card">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm flex items-center gap-2">
                          <Link href={`/sprint/${mapping.sprintId}`}>
                            <Badge variant="outline" className="border-primary/30 text-primary cursor-pointer hover:bg-primary/10">
                              {mapping.sprintId}
                            </Badge>
                          </Link>
                          <span className="text-muted-foreground text-xs">{mapping.commits.length} related commits</span>
                          <div className="ml-auto flex items-center gap-1">
                            <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden">
                              <div
                                className="h-full rounded-full bg-primary"
                                style={{ width: `${Math.round(mapping.relevanceScore * 100)}%` }}
                              />
                            </div>
                            <span className="text-[10px] text-muted-foreground">{Math.round(mapping.relevanceScore * 100)}%</span>
                          </div>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-1">
                        {mapping.commits.slice(0, 5).map((c: Commit) => (
                          <div key={c.sha} className="flex items-center gap-2 text-xs">
                            <code className="text-[10px] text-primary font-mono">{c.sha}</code>
                            <span className="text-muted-foreground truncate flex-1">{c.message}</span>
                            <span className="text-[10px] text-muted-foreground shrink-0">{timeAgo(c.date)}</span>
                          </div>
                        ))}
                        {mapping.commits.length > 5 && (
                          <p className="text-[10px] text-muted-foreground text-center pt-1">
                            +{mapping.commits.length - 5} more commits
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  <div className="glass-panel rounded-lg p-6 text-center">
                    <Activity className="w-6 h-6 text-muted-foreground/30 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No commit-to-sprint matches found yet.</p>
                    <p className="text-xs text-muted-foreground mt-1">Commits are matched by sprint keywords in commit messages.</p>
                  </div>
                )}
              </TabsContent>

              {/* Pull Requests */}
              <TabsContent value="prs" className="space-y-1 max-h-[400px] overflow-y-auto">
                {activity.pullRequests.length > 0 ? (
                  activity.pullRequests.map((pr: PR) => (
                    <div key={`${pr.repo}-${pr.number}`} className="flex items-start gap-2 py-2 border-b border-white/5 last:border-0">
                      <GitPullRequest className={cn(
                        "w-4 h-4 mt-0.5 shrink-0",
                        pr.mergedAt ? "text-purple-400" : pr.state === 'open' ? "text-green-400" : "text-red-400"
                      )} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-foreground truncate">#{pr.number} {pr.title}</p>
                        <div className="flex gap-2 text-[10px] text-muted-foreground mt-0.5">
                          <span className="font-mono">{pr.headBranch}</span>
                          <span>·</span>
                          <span>{timeAgo(pr.createdAt)}</span>
                          <Badge variant="outline" className={cn(
                            "text-[8px] px-1 py-0",
                            pr.mergedAt ? "border-purple-500/30 text-purple-400" :
                            pr.state === 'open' ? "border-green-500/30 text-green-400" :
                            "border-red-500/30 text-red-400"
                          )}>
                            {pr.mergedAt ? 'merged' : pr.state}
                          </Badge>
                        </div>
                      </div>
                      <a href={pr.url} target="_blank" rel="noopener noreferrer" className="shrink-0">
                        <ExternalLink className="w-3 h-3 text-muted-foreground hover:text-primary" />
                      </a>
                    </div>
                  ))
                ) : (
                  <div className="glass-panel rounded-lg p-6 text-center">
                    <GitPullRequest className="w-6 h-6 text-muted-foreground/30 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No pull requests found.</p>
                  </div>
                )}
              </TabsContent>

              {/* Branches */}
              <TabsContent value="branches" className="space-y-1">
                {activity.branches.map((branch: Branch) => (
                  <div key={`${branch.repo}-${branch.name}`} className="flex items-center gap-2 py-1.5 border-b border-white/5 last:border-0">
                    <GitBranch className={cn(
                      "w-4 h-4 shrink-0",
                      branch.name === 'main' ? "text-primary" : "text-muted-foreground"
                    )} />
                    <span className="text-sm font-mono text-foreground">{branch.name}</span>
                    <code className="text-[10px] text-muted-foreground font-mono ml-auto">{branch.sha}</code>
                    <Badge variant="outline" className="text-[8px] px-1">{branch.repo.split('/')[1]}</Badge>
                  </div>
                ))}
              </TabsContent>
            </Tabs>
          </>
        )}

        {!activity && !isLoading && (
          <div className="glass-panel rounded-lg p-8 text-center">
            <Github className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">GitHub activity will load automatically</p>
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}
