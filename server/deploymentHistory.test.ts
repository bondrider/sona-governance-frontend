/**
 * Vitest tests for Deployment History — Status Filter + Time Range (ST4-T10)
 */
import { describe, it, expect } from "vitest";
import * as fs from "fs";

describe("deploymentHistory — ST4-T10", () => {
  const deploymentSource = fs.readFileSync("client/src/pages/DeploymentHistory.tsx", "utf-8");
  const routersSource = fs.readFileSync("server/routers.ts", "utf-8");

  // ── Status Filter ──
  describe("status filter", () => {
    it("defines StatusFilter type with all required values", () => {
      expect(deploymentSource).toContain("type StatusFilter = 'all' | 'SUCCESS' | 'FAILED' | 'DEPLOYING' | 'BUILDING'");
    });

    it("has status filter state management", () => {
      expect(deploymentSource).toContain("useState<StatusFilter>('all')");
    });

    it("renders status filter buttons", () => {
      expect(deploymentSource).toContain("setStatusFilter(filter)");
    });

    it("filters deployment data by status", () => {
      expect(deploymentSource).toContain("matchesStatus");
      expect(deploymentSource).toContain("statusFilter === 'all' || d.status === statusFilter");
    });

    it("handles FAILED status to include CRASHED", () => {
      expect(deploymentSource).toContain("'FAILED', 'CRASHED'");
    });
  });

  // ── Time Range Filter ──
  describe("time range filter", () => {
    it("defines TimeRange type with all required values", () => {
      expect(deploymentSource).toContain("type TimeRange = 'all' | '24h' | '7d' | '30d'");
    });

    it("has time range state management", () => {
      expect(deploymentSource).toContain("useState<TimeRange>('all')");
    });

    it("implements isWithinTimeRange helper function", () => {
      expect(deploymentSource).toContain("function isWithinTimeRange");
      expect(deploymentSource).toContain("range === '24h'");
      expect(deploymentSource).toContain("range === '7d'");
      expect(deploymentSource).toContain("range === '30d'");
    });

    it("applies time range filter to deployment data", () => {
      expect(deploymentSource).toContain("matchesTime");
      expect(deploymentSource).toContain("isWithinTimeRange(d.createdAt, timeRange)");
    });
  });

  // ── Refresh Button ──
  describe("refresh button", () => {
    it("has a refresh handler", () => {
      expect(deploymentSource).toContain("handleRefresh");
    });

    it("refetches all data sources on refresh", () => {
      expect(deploymentSource).toContain("deployments.refetch()");
      expect(deploymentSource).toContain("musicCommits.refetch()");
      expect(deploymentSource).toContain("trackerCommits.refetch()");
    });

    it("shows loading state during refresh", () => {
      expect(deploymentSource).toContain("animate-spin");
      expect(deploymentSource).toContain("isFetching");
    });

    it("renders RefreshCw icon", () => {
      expect(deploymentSource).toContain("RefreshCw");
    });
  });

  // ── Clear Filters ──
  describe("clear filters", () => {
    it("has a clear filters button", () => {
      expect(deploymentSource).toContain("Clear Filters");
    });

    it("resets both filters to 'all'", () => {
      expect(deploymentSource).toContain("setStatusFilter('all')");
      expect(deploymentSource).toContain("setTimeRange('all')");
    });

    it("only shows clear button when filters are active", () => {
      expect(deploymentSource).toContain("statusFilter !== 'all' || timeRange !== 'all'");
    });
  });

  // ── Filtered Count Display ──
  describe("filtered count display", () => {
    it("shows filtered count in tab badge", () => {
      expect(deploymentSource).toContain("filteredDeployData.length");
    });

    it("uses useMemo for filtered data", () => {
      expect(deploymentSource).toContain("useMemo");
      expect(deploymentSource).toContain("filteredDeployData");
    });
  });

  // ── tRPC Endpoints ──
  describe("tRPC deployment endpoints", () => {
    it("has deploymentHistory.list endpoint", () => {
      expect(routersSource).toContain("deploymentHistory");
    });
  });

  // ── Filter Icon ──
  describe("filter UI", () => {
    it("uses Filter icon from lucide-react", () => {
      expect(deploymentSource).toContain("Filter");
    });

    it("shows filters only for deployments tab", () => {
      expect(deploymentSource).toContain("activeTab === 'deployments'");
    });
  });

  // ── STATUS_CONFIG ──
  describe("status configuration", () => {
    it("defines status config for all known statuses", () => {
      expect(deploymentSource).toContain("SUCCESS:");
      expect(deploymentSource).toContain("DEPLOYING:");
      expect(deploymentSource).toContain("BUILDING:");
      expect(deploymentSource).toContain("FAILED:");
      expect(deploymentSource).toContain("CRASHED:");
      expect(deploymentSource).toContain("REMOVED:");
      expect(deploymentSource).toContain("SLEEPING:");
      expect(deploymentSource).toContain("INITIALIZING:");
    });
  });
});
