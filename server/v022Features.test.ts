/**
 * V0.2.2 ALPHA — Feature Tests
 *
 * Tests for:
 * 1. WebSocket real-time notifications (broadcastNotification)
 * 2. /activity dashboard page
 * 3. NotificationBell component
 * 4. useRealtimeNotifications hook
 * 5. Integration of notifications into routers.ts
 */

import { describe, it, expect } from "vitest";
import * as fs from "fs";
import * as path from "path";

const ROOT = path.resolve(import.meta.dirname, "..");

describe("V0.2.2 — Real-time Notifications & Activity Dashboard", () => {
  // ═══════════════════════════════════════════════════════
  // Feature 1: WebSocket Real-time Notifications
  // ═══════════════════════════════════════════════════════
  describe("Feature 1: WebSocket Notification Broadcasting", () => {
    it("wsServer.ts exports broadcastNotification function", () => {
      const content = fs.readFileSync(path.join(ROOT, "server/wsServer.ts"), "utf-8");
      expect(content).toContain("export function broadcastNotification");
      expect(content).toContain("WsNotification");
    });

    it("wsServer.ts defines WsNotification interface with correct types", () => {
      const content = fs.readFileSync(path.join(ROOT, "server/wsServer.ts"), "utf-8");
      expect(content).toContain("'comment-created'");
      expect(content).toContain("'comment-deleted'");
      expect(content).toContain("'task-status-changed'");
      // V0.2.46: WsNotification payload now uses generic Record<string, unknown> with optional timestamp
      expect(content).toContain("timestamp");
      expect(content).toContain("payload: Record<string, unknown>");
    });

    it("broadcastNotification sends JSON with type 'notification'", () => {
      const content = fs.readFileSync(path.join(ROOT, "server/wsServer.ts"), "utf-8");
      expect(content).toContain("type: 'notification'");
      expect(content).toContain("JSON.stringify");
    });

    it("routers.ts imports broadcastNotification from sseServer", () => {
      const content = fs.readFileSync(path.join(ROOT, "server/routers.ts"), "utf-8");
      expect(content).toContain("import { broadcastNotification } from \"./sseServer\"");
    });

    it("comments.create mutation broadcasts notification", () => {
      const content = fs.readFileSync(path.join(ROOT, "server/routers.ts"), "utf-8");
      // Find the comments.create section and verify broadcastNotification is called
      const createSection = content.indexOf("create: protectedProcedure");
      const deleteSection = content.indexOf("delete: protectedProcedure", createSection);
      const createCode = content.slice(createSection, deleteSection);
      expect(createCode).toContain("broadcastNotification");
      expect(createCode).toContain("'comment-created'");
    });

    it("comments.delete mutation broadcasts notification", () => {
      const content = fs.readFileSync(path.join(ROOT, "server/routers.ts"), "utf-8");
      // Find the comments router section specifically
      const commentsSection = content.indexOf("comments: router");
      const notificationsSection = content.indexOf("notifications: router", commentsSection);
      const commentsCode = content.slice(commentsSection, notificationsSection);
      expect(commentsCode).toContain("broadcastNotification");
      expect(commentsCode).toContain("comment-deleted");
    });

    it("taskStatus.update mutation broadcasts notification", () => {
      const content = fs.readFileSync(path.join(ROOT, "server/routers.ts"), "utf-8");
      const taskStatusSection = content.indexOf("taskStatus: router");
      const nextSection = content.indexOf("// ═══", taskStatusSection + 50);
      const taskStatusCode = content.slice(taskStatusSection, nextSection);
      expect(taskStatusCode).toContain("broadcastNotification");
      expect(taskStatusCode).toContain("'task-status-changed'");
    });
  });

  // ═══════════════════════════════════════════════════════
  // Feature 2: useRealtimeNotifications Hook
  // ═══════════════════════════════════════════════════════
  describe("Feature 2: useRealtimeNotifications Hook", () => {
    it("hook file exists with correct exports", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/hooks/useRealtimeNotifications.ts"),
        "utf-8"
      );
      expect(content).toContain("export function useRealtimeNotifications");
      expect(content).toContain("export interface RealtimeNotification");
    });

    it("hook listens for 'notification' type SSE events", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/hooks/useRealtimeNotifications.ts"),
        "utf-8"
      );
      // V0.2.10: migrated from WebSocket to SSE — uses addEventListener("notification", ...)
      expect(content).toContain("addEventListener");
      expect(content).toContain("notification");
    });

    it("hook shows toast notifications via sonner", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/hooks/useRealtimeNotifications.ts"),
        "utf-8"
      );
      expect(content).toContain("import { toast }");
      expect(content).toContain("toast.info");
    });

    it("hook invalidates tRPC queries on notification", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/hooks/useRealtimeNotifications.ts"),
        "utf-8"
      );
      expect(content).toContain("utils.comments.getByTask.invalidate");
      expect(content).toContain("utils.comments.getCountsBySprint.invalidate");
      expect(content).toContain("utils.comments.getRecent.invalidate");
    });

    it("hook returns notifications, unreadCount, markAllRead, clearAll", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/hooks/useRealtimeNotifications.ts"),
        "utf-8"
      );
      expect(content).toContain("notifications,");
      expect(content).toContain("unreadCount,");
      expect(content).toContain("markAllRead,");
      expect(content).toContain("clearAll,");
    });

    it("hook limits notification history to MAX_HISTORY", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/hooks/useRealtimeNotifications.ts"),
        "utf-8"
      );
      expect(content).toContain("MAX_HISTORY");
      expect(content).toContain(".slice(0, MAX_HISTORY)");
    });
  });

  // ═══════════════════════════════════════════════════════
  // Feature 3: NotificationBell Component
  // ═══════════════════════════════════════════════════════
  describe("Feature 3: NotificationBell Component", () => {
    it("component file exists", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/components/NotificationBell.tsx"),
        "utf-8"
      );
      expect(content).toContain("export function NotificationBell");
    });

    it("uses useRealtimeNotifications hook", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/components/NotificationBell.tsx"),
        "utf-8"
      );
      expect(content).toContain("useRealtimeNotifications");
    });

    it("shows unread count badge", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/components/NotificationBell.tsx"),
        "utf-8"
      );
      expect(content).toContain("totalUnread");
      expect(content).toMatch(/totalUnread > 0/);
    });

    it("has dropdown with notification list", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/components/NotificationBell.tsx"),
        "utf-8"
      );
      expect(content).toContain("mergedNotifications.map");
      expect(content).toContain("isOpen");
    });

    it("has markAllRead and clearAll functionality", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/components/NotificationBell.tsx"),
        "utf-8"
      );
      expect(content).toContain("markAllRead");
      expect(content).toContain("clearLive");
      expect(content).toContain("Clear");
    });

    it("links to /activity page", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/components/NotificationBell.tsx"),
        "utf-8"
      );
      expect(content).toContain("/activity");
      expect(content).toContain("View all activity");
    });

    it("is integrated into AppLayout header", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/components/AppLayout.tsx"),
        "utf-8"
      );
      expect(content).toContain("NotificationBell");
      expect(content).toContain("<NotificationBell />");
    });
  });

  // ═══════════════════════════════════════════════════════
  // Feature 4: /activity Dashboard Page
  // ═══════════════════════════════════════════════════════
  describe("Feature 4: Activity Dashboard", () => {
    it("Activity.tsx page exists", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/pages/Activity.tsx"),
        "utf-8"
      );
      expect(content).toContain("export default function Activity");
    });

    it("aggregates comments.getRecent", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/pages/Activity.tsx"),
        "utf-8"
      );
      expect(content).toContain("trpc.comments.getRecent.useQuery");
    });

    it("aggregates dailyProgress.history", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/pages/Activity.tsx"),
        "utf-8"
      );
      expect(content).toContain("trpc.dailyProgress.history.useQuery");
    });

    it("integrates real-time notifications", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/pages/Activity.tsx"),
        "utf-8"
      );
      expect(content).toContain("useRealtimeNotifications");
    });

    it("has filter functionality (all, comment, progress, notification)", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/pages/Activity.tsx"),
        "utf-8"
      );
      expect(content).toContain("FilterType");
      expect(content).toContain("'all'");
      expect(content).toContain("'comment'");
      expect(content).toContain("'progress'");
      expect(content).toContain("'notification'");
    });

    it("groups events by date", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/pages/Activity.tsx"),
        "utf-8"
      );
      expect(content).toContain("groupedTimeline");
      expect(content).toContain("formatDate");
    });

    it("has KPI cards for comments, snapshots, live events, total", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/pages/Activity.tsx"),
        "utf-8"
      );
      expect(content).toContain("totalComments");
      expect(content).toContain("totalSnapshots");
      expect(content).toContain("totalNotifications");
      expect(content).toContain("timeline.length");
    });

    it("route is registered in App.tsx", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/App.tsx"),
        "utf-8"
      );
      expect(content).toContain('path={"/activity"}');
      expect(content).toContain("import Activity");
    });

    it("navigation link exists in AppLayout NAV_ITEMS", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/components/AppLayout.tsx"),
        "utf-8"
      );
      expect(content).toContain('href: "/activity"');
      expect(content).toContain('label: "Activity"');
    });

    it("has responsive design with mobile support", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/pages/Activity.tsx"),
        "utf-8"
      );
      // Grid responsive classes
      expect(content).toMatch(/grid-cols-2\s+md:grid-cols-4/);
    });
  });

  // ═══════════════════════════════════════════════════════
  // Integration: Version Badge Update
  // ═══════════════════════════════════════════════════════
  describe("Integration: Version Badge", () => {
    it("AppLayout imports TRACKER_VERSION for dynamic badge", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/components/AppLayout.tsx"),
        "utf-8"
      );
      // Version is now dynamic from shared/version.ts
      expect(content).toMatch(/TRACKER_VERSION|V0\.2\.\d+/);
    });
  });
});
