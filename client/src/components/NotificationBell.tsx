/**
 * NotificationBell — Real-time notification indicator for the header.
 *
 * Shows a bell icon with unread count badge. Clicking opens a dropdown
 * with recent notifications (comments, task status changes).
 *
 * Sprint: S10 — Quality, Observability & Hardening
 */

import { useState, useRef, useEffect } from "react";
import { Bell, MessageSquare, CheckCircle2, Trash2, X, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRealtimeNotifications, type RealtimeNotification } from "@/hooks/useRealtimeNotifications";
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

function NotificationIcon({ type }: { type: RealtimeNotification['type'] }) {
  switch (type) {
    case 'comment-created':
      return <MessageSquare className="w-3.5 h-3.5 text-cyan-400" />;
    case 'comment-deleted':
      return <Trash2 className="w-3.5 h-3.5 text-red-400" />;
    case 'task-status-changed':
      return <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />;
  }
}

function NotificationLabel({ notif }: { notif: RealtimeNotification }) {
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
  }
}

export function NotificationBell() {
  const { notifications, unreadCount, markAllRead, clearAll } = useRealtimeNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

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
    if (!isOpen && unreadCount > 0) {
      markAllRead();
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <Button
        variant="ghost"
        size="sm"
        className="relative text-muted-foreground hover:text-primary h-8 w-8 p-0"
        onClick={handleToggle}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </Button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 max-h-96 overflow-hidden rounded-lg border border-white/10 bg-background/95 backdrop-blur-xl shadow-2xl z-50">
          {/* Header */}
          <div className="flex items-center justify-between px-3 py-2 border-b border-white/5">
            <span className="text-xs font-medium text-foreground">Notifications</span>
            <div className="flex items-center gap-1">
              {notifications.length > 0 && (
                <button
                  onClick={clearAll}
                  className="text-[10px] text-muted-foreground hover:text-red-400 transition-colors px-1"
                >
                  Clear all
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
            {notifications.length === 0 ? (
              <div className="py-8 text-center">
                <Bell className="w-6 h-6 text-muted-foreground mx-auto mb-2 opacity-30" />
                <p className="text-xs text-muted-foreground">No notifications yet</p>
                <p className="text-[10px] text-muted-foreground mt-1">
                  Real-time updates will appear here
                </p>
              </div>
            ) : (
              notifications.map((notif) => (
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
                    <p className="text-[9px] text-muted-foreground/40 mt-0.5">
                      {formatTimestamp(notif.payload.timestamp)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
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
