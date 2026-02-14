/**
 * useRealtimeNotifications — Listen for WebSocket notification events
 *
 * Connects to the existing /ws endpoint and listens for `notification` messages.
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
  const wsRef = useRef<WebSocket | null>(null);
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

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    // CRITICAL: Use /api/ws — Manus proxy only forwards /api/* to Node.js server
    const wsUrl = `${protocol}//${window.location.host}/api/ws`;

    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onmessage = (event) => {
        if (!mountedRef.current) return;
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'notification' && msg.data) {
            const notif: RealtimeNotification = {
              id: `${msg.data.type}-${msg.data.payload.timestamp}-${Math.random().toString(36).slice(2, 8)}`,
              type: msg.data.type,
              payload: msg.data.payload,
              read: false,
            };
            addNotification(notif);
            showToast(notif);

            // Invalidate relevant tRPC queries for live UI updates
            if (msg.data.type === 'comment-created' || msg.data.type === 'comment-deleted') {
              if (msg.data.payload.taskId && msg.data.payload.sprintId) {
                utils.comments.getByTask.invalidate({
                  taskId: msg.data.payload.taskId,
                  sprintId: msg.data.payload.sprintId,
                });
              }
              if (msg.data.payload.sprintId) {
                utils.comments.getCountsBySprint.invalidate({ sprintId: msg.data.payload.sprintId });
              }
              utils.comments.getRecent.invalidate();
            }
          }
        } catch {
          // Ignore non-notification messages (e.g., agent-health)
        }
      };

      ws.onerror = () => {
        // Silent — notifications are best-effort
      };

      ws.onclose = () => {
        wsRef.current = null;
      };
    } catch {
      // WebSocket not available — notifications won't work but app continues
    }

    return () => {
      mountedRef.current = false;
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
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
