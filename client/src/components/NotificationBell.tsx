/**
 * NotificationBell — Real-time + persistent notification indicator for the header.
 *
 * Merges WebSocket real-time notifications with DB-persisted history.
 * Shows a bell icon with unread count badge. Clicking opens a dropdown
 * with recent notifications (comments, task status changes).
 *
 * Sprint: ST4 — Quantum Tracker Enhancements (T8: Notification Persistence)
 */

import { useState, useRef, useEffect, useMemo } from "react";
import { Bell, MessageSquare, CheckCircle2, Trash2, X, ArrowRight, Database } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRealtimeNotifications, type RealtimeNotification } from "@/hooks/useRealtimeNotifications";
import { trpc } from "@/lib/trpc";
import { Link } from "wouter";

function formatTimestamp(ts: number): string {
  const now = Date.now();
  const diffMs = now - ts;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return new Date(ts).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

function NotificationIcon({ type }: { type: string }) {
  switch (type) {
    case 'comment-created':
      return <MessageSquare className="w-3.5 h-3.5 text-cyan-400" />;
    case 'comment-deleted':
      return <Trash2 className="w-3.5 h-3.5 text-red-400" />;
    case 'task-status-changed':
      return <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />;
    default:
      return <Database className="w-3.5 h-3.5 text-muted-foreground" />;
  }
}

interface MergedNotification {
  id: string;
  type: string;
  payload: Record<string, any>;
  read: boolean;
  source: 'live' | 'db';
  timestamp: number;
}

function NotificationLabel({ notif }: { notif: MergedNotification }) {
  switch (notif.type) {
    case 'comment-created':
      return (
        <span>
          <strong className="text-foreground">{notif.payload.userName || 'Someone'}</strong>
          {' commented on '}
          <strong className="text-primary">{notif.payload.taskId || 'a task'}</strong>
        </span>
      );
    case 'comment-deleted':
      return (
        <span>
          <strong className="text-foreground">{notif.payload.userName || 'Someone'}</strong>
          {' deleted a comment on '}
          <strong className="text-primary">{notif.payload.taskId || 'a task'}</strong>
        </span>
      );
    case 'task-status-changed':
      return (
        <span>
          <strong className="text-foreground">{notif.payload.userName || 'Someone'}</strong>
          {' updated '}
          <strong className="text-primary">{notif.payload.taskId || 'a task'}</strong>
          {' → '}
          <span className={
            notif.payload.newStatus === 'completed' ? 'text-green-400' :
            notif.payload.newStatus === 'in-progress' ? 'text-cyan-400' :
            notif.payload.newStatus === 'blocked' ? 'text-red-400' :
            'text-muted-foreground'
          }>
            {notif.payload.newStatus}
          </span>
        </span>
      );
    default:
      return <span className="text-muted-foreground">{notif.payload.event || 'Notification'}</span>;
  }
}

export function NotificationBell() {
  const { notifications: liveNotifs, unreadCount: liveUnread, markAllRead: markLiveRead, clearAll: clearLive } = useRealtimeNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Persistent notifications from DB
  const { data: dbNotifs } = trpc.notifications.list.useQuery(
    { limit: 30 },
    { refetchInterval: 60000, retry: 2, retryDelay: (n) => Math.min(2000 * Math.pow(2, n), 10000), staleTime: 30000 }
  );
  const { data: dbUnread } = trpc.notifications.unreadCount.useQuery(
    undefined,
    { refetchInterval: 30000, retry: 2, retryDelay: (n) => Math.min(2000 * Math.pow(2, n), 10000), staleTime: 15000 }
  );
  const markAllReadMutation = trpc.notifications.markAllRead.useMutation();
  const utils = trpc.useUtils();

  // Merge live + DB notifications, deduplicate by timestamp proximity
  const mergedNotifications = useMemo(() => {
    const merged: MergedNotification[] = [];

    // Add live notifications first (highest priority)
    for (const ln of liveNotifs) {
      merged.push({
        id: ln.id,
        type: ln.type,
        payload: ln.payload,
        read: ln.read,
        source: 'live',
        timestamp: ln.payload.timestamp,
      });
    }

    // Add DB notifications that don't overlap with live ones (within 5s window)
    if (dbNotifs) {
      for (const dn of dbNotifs) {
        const dbTs = new Date(dn.createdAt).getTime();
        const isDuplicate = merged.some(m =>
          m.type === dn.type && Math.abs(m.timestamp - dbTs) < 5000
        );
        if (!isDuplicate) {
          const data = typeof dn.data === 'string' ? JSON.parse(dn.data) : (dn.data || {});
          merged.push({
            id: `db-${dn.id}`,
            type: dn.type,
            payload: { ...data, event: dn.event },
            read: !!dn.isRead,
            source: 'db',
            timestamp: dbTs,
          });
        }
      }
    }

    // Sort by timestamp descending
    merged.sort((a, b) => b.timestamp - a.timestamp);
    return merged.slice(0, 50);
  }, [liveNotifs, dbNotifs]);

  const totalUnread = liveUnread + (dbUnread?.count ?? 0);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpen]);

  const handleToggle = () => {
    setIsOpen(!isOpen);
    if (!isOpen && totalUnread > 0) {
      markLiveRead();
      markAllReadMutation.mutate(undefined, {
        onSuccess: () => {
          utils.notifications.unreadCount.invalidate();
          utils.notifications.list.invalidate();
        },
      });
    }
  };

  const handleClearAll = () => {
    clearLive();
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <Button
        variant="ghost"
        size="sm"
        className="relative text-muted-foreground hover:text-primary h-8 w-8 p-0"
        onClick={handleToggle}
        aria-label={`Notifications${totalUnread > 0 ? ` (${totalUnread} unread)` : ''}`}
      >
        <Bell className="w-4 h-4" />
        {totalUnread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center animate-pulse">
            {totalUnread > 9 ? '9+' : totalUnread}
          </span>
        )}
      </Button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 max-h-96 overflow-hidden rounded-lg border border-white/10 bg-background/95 backdrop-blur-xl shadow-2xl z-50">
          {/* Header */}
          <div className="flex items-center justify-between px-3 py-2 border-b border-white/5">
            <span className="text-xs font-medium text-foreground">
              Notifications
              {totalUnread > 0 && (
                <span className="ml-1 text-[10px] text-primary">({totalUnread} new)</span>
              )}
            </span>
            <div className="flex items-center gap-1">
              {mergedNotifications.length > 0 && (
                <button
                  onClick={handleClearAll}
                  className="text-[10px] text-muted-foreground hover:text-red-400 transition-colors px-1"
                >
                  Clear live
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="text-muted-foreground hover:text-foreground transition-colors p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Notification List */}
          <div className="max-h-72 overflow-y-auto">
            {mergedNotifications.length === 0 ? (
              <div className="py-8 text-center">
                <Bell className="w-6 h-6 text-muted-foreground mx-auto mb-2 opacity-30" />
                <p className="text-xs text-muted-foreground">No notifications yet</p>
                <p className="text-[10px] text-muted-foreground mt-1">
                  Real-time updates will appear here
                </p>
              </div>
            ) : (
              mergedNotifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`flex items-start gap-2 px-3 py-2 border-b border-white/5 hover:bg-white/5 transition-colors ${
                    !notif.read ? 'bg-primary/5' : ''
                  }`}
                >
                  <div className="flex-shrink-0 mt-0.5">
                    <NotificationIcon type={notif.type} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      <NotificationLabel notif={notif} />
                    </p>
                    {notif.payload.content && (
                      <p className="text-[10px] text-muted-foreground/60 mt-0.5 truncate">
                        "{notif.payload.content}"
                      </p>
                    )}
                    <div className="flex items-center gap-1 mt-0.5">
                      <p className="text-[9px] text-muted-foreground/40">
                        {formatTimestamp(notif.timestamp)}
                      </p>
                      {notif.source === 'db' && (
                        <Database className="w-2.5 h-2.5 text-muted-foreground/30" />
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          {mergedNotifications.length > 0 && (
            <div className="px-3 py-2 border-t border-white/5">
              <Link href="/activity">
                <button
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-1 text-[10px] text-primary hover:text-primary/80 transition-colors"
                >
                  View all activity
                  <ArrowRight className="w-3 h-3" />
                </button>
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
