/**
 * Activity Dashboard — Unified timeline of all project events.
 *
 * Aggregates:
 * - Recent comments (comments.getRecent)
 * - Daily progress snapshots (dailyProgress.history)
 * - Real-time notifications from WebSocket
 *
 * Sprint: ST3 — Dynamic Data & Collaboration
 */

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { UserMenu } from "@/components/UserMenu";
import { NotificationBell } from "@/components/NotificationBell";
import { VersionChangelog } from "@/components/VersionChangelog";
import { trpc } from "@/lib/trpc";
import { useRealtimeNotifications, type RealtimeNotification } from "@/hooks/useRealtimeNotifications";
import {
  Activity as ActivityIcon, ArrowLeft, MessageSquare, CheckCircle2,
  TrendingUp, Clock, Loader2, BarChart3, Users, Zap, RefreshCw,
  Calendar, Filter
} from "lucide-react";
import { Link } from "wouter";
import { useState, useMemo } from "react";

// ── Timeline event types ──
interface TimelineEvent {
  id: string;
  type: 'comment' | 'progress' | 'notification';
  timestamp: Date;
  title: string;
  description?: string;
  meta: {
    sprintId?: string;
    taskId?: string;
    userName?: string;
    icon: typeof MessageSquare;
    color: string;
    badge?: string;
    badgeColor?: string;
  };
}

function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short" });
}

type FilterType = 'all' | 'comment' | 'progress' | 'notification';

export default function Activity() {
  const [filter, setFilter] = useState<FilterType>('all');

  // Fetch recent comments
  const { data: recentComments, isLoading: commentsLoading, refetch: refetchComments } = trpc.comments.getRecent.useQuery(
    { limit: 50 },
    { staleTime: 15000 }
  );

  // Fetch daily progress history
  const { data: progressHistory, isLoading: progressLoading, refetch: refetchProgress } = trpc.dailyProgress.history.useQuery(
    { limit: 30 },
    { staleTime: 60000 }
  );

  // Real-time notifications
  const { notifications } = useRealtimeNotifications();

  // Build unified timeline
  const timeline = useMemo(() => {
    const events: TimelineEvent[] = [];

    // Add comments
    if (recentComments) {
      for (const comment of recentComments) {
        events.push({
          id: `comment-${comment.id}`,
          type: 'comment',
          timestamp: new Date(comment.createdAt),
          title: `${comment.userName} commented on ${comment.taskId}`,
          description: comment.content.slice(0, 200),
          meta: {
            sprintId: comment.sprintId,
            taskId: comment.taskId,
            userName: comment.userName,
            icon: MessageSquare,
            color: 'text-cyan-400',
            badge: comment.sprintId,
            badgeColor: 'bg-cyan-500/20 text-cyan-400',
          },
        });
      }
    }

    // Add daily progress snapshots
    if (progressHistory) {
      for (const snapshot of progressHistory) {
        const overallProgress = snapshot.overallProgress ?? 0;
        const completedTasks = snapshot.completedTasks ?? 0;
        const totalTasks = snapshot.totalTasks ?? 0;

        events.push({
          id: `progress-${snapshot.id}`,
          type: 'progress',
          timestamp: new Date(snapshot.date || snapshot.createdAt),
          title: `Daily Progress Snapshot`,
          description: `Overall: ${overallProgress}% — ${completedTasks}/${totalTasks} tasks completed`,
          meta: {
            icon: BarChart3,
            color: 'text-green-400',
            badge: `${overallProgress}%`,
            badgeColor: overallProgress >= 50 ? 'bg-green-500/20 text-green-400' : 'bg-amber-500/20 text-amber-400',
          },
        });
      }
    }

    // Add real-time notifications
    for (const notif of notifications) {
      const notifEvent = notificationToEvent(notif);
      if (notifEvent) events.push(notifEvent);
    }

    // Sort by timestamp descending
    events.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    // Apply filter
    if (filter !== 'all') {
      return events.filter(e => e.type === filter);
    }

    return events;
  }, [recentComments, progressHistory, notifications, filter]);

  // Group events by date
  const groupedTimeline = useMemo(() => {
    const groups: { date: string; events: TimelineEvent[] }[] = [];
    let currentDate = '';

    for (const event of timeline) {
      const dateStr = formatDate(event.timestamp);
      if (dateStr !== currentDate) {
        currentDate = dateStr;
        groups.push({ date: dateStr, events: [] });
      }
      groups[groups.length - 1].events.push(event);
    }

    return groups;
  }, [timeline]);

  const isLoading = commentsLoading || progressLoading;

  // Stats
  const totalComments = recentComments?.length ?? 0;
  const totalSnapshots = progressHistory?.length ?? 0;
  const totalNotifications = notifications.length;

  const handleRefresh = () => {
    refetchComments();
    refetchProgress();
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground selection:bg-primary/20">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/">
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Dashboard
              </Button>
            </Link>
            <div className="hidden sm:flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center shadow-[0_0_15px_var(--primary)]">
                <ActivityIcon className="w-5 h-5 text-white" />
              </div>
              <span className="font-display font-bold text-xl tracking-tight">
                Activity <span className="text-primary">Feed</span>
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <NotificationBell />
            <UserMenu />
          </div>
        </div>
      </header>

      <main className="flex-1 container py-8 space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="bg-black/20 border-white/5">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-cyan-500/10 flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-cyan-400" />
              </div>
              <div>
                <div className="text-2xl font-mono font-bold text-foreground">{totalComments}</div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Comments</div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-black/20 border-white/5">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-green-400" />
              </div>
              <div>
                <div className="text-2xl font-mono font-bold text-foreground">{totalSnapshots}</div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Snapshots</div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-black/20 border-white/5">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
                <Zap className="w-5 h-5 text-purple-400" />
              </div>
              <div>
                <div className="text-2xl font-mono font-bold text-foreground">{totalNotifications}</div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Live Events</div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-black/20 border-white/5">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <div className="text-2xl font-mono font-bold text-foreground">{timeline.length}</div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Total Events</div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filter Bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-muted-foreground" />
            {(['all', 'comment', 'progress', 'notification'] as FilterType[]).map(f => (
              <Button
                key={f}
                variant={filter === f ? "default" : "outline"}
                size="sm"
                className={`text-xs h-7 ${filter !== f ? 'border-white/10 text-muted-foreground hover:text-foreground' : ''}`}
                onClick={() => setFilter(f)}
              >
                {f === 'all' ? 'All' : f === 'comment' ? 'Comments' : f === 'progress' ? 'Progress' : 'Live'}
              </Button>
            ))}
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-primary text-xs"
            onClick={handleRefresh}
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1" />
            Refresh
          </Button>
        </div>

        {/* Timeline */}
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : timeline.length === 0 ? (
          <Card className="bg-black/20 border-white/5">
            <CardContent className="py-16 text-center">
              <ActivityIcon className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-30" />
              <h3 className="text-lg font-medium text-foreground mb-2">No activity yet</h3>
              <p className="text-sm text-muted-foreground">
                Comments, task updates, and progress snapshots will appear here in real-time.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {groupedTimeline.map((group) => (
              <div key={group.date}>
                {/* Date Header */}
                <div className="flex items-center gap-3 mb-3">
                  <Calendar className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-medium text-muted-foreground">{group.date}</span>
                  <div className="flex-1 h-px bg-white/5" />
                  <Badge variant="outline" className="text-[10px] border-white/10 text-muted-foreground">
                    {group.events.length} event{group.events.length !== 1 ? 's' : ''}
                  </Badge>
                </div>

                {/* Events */}
                <div className="space-y-1 ml-2 border-l border-white/5 pl-4">
                  {group.events.map((event) => {
                    const Icon = event.meta.icon;
                    return (
                      <div
                        key={event.id}
                        className="group relative flex items-start gap-3 py-2 px-3 rounded-lg hover:bg-white/5 transition-colors"
                      >
                        {/* Timeline dot */}
                        <div className="absolute -left-[21px] top-3.5 w-2 h-2 rounded-full bg-white/20 group-hover:bg-primary transition-colors" />

                        {/* Icon */}
                        <div className={`flex-shrink-0 mt-0.5 ${event.meta.color}`}>
                          <Icon className="w-4 h-4" />
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm text-foreground">{event.title}</span>
                            {event.meta.badge && (
                              <Badge className={`text-[9px] px-1.5 py-0 ${event.meta.badgeColor || 'bg-white/10 text-muted-foreground'}`}>
                                {event.meta.badge}
                              </Badge>
                            )}
                          </div>
                          {event.description && (
                            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                              {event.description}
                            </p>
                          )}
                          <span className="text-[10px] text-muted-foreground/50 mt-0.5 block">
                            {formatRelativeTime(event.timestamp)}
                          </span>
                        </div>

                        {/* Sprint link */}
                        {event.meta.sprintId && (
                          <Link href={`/sprint/${event.meta.sprintId}`}>
                            <Button variant="ghost" size="sm" className="text-[10px] text-muted-foreground hover:text-primary h-6 px-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              {event.meta.sprintId}
                            </Button>
                          </Link>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Version Changelog */}
      <VersionChangelog />
    </div>
  );
}

// ── Helper: Convert notification to timeline event ──
function notificationToEvent(notif: RealtimeNotification): TimelineEvent | null {
  switch (notif.type) {
    case 'comment-created':
      return {
        id: `notif-${notif.id}`,
        type: 'notification',
        timestamp: new Date(notif.payload.timestamp),
        title: `${notif.payload.userName || 'Someone'} commented on ${notif.payload.taskId || 'a task'}`,
        description: notif.payload.content,
        meta: {
          sprintId: notif.payload.sprintId,
          taskId: notif.payload.taskId,
          userName: notif.payload.userName,
          icon: MessageSquare,
          color: 'text-cyan-400',
          badge: 'Live',
          badgeColor: 'bg-purple-500/20 text-purple-400',
        },
      };
    case 'comment-deleted':
      return {
        id: `notif-${notif.id}`,
        type: 'notification',
        timestamp: new Date(notif.payload.timestamp),
        title: `${notif.payload.userName || 'Someone'} deleted a comment`,
        meta: {
          sprintId: notif.payload.sprintId,
          taskId: notif.payload.taskId,
          userName: notif.payload.userName,
          icon: MessageSquare,
          color: 'text-red-400',
          badge: 'Live',
          badgeColor: 'bg-purple-500/20 text-purple-400',
        },
      };
    case 'task-status-changed':
      return {
        id: `notif-${notif.id}`,
        type: 'notification',
        timestamp: new Date(notif.payload.timestamp),
        title: `${notif.payload.userName || 'Someone'} updated ${notif.payload.taskId || 'a task'} → ${notif.payload.newStatus}`,
        description: notif.payload.previousStatus
          ? `Changed from ${notif.payload.previousStatus} to ${notif.payload.newStatus}`
          : undefined,
        meta: {
          sprintId: notif.payload.sprintId,
          taskId: notif.payload.taskId,
          userName: notif.payload.userName,
          icon: CheckCircle2,
          color: notif.payload.newStatus === 'completed' ? 'text-green-400' :
                 notif.payload.newStatus === 'in-progress' ? 'text-cyan-400' :
                 notif.payload.newStatus === 'blocked' ? 'text-red-400' : 'text-muted-foreground',
          badge: 'Live',
          badgeColor: 'bg-purple-500/20 text-purple-400',
        },
      };
    default:
      return null;
  }
}
