import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

const ROOT = path.resolve(__dirname, "..");

describe("ST1-T41: Tech Debt Instruction in AI Prompt Templates", () => {
  // ── V1 Seed Prompts in promptEvolution.ts ─────────────────
  it("MOSCOW_GENERATOR prompt includes mandatory tech debt instruction", () => {
    const content = fs.readFileSync(path.join(ROOT, "server/promptEvolution.ts"), "utf-8");
    const moscowSection = content.match(/MOSCOW_GENERATOR\].*?(?=\[TEMPLATE_IDS\.|$)/s);
    expect(moscowSection).toBeTruthy();
    expect(moscowSection![0]).toContain("tech debt");
    expect(moscowSection![0]).toContain("MANDATORY");
  });

  it("PROMPT_ANALYZER prompt includes mandatory tech debt instruction", () => {
    const content = fs.readFileSync(path.join(ROOT, "server/promptEvolution.ts"), "utf-8");
    const analyzerSection = content.match(/PROMPT_ANALYZER\].*?(?=\[TEMPLATE_IDS\.|$)/s);
    expect(analyzerSection).toBeTruthy();
    expect(analyzerSection![0]).toContain("tech debt");
    expect(analyzerSection![0]).toContain("MANDATORY");
  });

  it("ENTRY_REFINER prompt includes mandatory tech debt instruction", () => {
    const content = fs.readFileSync(path.join(ROOT, "server/promptEvolution.ts"), "utf-8");
    const refinerSection = content.match(/ENTRY_REFINER\].*?(?=\n\};|$)/s);
    expect(refinerSection).toBeTruthy();
    expect(refinerSection![0]).toContain("tech debt");
    expect(refinerSection![0]).toContain("MANDATORY");
  });

  // ── Inline system prompts in routers.ts ───────────────────
  it("Sprint analysis prompt includes techDebtFlags field", () => {
    const content = fs.readFileSync(path.join(ROOT, "server/routers.ts"), "utf-8");
    // The sprint analysis prompt (healthScore, riskLevel, etc.)
    const sprintAnalysis = content.match(/healthScore.*?riskLevel.*?techDebtFlags/s);
    expect(sprintAnalysis).toBeTruthy();
  });

  it("Project evolution prompt includes mandatory tech debt instruction", () => {
    const content = fs.readFileSync(path.join(ROOT, "server/routers.ts"), "utf-8");
    const evolutionPrompt = content.match(/evolutionPhase.*?innovationIndex.*?MANDATORY.*?tech debt/s);
    expect(evolutionPrompt).toBeTruthy();
  });

  it("AI triage prompt includes techDebtImpact field", () => {
    const content = fs.readFileSync(path.join(ROOT, "server/routers.ts"), "utf-8");
    const triagePrompt = content.match(/Triage a bucket list.*?techDebtImpact/s);
    expect(triagePrompt).toBeTruthy();
  });

  // ── Coverage check: all AEGIS system prompts ──────────────
  it("at least 6 system prompts reference tech debt", () => {
    const promptEvo = fs.readFileSync(path.join(ROOT, "server/promptEvolution.ts"), "utf-8");
    const routers = fs.readFileSync(path.join(ROOT, "server/routers.ts"), "utf-8");
    const combined = promptEvo + routers;
    const techDebtMentions = (combined.match(/tech.?debt/gi) || []).length;
    // 3 in promptEvolution + 3 in routers = 6 minimum
    expect(techDebtMentions).toBeGreaterThanOrEqual(6);
  });
});
