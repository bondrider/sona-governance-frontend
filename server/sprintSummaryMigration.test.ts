/**
 * ST1-T48: Audit getSprintSummary → buildStructuredContext migration
 * 
 * Ensures:
 * 1. getSprintSummary() is still functional (no removal regression)
 * 2. buildStructuredContext() wraps getSprintSummary correctly
 * 3. All critical LLM endpoints use dynamic context (not static SPRINT_SUMMARY)
 * 4. Cache invalidation works
 */
import { describe, it, expect } from "vitest";
import * as fs from "fs";
import * as path from "path";

const ROUTERS_PATH = path.join(__dirname, "routers.ts");
const PROMPT_EVO_PATH = path.join(__dirname, "promptEvolution.ts");

describe("ST1-T48: getSprintSummary Migration Audit", () => {
  const routersContent = fs.readFileSync(ROUTERS_PATH, "utf-8");
  const promptEvoContent = fs.readFileSync(PROMPT_EVO_PATH, "utf-8");

  it("getSprintSummary function still exists and is async", () => {
    expect(routersContent).toContain("async function getSprintSummary(): Promise<string>");
  });

  it("getSprintSummary has a TTL cache mechanism", () => {
    expect(routersContent).toContain("SUMMARY_CACHE_MS");
    expect(routersContent).toContain("_cachedSummary");
    expect(routersContent).toContain("_summaryTimestamp");
  });

  it("getSprintSummary uses dynamic DB data (getFullSprintData)", () => {
    expect(routersContent).toContain("getFullSprintData()");
    // Must also include documents
    expect(routersContent).toContain("getDocuments('active')");
  });

  it("getSprintSummary has a fallback for DB unavailability", () => {
    // Must have try/catch with fallback
    const fnMatch = routersContent.match(
      /async function getSprintSummary[\s\S]*?^}/m
    );
    expect(fnMatch).toBeTruthy();
    expect(fnMatch![0]).toContain("catch");
  });

  it("buildStructuredContext exists in promptEvolution.ts", () => {
    expect(promptEvoContent).toContain("export async function buildStructuredContext");
  });

  it("buildStructuredContext enriches context with prompt evolution state", () => {
    expect(promptEvoContent).toContain("PROMPT EVOLUTION STATE");
    expect(promptEvoContent).toContain("AVOID PATTERNS");
  });

  it("critical AI endpoints use await getSprintSummary() not static SPRINT_SUMMARY", () => {
    // Count dynamic calls
    const dynamicCalls = (routersContent.match(/await getSprintSummary\(\)/g) || []).length;
    // Count static references (should only be in the const declaration)
    const staticRefs = (routersContent.match(/\bSPRINT_SUMMARY\b/g) || []).length;
    
    // Dynamic calls should vastly outnumber static references
    expect(dynamicCalls).toBeGreaterThanOrEqual(10);
    // Static SPRINT_SUMMARY should only appear in its declaration (1-2 refs)
    expect(staticRefs).toBeLessThanOrEqual(3);
  });

  it("prompt evolution endpoints use buildStructuredContext wrapper", () => {
    const bscCalls = (routersContent.match(/buildStructuredContext/g) || []).length;
    expect(bscCalls).toBeGreaterThanOrEqual(4); // import + 3+ usages
  });

  it("cache invalidation is triggered on sprint/task mutations", () => {
    // Cache invalidation should reset _cachedSummary
    const invalidationPattern = /_cachedSummary\s*=\s*null|_summaryTimestamp\s*=\s*0/;
    expect(routersContent).toMatch(invalidationPattern);
  });

  it("no endpoint uses hardcoded sprint data instead of getSprintSummary", () => {
    // Ensure no inline hardcoded sprint lists in LLM prompts
    const hardcodedPatterns = [
      /S1 Intent Engine.*S2 VORA Foundation/,
      /20 sprints.*38\+ agents.*NexusAgent.*VORAEngine/,
    ];
    
    // The static fallback const is allowed, but no other hardcoded sprint lists
    const lines = routersContent.split('\n');
    const staticConstLine = lines.findIndex(l => l.includes('const SPRINT_SUMMARY'));
    
    // Check that hardcoded patterns only appear near the static const
    for (const pattern of hardcodedPatterns) {
      const matches = [...routersContent.matchAll(new RegExp(pattern.source, 'g'))];
      for (const match of matches) {
        const matchLine = routersContent.substring(0, match.index).split('\n').length;
        // Allow matches within 10 lines of the static const or within getSprintSummary function
        const isNearStatic = Math.abs(matchLine - staticConstLine) < 15;
        const isInFunction = matchLine < staticConstLine; // getSprintSummary is above
        expect(isNearStatic || isInFunction).toBe(true);
      }
    }
  });

  it("getSprintSummary includes product line information", () => {
    expect(routersContent).toContain("productLine");
    expect(routersContent).toContain("sonamusic");
    expect(routersContent).toContain("quantum-tracker");
  });

  it("getSprintSummary includes horizon breakdown", () => {
    expect(routersContent).toContain("stabilization");
    expect(routersContent).toContain("consolidation");
    expect(routersContent).toContain("evolution");
  });
});
