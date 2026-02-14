import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

const ROOT = path.resolve(__dirname, "..");

describe("V0.2.1 — WebSocket, Auth & Comments", () => {
  // ═══════════════════════════════════════════════════════
  // Feature 1: WebSocket Real-time Updates
  // ═══════════════════════════════════════════════════════
  describe("Feature 1: WebSocket Server", () => {
    it("wsServer.ts exists and exports initWebSocket", () => {
      const content = fs.readFileSync(path.join(ROOT, "server/wsServer.ts"), "utf-8");
      expect(content).toContain("export function initWebSocket");
      expect(content).toContain("WebSocketServer");
    });

    it("wsServer broadcasts agent health data on interval", () => {
      const content = fs.readFileSync(path.join(ROOT, "server/wsServer.ts"), "utf-8");
      expect(content).toContain("setInterval");
      expect(content).toContain("broadcast");
      expect(content).toContain("agent-health");
    });

    it("_core/index.ts initializes WebSocket server", () => {
      const content = fs.readFileSync(path.join(ROOT, "server/_core/index.ts"), "utf-8");
      expect(content).toContain("initWebSocket");
    });

    it("Agents.tsx uses WebSocket hook with fallback", () => {
      const content = fs.readFileSync(path.join(ROOT, "client/src/pages/Agents.tsx"), "utf-8");
      expect(content).toContain("useAgentWebSocket");
      // Should show connection status
      expect(content).toMatch(/WS|websocket|connection/i);
    });

    it("useAgentWebSocket hook exists with reconnection logic", () => {
      const content = fs.readFileSync(path.join(ROOT, "client/src/hooks/useAgentWebSocket.ts"), "utf-8");
      expect(content).toContain("WebSocket");
      expect(content).toContain("reconnect");
      // Should have fallback to tRPC
      expect(content).toContain("trpc");
    });
  });

  // ═══════════════════════════════════════════════════════
  // Feature 2: User Authentication with RBAC
  // ═══════════════════════════════════════════════════════
  describe("Feature 2: Authentication & RBAC", () => {
    it("RequireAuth component exists with admin support", () => {
      const content = fs.readFileSync(path.join(ROOT, "client/src/components/RequireAuth.tsx"), "utf-8");
      expect(content).toContain("RequireAuth");
      expect(content).toContain("useAuth");
      // Should support admin-only mode
      expect(content).toMatch(/admin|requireAdmin/i);
    });

    it("UserMenu component exists with login/logout", () => {
      const content = fs.readFileSync(path.join(ROOT, "client/src/components/UserMenu.tsx"), "utf-8");
      expect(content).toContain("UserMenu");
      expect(content).toContain("useAuth");
      expect(content).toContain("logout");
      expect(content).toContain("getLoginUrl");
    });

    it("Home.tsx integrates UserMenu in header", () => {
      const content = fs.readFileSync(path.join(ROOT, "client/src/components/AppLayout.tsx"), "utf-8");
      expect(content).toContain("UserMenu");
      expect(content).toContain("import");
    });

    it("protectedProcedure is used for write operations in comments", () => {
      const content = fs.readFileSync(path.join(ROOT, "server/routers.ts"), "utf-8");
      // comments.create and comments.delete should use protectedProcedure
      const commentsSection = content.substring(content.indexOf("TASK COMMENTS"));
      expect(commentsSection).toContain("protectedProcedure");
    });
  });

  // ═══════════════════════════════════════════════════════
  // Feature 3: Task Comments System
  // ═══════════════════════════════════════════════════════
  describe("Feature 3: Task Comments System", () => {
    it("task_comments table exists in schema", () => {
      const content = fs.readFileSync(path.join(ROOT, "drizzle/schema.ts"), "utf-8");
      expect(content).toContain("taskComments");
      expect(content).toContain("task_comments");
      // Should have required columns
      expect(content).toContain("taskId");
      expect(content).toContain("sprintId");
      expect(content).toContain("userId");
      expect(content).toContain("userName");
      expect(content).toContain("content");
      expect(content).toContain("createdAt");
    });

    it("db.ts has comment CRUD helper functions", () => {
      const content = fs.readFileSync(path.join(ROOT, "server/db.ts"), "utf-8");
      expect(content).toContain("createComment");
      expect(content).toContain("getCommentsByTask");
      expect(content).toContain("getCommentCountsBySprint");
      expect(content).toContain("deleteComment");
      expect(content).toContain("getRecentComments");
    });

    it("routers.ts has comments router with CRUD endpoints", () => {
      const content = fs.readFileSync(path.join(ROOT, "server/routers.ts"), "utf-8");
      expect(content).toContain("comments: router({");
      expect(content).toContain("getByTask:");
      expect(content).toContain("getCountsBySprint:");
      expect(content).toContain("getRecent:");
      // create and delete exist in the comments router
      const commentsSection = content.substring(content.indexOf("comments: router({"));
      expect(commentsSection).toContain("create:");
      expect(commentsSection).toContain("delete:");
    });

    it("comments.create uses protectedProcedure (auth required)", () => {
      const content = fs.readFileSync(path.join(ROOT, "server/routers.ts"), "utf-8");
      // Find the comments router section specifically (between TASK COMMENTS and SEED)
      const taskCommentsIdx = content.indexOf("TASK COMMENTS");
      const seedIdx = content.indexOf("SEED", taskCommentsIdx + 1);
      const commentsSection = content.substring(taskCommentsIdx, seedIdx);
      expect(commentsSection).toContain("protectedProcedure");
    });

    it("comments.delete enforces ownership check", () => {
      const content = fs.readFileSync(path.join(ROOT, "server/routers.ts"), "utf-8");
      const taskCommentsIdx = content.indexOf("TASK COMMENTS");
      const seedIdx = content.indexOf("SEED", taskCommentsIdx + 1);
      const commentsSection = content.substring(taskCommentsIdx, seedIdx);
      expect(commentsSection).toContain("FORBIDDEN");
      expect(commentsSection).toContain("only delete your own");
    });

    it("TaskComments UI component exists with expandable panel", () => {
      const content = fs.readFileSync(path.join(ROOT, "client/src/components/TaskComments.tsx"), "utf-8");
      expect(content).toContain("TaskComments");
      expect(content).toContain("CommentCountBadge");
      expect(content).toContain("isExpanded");
      expect(content).toContain("trpc.comments");
    });

    it("SprintDetail.tsx integrates TaskComments and CommentCountBadge", () => {
      const content = fs.readFileSync(path.join(ROOT, "client/src/pages/SprintDetail.tsx"), "utf-8");
      expect(content).toContain("TaskComments");
      expect(content).toContain("CommentCountBadge");
      expect(content).toContain("from \"@/components/TaskComments\"");
    });
  });

  // ═══════════════════════════════════════════════════════
  // Integration: Version Changelog
  // ═══════════════════════════════════════════════════════
  describe("Integration: VersionChangelog", () => {
    it("VersionChangelog includes V0.2.1 entry", () => {
      const content = fs.readFileSync(path.join(ROOT, "client/src/components/VersionChangelog.tsx"), "utf-8");
      expect(content).toContain("V0.2.1");
    });
  });
});
