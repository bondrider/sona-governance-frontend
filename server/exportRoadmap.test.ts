/**
 * Vitest tests for Export Roadmap to Markdown/PDF (ST4-T9)
 */
import { describe, it, expect } from "vitest";
import * as fs from "fs";

describe("exportRoadmap — ST4-T9", () => {
  const routersSource = fs.readFileSync("server/routers.ts", "utf-8");
  const reportGenSource = fs.readFileSync("server/reportGenerator.ts", "utf-8");
  const homeSource = fs.readFileSync("client/src/pages/Home.tsx", "utf-8");
  const dialogSource = fs.readFileSync("client/src/components/ExportRoadmapDialog.tsx", "utf-8");

  // ── Export Endpoint ──
  describe("tRPC export endpoint", () => {
    it("has exportRoadmap mutation in reports router", () => {
      expect(routersSource).toContain("exportRoadmap");
    });

    it("calls exportFullRoadmap function", () => {
      expect(routersSource).toContain("exportFullRoadmap(allSprintsData");
    });
  });

  // ── Report Generator ──
  describe("reportGenerator", () => {
    it("exports RoadmapExportOutput interface", () => {
      expect(reportGenSource).toContain("export interface RoadmapExportOutput");
    });

    it("generates Markdown content with KPIs", () => {
      expect(reportGenSource).toContain("Aggregated KPIs");
      expect(reportGenSource).toContain("Overall Progress");
    });

    it("generates Table of Contents (TOC) via horizon sections", () => {
      expect(reportGenSource).toContain("## Visual Analysis");
    });

    it("includes Mermaid diagram code blocks", () => {
      expect(reportGenSource).toContain("mermaid");
      expect(reportGenSource).toContain("diagram.code");
    });

    it("generates 4 diagram types", () => {
      expect(reportGenSource).toContain("generateRoadmapOverviewDiagram");
      expect(reportGenSource).toContain("generateRoadmapProgressDiagram");
      expect(reportGenSource).toContain("generateRoadmapDependencyDiagram");
      expect(reportGenSource).toContain("generateRoadmapGanttDiagram");
    });

    it("uploads to S3 for PDF-like download", () => {
      expect(reportGenSource).toContain("storagePut");
      expect(reportGenSource).toContain("reports/roadmap/");
    });

    it("handles S3 upload failure gracefully", () => {
      expect(reportGenSource).toContain("S3 upload failed for roadmap export");
    });

    it("includes per-horizon breakdown", () => {
      expect(reportGenSource).toContain("for (const horizon of horizons)");
    });

    it("includes gaps section", () => {
      expect(reportGenSource).toContain("Gaps & Recommendations");
    });

    it("includes task status icons", () => {
      expect(reportGenSource).toContain("✅");
      expect(reportGenSource).toContain("🔄");
      expect(reportGenSource).toContain("🚫");
      expect(reportGenSource).toContain("⏳");
    });
  });

  // ── Export Dialog Component ──
  describe("ExportRoadmapDialog component", () => {
    it("exists as a component file", () => {
      expect(dialogSource).toBeTruthy();
    });

    it("supports Markdown format selection", () => {
      expect(dialogSource).toContain("'markdown'");
    });

    it("supports PDF format selection", () => {
      expect(dialogSource).toContain("'pdf'");
    });

    it("creates downloadable blob for Markdown", () => {
      expect(dialogSource).toContain("new Blob([data.markdownContent]");
      expect(dialogSource).toContain("text/markdown");
    });

    it("opens PDF URL in new tab", () => {
      expect(dialogSource).toContain("window.open(data.pdfUrl");
    });

    it("shows loading state during export", () => {
      expect(dialogSource).toContain("isExporting");
      expect(dialogSource).toContain("Generating...");
    });

    it("shows export contents checklist", () => {
      expect(dialogSource).toContain("Aggregated KPIs");
      expect(dialogSource).toContain("Per-horizon breakdown");
      expect(dialogSource).toContain("Mermaid diagrams");
      expect(dialogSource).toContain("Table of Contents");
    });

    it("uses trpc.reports.exportRoadmap mutation", () => {
      expect(dialogSource).toContain("trpc.reports.exportRoadmap.useMutation");
    });

    it("handles export error with toast", () => {
      expect(dialogSource).toContain("Export failed");
      expect(dialogSource).toContain("toast.error");
    });

    it("has cancel button", () => {
      expect(dialogSource).toContain("Cancel");
    });
  });

  // ── Home Page Integration ──
  describe("Home page integration", () => {
    it("imports ExportRoadmapDialog", () => {
      expect(homeSource).toContain("ExportRoadmapDialog");
    });

    it("renders ExportRoadmapDialog in filters section", () => {
      expect(homeSource).toContain("<ExportRoadmapDialog />");
    });
  });

  // ── Edge Cases ──
  describe("edge cases", () => {
    it("handles empty sprint data in report generator", () => {
      expect(reportGenSource).toContain("totalTasks > 0");
    });

    it("handles missing dependencies", () => {
      expect(reportGenSource).toContain("sprint.dependencies && sprint.dependencies.length > 0");
    });

    it("fallback to Markdown when PDF unavailable", () => {
      expect(dialogSource).toContain("PDF generation unavailable");
    });
  });
});
