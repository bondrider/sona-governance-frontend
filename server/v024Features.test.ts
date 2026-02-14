/**
 * V0.2.4 ALPHA — Feature Tests
 *
 * Tests for:
 * 1. Notification persistence in database (ST4-T8)
 * 2. GitHub commit sync with changelog (ST4-T7)
 * 3. Tech Stack detail modals + Product Intelligence Engine
 * 4. WebSocket connection status indicator
 * 5. Hamburger menu as default navigation
 */

import { describe, it, expect } from "vitest";
import * as fs from "fs";
import * as path from "path";

const ROOT = path.resolve(import.meta.dirname, "..");

describe("V0.2.4 — Notification Persistence, GitHub Changelog, Tech Stack Enhancement", () => {
  // ═══════════════════════════════════════════════════════
  // Feature 1: Notification Persistence in Database
  // ═══════════════════════════════════════════════════════
  describe("Feature 1: Notification Persistence (ST4-T8)", () => {
    it("notifications table exists in drizzle schema with correct fields", () => {
      const content = fs.readFileSync(path.join(ROOT, "drizzle/schema.ts"), "utf-8");
      expect(content).toContain("notifications");
      expect(content).toContain('"type"');
      expect(content).toContain("isRead");
      expect(content).toContain("userId");
    });

    it("db.ts has notification helper functions", () => {
      const content = fs.readFileSync(path.join(ROOT, "server/db.ts"), "utf-8");
      expect(content).toContain("createNotification");
      expect(content).toContain("createBroadcastNotification");
      expect(content).toContain("getNotifications");
      expect(content).toContain("getUnreadNotificationCount");
      expect(content).toContain("markNotificationRead");
      expect(content).toContain("markAllNotificationsRead");
    });

    it("routers.ts has notifications router with list, unreadCount, markRead, markAllRead", () => {
      const content = fs.readFileSync(path.join(ROOT, "server/routers.ts"), "utf-8");
      expect(content).toContain("notifications: router");
      // Check the actual endpoint names used in the router
      const notifSection = content.indexOf("notifications: router");
      const nextSection = content.indexOf("// ═══", notifSection + 50);
      const notifCode = content.slice(notifSection, nextSection);
      expect(notifCode).toContain("list:");
      expect(notifCode).toContain("unreadCount:");
      expect(notifCode).toContain("markRead:");
      expect(notifCode).toContain("markAllRead:");
    });

    it("comment-created broadcast also persists to DB via createBroadcastNotification", () => {
      const content = fs.readFileSync(path.join(ROOT, "server/routers.ts"), "utf-8");
      const createSection = content.indexOf("create: protectedProcedure");
      const deleteSection = content.indexOf("delete: protectedProcedure", createSection);
      const createCode = content.slice(createSection, deleteSection);
      expect(createCode).toContain("createBroadcastNotification");
    });

    it("task-status-changed broadcast also persists to DB via createBroadcastNotification", () => {
      const content = fs.readFileSync(path.join(ROOT, "server/routers.ts"), "utf-8");
      const taskStatusSection = content.indexOf("taskStatus: router");
      const nextSection = content.indexOf("// ═══", taskStatusSection + 50);
      const taskStatusCode = content.slice(taskStatusSection, nextSection);
      expect(taskStatusCode).toContain("createBroadcastNotification");
    });

    it("comment-deleted broadcast also persists to DB", () => {
      const content = fs.readFileSync(path.join(ROOT, "server/routers.ts"), "utf-8");
      // Find the delete section specifically
      const deleteSection = content.indexOf("delete: protectedProcedure");
      const endSection = content.indexOf("notifications: router");
      const deleteCode = content.slice(deleteSection, endSection);
      expect(deleteCode).toContain("createBroadcastNotification");
      expect(deleteCode).toContain("comment-deleted");
    });

    it("NotificationBell loads persistent notifications from DB via tRPC", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/components/NotificationBell.tsx"),
        "utf-8"
      );
      expect(content).toContain("trpc.notifications.list.useQuery");
      expect(content).toContain("trpc.notifications.unreadCount.useQuery");
    });

    it("NotificationBell has markAllRead mutation via tRPC", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/components/NotificationBell.tsx"),
        "utf-8"
      );
      expect(content).toContain("trpc.notifications.markAllRead.useMutation");
    });
  });

  // ═══════════════════════════════════════════════════════
  // Feature 2: GitHub Commit Sync with Changelog
  // ═══════════════════════════════════════════════════════
  describe("Feature 2: GitHub Changelog Sync (ST4-T7)", () => {
    it("githubIntegration.ts has changelog generation functions", () => {
      const content = fs.readFileSync(path.join(ROOT, "server/githubIntegration.ts"), "utf-8");
      expect(content).toContain("generateChangelog");
      expect(content).toContain("getFullChangelog");
    });

    it("githubIntegration.ts has tag/release fetching functions", () => {
      const content = fs.readFileSync(path.join(ROOT, "server/githubIntegration.ts"), "utf-8");
      expect(content).toContain("getTags");
      expect(content).toContain("getReleases");
    });

    it("routers.ts has github.changelog endpoint", () => {
      const content = fs.readFileSync(path.join(ROOT, "server/routers.ts"), "utf-8");
      const githubSection = content.indexOf("github: router");
      const nextSection = content.indexOf("// ═══", githubSection + 50);
      const githubCode = content.slice(githubSection, nextSection);
      expect(githubCode).toContain("changelog");
    });
  });

  // ═══════════════════════════════════════════════════════
  // Feature 3: Tech Stack Detail Modals
  // ═══════════════════════════════════════════════════════
  describe("Feature 3: Tech Stack Detail Modals", () => {
    it("techDetailDescriptions.ts exists with TechDetailDescription interface", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/lib/techDetailDescriptions.ts"),
        "utf-8"
      );
      expect(content).toContain("TechDetailDescription");
      expect(content).toContain("nonTechExplanation");
      expect(content).toContain("techExplanation");
      expect(content).toContain("purpose");
      expect(content).toContain("costInfo");
      expect(content).toContain("limitations");
      expect(content).toContain("ifStopped");
      expect(content).toContain("alternatives");
    });

    it("techDetailDescriptions.ts has getTechDetail function", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/lib/techDetailDescriptions.ts"),
        "utf-8"
      );
      expect(content).toContain("export function getTechDetail");
    });

    it("techDetailDescriptions.ts has findSimilarTech function", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/lib/techDetailDescriptions.ts"),
        "utf-8"
      );
      expect(content).toContain("export function findSimilarTech");
    });

    it("TechStack.tsx has TechDetailModal component", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/pages/TechStack.tsx"),
        "utf-8"
      );
      expect(content).toContain("TechDetailModal");
      expect(content).toContain("Non-Technical");
      expect(content).toContain("Technical");
    });

    it("TechStack.tsx has ProductSuggestionEngine component", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/pages/TechStack.tsx"),
        "utf-8"
      );
      expect(content).toContain("ProductSuggestionEngine");
      expect(content).toContain("Product Intelligence Engine");
      expect(content).toContain("Add / Check Product");
    });

    it("TechItemCard uses Dialog for items with details", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/pages/TechStack.tsx"),
        "utf-8"
      );
      expect(content).toContain("<Dialog>");
      expect(content).toContain("<DialogTrigger");
      expect(content).toContain("getTechDetail");
    });

    it("detail modal shows cost, limitations, alternatives, ifStopped sections", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/pages/TechStack.tsx"),
        "utf-8"
      );
      expect(content).toContain("detail.costInfo");
      expect(content).toContain("detail.limitations");
      expect(content).toContain("detail.alternatives");
      expect(content).toContain("detail.ifStopped");
    });

    it("detail modal has setup instructions section", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/pages/TechStack.tsx"),
        "utf-8"
      );
      expect(content).toContain("detail.setupInstructions");
      expect(content).toContain("Setup Instructions");
    });
  });

  // ═══════════════════════════════════════════════════════
  // Feature 4: WebSocket Connection Status Indicator
  // ═══════════════════════════════════════════════════════
  describe("Feature 4: WebSocket Status Indicator", () => {
    it("WsStatusIndicator component exists", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/components/WsStatusIndicator.tsx"),
        "utf-8"
      );
      expect(content).toContain("export function WsStatusIndicator");
    });

    it("shows connected, disconnected, and reconnecting states", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/components/WsStatusIndicator.tsx"),
        "utf-8"
      );
      expect(content).toContain("connected");
      expect(content).toContain("disconnected");
      expect(content).toContain("reconnecting");
    });

    it("uses visual indicators (emerald/red/amber for status colors)", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/components/WsStatusIndicator.tsx"),
        "utf-8"
      );
      expect(content).toContain("emerald");
      expect(content).toContain("red");
      expect(content).toContain("amber");
    });

    it("is integrated into AppLayout header", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/components/AppLayout.tsx"),
        "utf-8"
      );
      expect(content).toContain("WsStatusIndicator");
      expect(content).toContain("<WsStatusIndicator");
    });
  });

  // ═══════════════════════════════════════════════════════
  // Feature 5: Hamburger Menu as Default
  // ═══════════════════════════════════════════════════════
  describe("Feature 5: Hamburger Menu as Default", () => {
    it("AppLayout has hamburger menu state (mobileMenuOpen)", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/components/AppLayout.tsx"),
        "utf-8"
      );
      expect(content).toContain("mobileMenuOpen");
      expect(content).toContain("setMobileMenuOpen");
      expect(content).toContain("Menu");
    });

    it("AppLayout renders all NAV_ITEMS in the dropdown menu", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/components/AppLayout.tsx"),
        "utf-8"
      );
      expect(content).toContain("NAV_ITEMS.map");
      expect(content).toContain("mobileMenuOpen");
    });
  });

  // ═══════════════════════════════════════════════════════
  // Integration: Version Badge
  // ═══════════════════════════════════════════════════════
  describe("Integration: Version & Changelog", () => {
    it("VersionChangelog has V0.2.4 entry", () => {
      const content = fs.readFileSync(
        path.join(ROOT, "client/src/components/VersionChangelog.tsx"),
        "utf-8"
      );
      expect(content).toContain("V0.2.4");
    });
  });
});
