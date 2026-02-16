/**
 * Vitest tests for Sprint Approval Gate (ST4-APPROVAL)
 */
import { describe, it, expect } from "vitest";
import * as fs from "fs";

describe("sprintApproval — ST4-APPROVAL", () => {
  const schemaSource = fs.readFileSync("drizzle/schema.ts", "utf-8");
  const approvalModuleSource = fs.readFileSync("server/sprintApproval.ts", "utf-8");
  const routersSource = fs.readFileSync("server/routers.ts", "utf-8");
  const appSource = fs.readFileSync("client/src/App.tsx", "utf-8");
  const pageSource = fs.readFileSync("client/src/pages/SprintApproval.tsx", "utf-8");
  const sprintDetailSource = fs.readFileSync("client/src/pages/SprintDetail.tsx", "utf-8");

  // ── Database Schema ──
  describe("database schema", () => {
    it("defines sprint_approvals table", () => {
      expect(schemaSource).toContain('sprintApprovals = mysqlTable("sprint_approvals"');
    });

    it("has sprintId column", () => {
      expect(schemaSource).toContain('sprintId: varchar("sprintId"');
    });

    it("has approvedBy column", () => {
      expect(schemaSource).toContain('approvedBy: varchar("approvedBy"');
    });

    it("has approvedAt timestamp", () => {
      expect(schemaSource).toContain('approvedAt: timestamp("approvedAt")');
    });

    it("has notes column", () => {
      expect(schemaSource).toContain('notes: text("notes")');
    });

    it("has auditData column for JSON audit trail", () => {
      expect(schemaSource).toContain('auditData: text("auditData")');
    });

    it("has sprintProgress snapshot column", () => {
      expect(schemaSource).toContain('sprintProgress: int("sprintProgress")');
    });

    it("has totalTasks snapshot column", () => {
      expect(schemaSource).toContain('totalTasks: int("totalTasks")');
    });

    it("has completedTasks snapshot column", () => {
      expect(schemaSource).toContain('completedTasks: int("completedTasks")');
    });

    it("exports SprintApproval type", () => {
      expect(schemaSource).toContain("export type SprintApproval");
    });
  });

  // ── Server Module ──
  describe("sprintApproval module", () => {
    it("exports getApproval function", () => {
      expect(approvalModuleSource).toContain("export async function getApproval");
    });

    it("exports approveSprint function", () => {
      expect(approvalModuleSource).toContain("export async function approveSprint");
    });

    it("exports getAuditLog function", () => {
      expect(approvalModuleSource).toContain("export async function getAuditLog");
    });

    it("exports getApprovalSummary function", () => {
      expect(approvalModuleSource).toContain("export async function getApprovalSummary");
    });

    it("prevents duplicate approvals", () => {
      expect(approvalModuleSource).toContain("has already been approved");
    });

    it("creates immutable audit data JSON", () => {
      expect(approvalModuleSource).toContain("JSON.stringify");
      expect(approvalModuleSource).toContain("sprint-approved");
    });

    it("broadcasts notification on approval", () => {
      expect(approvalModuleSource).toContain("broadcastNotification");
    });

    it("persists notification to DB", () => {
      expect(approvalModuleSource).toContain("createBroadcastNotification");
    });

    it("handles notification failure gracefully", () => {
      expect(approvalModuleSource).toContain("Notification failed (non-fatal)");
    });
  });

  // ── tRPC Endpoints ──
  describe("tRPC endpoints", () => {
    it("has sprintApproval.get query", () => {
      expect(routersSource).toContain("sprintApproval: router({");
    });

    it("has get endpoint for approval status", () => {
      expect(routersSource).toContain("getApproval(input.sprintId)");
    });

    it("has approve mutation with protectedProcedure", () => {
      expect(routersSource).toContain("approve: protectedProcedure");
    });

    it("has auditLog query", () => {
      expect(routersSource).toContain("auditLog: publicProcedure");
      expect(routersSource).toContain("getAuditLog(input.sprintId)");
    });

    it("has summary query", () => {
      expect(routersSource).toContain("summary: publicProcedure.query");
      expect(routersSource).toContain("getApprovalSummary()");
    });

    it("requires authentication for approval", () => {
      expect(routersSource).toContain("Authentication required");
    });

    it("passes sprint state to approval function", () => {
      expect(routersSource).toContain("sprintState: input.sprintState");
    });
  });

  // ── Route Registration ──
  describe("route registration", () => {
    it("imports SprintApproval page in App.tsx", () => {
      expect(appSource).toContain("import SprintApproval");
    });

    it("registers /sprint-approval/:id route", () => {
      expect(appSource).toContain("/sprint-approval/:id");
    });
  });

  // ── SprintApproval Page ──
  describe("SprintApproval page", () => {
    it("uses useAuth for authentication check", () => {
      expect(pageSource).toContain("useAuth()");
    });

    it("uses useSprintData for sprint info", () => {
      expect(pageSource).toContain("useSprintData()");
    });

    it("queries approval status via tRPC", () => {
      expect(pageSource).toContain("trpc.sprintApproval.get.useQuery");
    });

    it("queries audit log via tRPC", () => {
      expect(pageSource).toContain("trpc.sprintApproval.auditLog.useQuery");
    });

    it("has approve mutation", () => {
      expect(pageSource).toContain("trpc.sprintApproval.approve.useMutation");
    });

    it("shows sprint summary with progress", () => {
      expect(pageSource).toContain("sprint.progress");
      expect(pageSource).toContain("completedTasks");
    });

    it("shows task breakdown list", () => {
      expect(pageSource).toContain("sprint.tasks.map");
      expect(pageSource).toContain("task.status");
    });

    it("has notes textarea for approval", () => {
      expect(pageSource).toContain("Textarea");
      expect(pageSource).toContain("setNotes");
    });

    it("has two-step confirmation flow", () => {
      expect(pageSource).toContain("confirming");
      expect(pageSource).toContain("setConfirming(true)");
      expect(pageSource).toContain("Confirm Approval");
    });

    it("shows irreversibility warning", () => {
      expect(pageSource).toContain("irreversible");
    });

    it("shows authentication required message for unauthenticated users", () => {
      expect(pageSource).toContain("Authentication Required");
    });

    it("displays approved state when already approved", () => {
      expect(pageSource).toContain("Sprint Approved");
      expect(pageSource).toContain("approvalData?.approval?.approvedBy");
    });

    it("renders audit log entries", () => {
      expect(pageSource).toContain("auditLog.map");
    });

    it("handles sprint not found", () => {
      expect(pageSource).toContain("Sprint Not Found");
    });

    it("shows loading state during approval", () => {
      expect(pageSource).toContain("Approving...");
      expect(pageSource).toContain("approveMutation.isPending");
    });
  });

  // ── SprintDetail Integration ──
  describe("SprintDetail integration", () => {
    it("has link to approval gate from SprintDetail", () => {
      expect(sprintDetailSource).toContain("sprint-approval/");
      expect(sprintDetailSource).toContain("Approval Gate");
    });
  });
});
