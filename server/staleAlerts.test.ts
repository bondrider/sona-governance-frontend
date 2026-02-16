/**
 * Vitest tests for Stale Bucket List Alerts & Auto-Escalation (ST4-T6)
 */
import { describe, it, expect } from "vitest";
import {
  getEscalationLevel,
  getStaleAlertConfig,
  updateStaleAlertConfig,
  type StaleAlertConfig,
} from "./staleAlerts";

describe("staleAlerts — ST4-T6", () => {
  // ── Configuration ──
  describe("getStaleAlertConfig", () => {
    it("returns default configuration", () => {
      const config = getStaleAlertConfig();
      expect(config.stalenessThresholdDays).toBe(30);
      expect(config.squadLeadEscalationDays).toBe(45);
      expect(config.productOwnerEscalationDays).toBe(60);
      expect(config.autoEscalationEnabled).toBe(true);
      expect(config.excludedStatuses).toContain("rejected");
      expect(config.excludedStatuses).toContain("promoted");
      expect(config.excludedStatuses).toContain("completed");
    });

    it("returns a copy (not a reference)", () => {
      const config1 = getStaleAlertConfig();
      const config2 = getStaleAlertConfig();
      config1.stalenessThresholdDays = 999;
      expect(config2.stalenessThresholdDays).toBe(30);
    });
  });

  describe("updateStaleAlertConfig", () => {
    it("updates partial config and returns full config", () => {
      const updated = updateStaleAlertConfig({ stalenessThresholdDays: 15 });
      expect(updated.stalenessThresholdDays).toBe(15);
      expect(updated.squadLeadEscalationDays).toBe(45); // unchanged
      // Reset
      updateStaleAlertConfig({ stalenessThresholdDays: 30 });
    });

    it("can disable auto-escalation", () => {
      const updated = updateStaleAlertConfig({ autoEscalationEnabled: false });
      expect(updated.autoEscalationEnabled).toBe(false);
      // Reset
      updateStaleAlertConfig({ autoEscalationEnabled: true });
    });

    it("can update excluded statuses", () => {
      const updated = updateStaleAlertConfig({ excludedStatuses: ["rejected", "promoted", "completed", "deferred"] });
      expect(updated.excludedStatuses).toHaveLength(4);
      expect(updated.excludedStatuses).toContain("deferred");
      // Reset
      updateStaleAlertConfig({ excludedStatuses: ["rejected", "promoted", "completed"] });
    });
  });

  // ── Escalation Level Detection ──
  describe("getEscalationLevel", () => {
    const defaultConfig: StaleAlertConfig = {
      stalenessThresholdDays: 30,
      squadLeadEscalationDays: 45,
      productOwnerEscalationDays: 60,
      autoEscalationEnabled: true,
      excludedStatuses: ["rejected", "promoted", "completed"],
    };

    it("returns 'none' for items under threshold", () => {
      expect(getEscalationLevel(0, defaultConfig)).toBe("none");
      expect(getEscalationLevel(15, defaultConfig)).toBe("none");
      expect(getEscalationLevel(29, defaultConfig)).toBe("none");
    });

    it("returns 'owner' for items at staleness threshold", () => {
      expect(getEscalationLevel(30, defaultConfig)).toBe("owner");
      expect(getEscalationLevel(35, defaultConfig)).toBe("owner");
      expect(getEscalationLevel(44, defaultConfig)).toBe("owner");
    });

    it("returns 'squad-lead' for items at squad lead threshold", () => {
      expect(getEscalationLevel(45, defaultConfig)).toBe("squad-lead");
      expect(getEscalationLevel(50, defaultConfig)).toBe("squad-lead");
      expect(getEscalationLevel(59, defaultConfig)).toBe("squad-lead");
    });

    it("returns 'product-owner' for items at product owner threshold", () => {
      expect(getEscalationLevel(60, defaultConfig)).toBe("product-owner");
      expect(getEscalationLevel(90, defaultConfig)).toBe("product-owner");
      expect(getEscalationLevel(365, defaultConfig)).toBe("product-owner");
    });

    it("works with custom thresholds", () => {
      const customConfig: StaleAlertConfig = {
        ...defaultConfig,
        stalenessThresholdDays: 7,
        squadLeadEscalationDays: 14,
        productOwnerEscalationDays: 21,
      };
      expect(getEscalationLevel(6, customConfig)).toBe("none");
      expect(getEscalationLevel(7, customConfig)).toBe("owner");
      expect(getEscalationLevel(14, customConfig)).toBe("squad-lead");
      expect(getEscalationLevel(21, customConfig)).toBe("product-owner");
    });
  });

  // ── Module Exports ──
  describe("module exports", () => {
    it("exports scanStaleItems function", async () => {
      const mod = await import("./staleAlerts");
      expect(typeof mod.scanStaleItems).toBe("function");
    });

    it("exports runAutoEscalation function", async () => {
      const mod = await import("./staleAlerts");
      expect(typeof mod.runAutoEscalation).toBe("function");
    });

    it("exports getStaleSummary function", async () => {
      const mod = await import("./staleAlerts");
      expect(typeof mod.getStaleSummary).toBe("function");
    });

    it("exports getStaleAlertConfig function", async () => {
      const mod = await import("./staleAlerts");
      expect(typeof mod.getStaleAlertConfig).toBe("function");
    });

    it("exports updateStaleAlertConfig function", async () => {
      const mod = await import("./staleAlerts");
      expect(typeof mod.updateStaleAlertConfig).toBe("function");
    });
  });

  // ── StaleAlertConfig type contract ──
  describe("StaleAlertConfig type contract", () => {
    it("has all required fields", () => {
      const config = getStaleAlertConfig();
      expect(config).toHaveProperty("stalenessThresholdDays");
      expect(config).toHaveProperty("squadLeadEscalationDays");
      expect(config).toHaveProperty("productOwnerEscalationDays");
      expect(config).toHaveProperty("autoEscalationEnabled");
      expect(config).toHaveProperty("excludedStatuses");
    });

    it("thresholds are in ascending order", () => {
      const config = getStaleAlertConfig();
      expect(config.stalenessThresholdDays).toBeLessThan(config.squadLeadEscalationDays);
      expect(config.squadLeadEscalationDays).toBeLessThan(config.productOwnerEscalationDays);
    });
  });

  // ── tRPC endpoint existence ──
  describe("tRPC staleAlerts router", () => {
    it("staleAlerts endpoints are registered in routers.ts", async () => {
      const routerSource = await import("fs").then(fs =>
        fs.readFileSync("server/routers.ts", "utf-8")
      );
      expect(routerSource).toContain("staleAlerts: router({");
      expect(routerSource).toContain("scan: protectedProcedure");
      expect(routerSource).toContain("escalate: protectedProcedure");
      expect(routerSource).toContain("summary: publicProcedure");
      expect(routerSource).toContain("getConfig: protectedProcedure");
      expect(routerSource).toContain("configure: protectedProcedure");
    });
  });

  // ── DailyCron integration ──
  describe("dailyCron integration", () => {
    it("dailyCron imports runAutoEscalation", async () => {
      const cronSource = await import("fs").then(fs =>
        fs.readFileSync("server/dailyCron.ts", "utf-8")
      );
      expect(cronSource).toContain('import { runAutoEscalation } from "./staleAlerts"');
      expect(cronSource).toContain("runAutoEscalation()");
    });
  });

  // ── Escalation boundary tests ──
  describe("escalation boundary precision", () => {
    const config: StaleAlertConfig = {
      stalenessThresholdDays: 30,
      squadLeadEscalationDays: 45,
      productOwnerEscalationDays: 60,
      autoEscalationEnabled: true,
      excludedStatuses: [],
    };

    it("day 29 is none, day 30 is owner", () => {
      expect(getEscalationLevel(29, config)).toBe("none");
      expect(getEscalationLevel(30, config)).toBe("owner");
    });

    it("day 44 is owner, day 45 is squad-lead", () => {
      expect(getEscalationLevel(44, config)).toBe("owner");
      expect(getEscalationLevel(45, config)).toBe("squad-lead");
    });

    it("day 59 is squad-lead, day 60 is product-owner", () => {
      expect(getEscalationLevel(59, config)).toBe("squad-lead");
      expect(getEscalationLevel(60, config)).toBe("product-owner");
    });
  });
});
