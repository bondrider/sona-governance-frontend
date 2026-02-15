/**
 * useRealtimeNotifications — Listen for SSE notification events
 *
 * V0.2.10: Switched from WebSocket to SSE (Server-Sent Events) for
 * production compatibility. Uses the shared /api/sse endpoint.
 *
 * Listens for `notification` events from the SSE stream.
 * Shows toast notifications for comments and task status changes.
 * Maintains a notification history (last 50 items) for the NotificationBell UI.
 *
 * Sprint: S10 — Quality, Observability & Hardening
 * Sprint: ST2 — Tracker Collaboration Features
 */

import { useEffect, useRef, useState, useCallback } from "react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";

export interface RealtimeNotification {
  id: string;
  type: 'comment-created' | 'comment-deleted' | 'task-status-changed';
  payload: {
    sprintId: string;
    taskId?: string;
    userName?: string;
    content?: string;
    newStatus?: string;
    previousStatus?: string;
    timestamp: number;
  };
  read: boolean;
}

const MAX_HISTORY = 50;

export function useRealtimeNotifications() {
  const [notifications, setNotifications] = useState<RealtimeNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const esRef = useRef<EventSource | null>(null);
  const mountedRef = useRef(true);
  const utils = trpc.useUtils();

  const addNotification = useCallback((notif: RealtimeNotification) => {
    setNotifications(prev => {
      const next = [notif, ...prev].slice(0, MAX_HISTORY);
      return next;
    });
    setUnreadCount(prev => prev + 1);
  }, []);

  const markAllRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
  }, []);

  const clearAll = useCallback(() => {
    setNotifications([]);
    setUnreadCount(0);
  }, []);

  // Format notification for toast display
  const showToast = useCallback((notif: RealtimeNotification) => {
    switch (notif.type) {
      case 'comment-created':
        toast.info(
          `💬 ${notif.payload.userName || 'Someone'} commented on ${notif.payload.taskId || 'a task'}`,
          {
            description: notif.payload.content
              ? notif.payload.content.slice(0, 80) + (notif.payload.content.length > 80 ? '...' : '')
              : undefined,
            duration: 5000,
          }
        );
        break;
      case 'comment-deleted':
        toast.info(
          `🗑️ ${notif.payload.userName || 'Someone'} deleted a comment on ${notif.payload.taskId || 'a task'}`,
          { duration: 3000 }
        );
        break;
      case 'task-status-changed':
        const statusEmoji = notif.payload.newStatus === 'completed' ? '✅'
          : notif.payload.newStatus === 'in-progress' ? '🔄'
          : notif.payload.newStatus === 'blocked' ? '🚫'
          : '⏳';
        toast.info(
          `${statusEmoji} ${notif.payload.userName || 'Someone'} updated ${notif.payload.taskId || 'a task'} → ${notif.payload.newStatus}`,
          { duration: 4000 }
        );
        // Invalidate task status queries so UI refreshes
        if (notif.payload.sprintId) {
          utils.taskStatus.bySprint.invalidate({ sprintId: notif.payload.sprintId });
        }
        break;
    }
  }, [utils]);

  useEffect(() => {
    mountedRef.current = true;

    try {
      // SSE endpoint — uses standard HTTP, works through all proxies
      const sseUrl = `${window.location.origin}/api/sse`;
      const es = new EventSource(sseUrl);
      esRef.current = es;

      // Listen specifically for notification events
      es.addEventListener("notification", (event) => {
        if (!mountedRef.current) return;
        try {
          const data = JSON.parse(event.data);
          if (data && data.type && data.payload) {
            const notif: RealtimeNotification = {
              id: `${data.type}-${data.payload.timestamp}-${Math.random().toString(36).slice(2, 8)}`,
              type: data.type,
              payload: data.payload,
              read: false,
            };
            addNotification(notif);
            showToast(notif);

            // Invalidate relevant tRPC queries for live UI updates
            if (data.type === 'comment-created' || data.type === 'comment-deleted') {
              if (data.payload.taskId && data.payload.sprintId) {
                utils.comments.getByTask.invalidate({
                  taskId: data.payload.taskId,
                  sprintId: data.payload.sprintId,
                });
              }
              if (data.payload.sprintId) {
                utils.comments.getCountsBySprint.invalidate({ sprintId: data.payload.sprintId });
              }
              utils.comments.getRecent.invalidate();
            }
          }
        } catch {
          // Ignore malformed events
        }
      });

      es.onerror = () => {
        // EventSource auto-reconnects — notifications are best-effort
        // No action needed; the browser handles reconnection
      };
    } catch {
      // SSE not available — notifications won't work but app continues
    }

    return () => {
      mountedRef.current = false;
      if (esRef.current) {
        esRef.current.close();
        esRef.current = null;
      }
    };
  }, [addNotification, showToast, utils]);

  return {
    notifications,
    unreadCount,
    markAllRead,
    clearAll,
  };
}
