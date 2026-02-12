import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import {
  ExternalLink, GitBranch, Github, Loader2, RefreshCw
} from "lucide-react";
import { useState, useMemo } from "react";
import { Link } from "wouter";

export function GitHubSyncPanel() {
  const [repos] = useState(['bondrider/sonamusic', 'bondrider/sona-governance-frontend']);

  const { data, isLoading, refetch, isRefetching } = trpc.github.syncIssues.useQuery(
    { repos },
    { refetchOnWindowFocus: false, staleTime: 5 * 60 * 1000 }
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-display font-bold flex items-center gap-2">
          <Github className="w-5 h-5 text-primary" />
          GitHub Issues Sync
        </h3>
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
      </div>

      {isLoading && (
        <div className="glass-panel rounded-lg p-8 text-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">Syncing with GitHub...</p>
        </div>
      )}

      {data && (
        <>
          {/* Summary */}
          <div className="grid grid-cols-3 gap-3">
            <div className="glass-panel rounded-lg p-3 text-center">
              <div className="text-xl font-mono font-bold text-foreground">
                {data.repos.reduce((a, r) => a + r.totalOpen, 0)}
              </div>
              <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Open Issues</div>
            </div>
            <div className="glass-panel rounded-lg p-3 text-center">
              <div className="text-xl font-mono font-bold text-green-400">
                {data.repos.reduce((a, r) => a + r.totalClosed, 0)}
              </div>
              <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Closed</div>
            </div>
            <div className="glass-panel rounded-lg p-3 text-center">
              <div className="text-xl font-mono font-bold text-primary">
                {data.totalMatches}
              </div>
              <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Sprint Matches</div>
            </div>
          </div>

          {/* Sprint Matches */}
          {data.repos.map(repo => (
            <Card key={repo.repo} className="glass-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-mono flex items-center gap-2">
                  <Github className="w-4 h-4 text-muted-foreground" />
                  {repo.repo}
                  <Badge variant="outline" className="text-[10px] ml-auto">
                    {repo.totalOpen} open / {repo.totalClosed} closed
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {repo.sprintMatches.length > 0 ? (
                  <div className="space-y-2">
                    {repo.sprintMatches.map(match => (
                      <div key={`${match.sprintId}-${match.issueNumber}`} className="flex items-center gap-3 py-1.5 border-b border-white/5 last:border-0">
                        <Link href={`/sprint/${match.sprintId}`}>
                          <Badge variant="outline" className="text-[10px] border-primary/30 text-primary cursor-pointer hover:bg-primary/10">
                            {match.sprintId}
                          </Badge>
                        </Link>
                        <span className="text-xs text-muted-foreground font-mono">#{match.issueNumber}</span>
                        <span className="text-sm text-foreground flex-1 truncate">{match.title}</span>
                        <Badge variant="outline" className={cn(
                          "text-[10px]",
                          match.state === 'open' ? "border-green-500/30 text-green-400" : "border-muted text-muted-foreground"
                        )}>
                          {match.state}
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground text-center py-4">
                    No issues matched to sprints. Issues are matched by keywords in title, body, and labels.
                  </p>
                )}
              </CardContent>
            </Card>
          ))}

          {/* Sync timestamp */}
          <p className="text-[10px] text-muted-foreground text-center">
            Last synced: {new Date(data.syncedAt).toLocaleString()}
          </p>
        </>
      )}

      {!data && !isLoading && (
        <div className="glass-panel rounded-lg p-8 text-center">
          <Github className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">GitHub sync will load automatically</p>
        </div>
      )}
    </div>
  );
}
