import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

const ROOT = path.resolve(__dirname, "..");

describe("ST1-T42: Prompt-to-Manus Button on AI Insight Cards", () => {
  const panelContent = fs.readFileSync(
    path.join(ROOT, "client/src/components/AIInsightsPanel.tsx"),
    "utf-8"
  );

  it("AIInsightsPanel imports Copy and Check icons from lucide-react", () => {
    expect(panelContent).toContain("Copy");
    expect(panelContent).toContain("Check");
    expect(panelContent).toContain("lucide-react");
  });

  it("AIInsightsPanel imports toast from sonner", () => {
    expect(panelContent).toContain("import { toast } from \"sonner\"");
  });

  it("has copiedInsightId state for tracking which insight was copied", () => {
    expect(panelContent).toContain("copiedInsightId");
    expect(panelContent).toContain("setCopiedInsightId");
  });

  it("has copyInsightToManus callback function", () => {
    expect(panelContent).toContain("copyInsightToManus");
    expect(panelContent).toContain("navigator.clipboard.writeText");
  });

  it("generates a structured Manus prompt with insight details", () => {
    // The prompt template should include key fields
    expect(panelContent).toContain("Execute the following AEGIS-1 insight");
    expect(panelContent).toContain("insight.title");
    expect(panelContent).toContain("insight.category");
    expect(panelContent).toContain("insight.severity");
    expect(panelContent).toContain("insight.analysis");
    expect(panelContent).toContain("insight.recommendation");
    expect(panelContent).toContain("insight.scientificBasis");
  });

  it("renders a 'Prompt to Manus' button inside each expanded insight card", () => {
    expect(panelContent).toContain("Prompt to Manus");
    // Button should be inside CardContent (expanded section)
    const cardContentSection = panelContent.match(/CardContent.*?<\/CardContent>/s);
    expect(cardContentSection).toBeTruthy();
    expect(cardContentSection![0]).toContain("Prompt to Manus");
  });

  it("shows 'Copied!' feedback state after clicking", () => {
    expect(panelContent).toContain("Copied!");
    expect(panelContent).toContain("border-green-500/50");
    expect(panelContent).toContain("text-green-400");
  });

  it("shows toast notification on successful copy", () => {
    expect(panelContent).toContain("toast.success");
    expect(panelContent).toContain("Prompt copied to clipboard");
  });

  it("uses cyan accent color for the default button state", () => {
    expect(panelContent).toContain("border-cyan-500/30");
    expect(panelContent).toContain("text-cyan-400");
  });

  it("resets copied state after 2 seconds timeout", () => {
    expect(panelContent).toContain("setTimeout");
    expect(panelContent).toContain("setCopiedInsightId(null)");
    expect(panelContent).toContain("2000");
  });
});
