/**
 * Quantum Tracker — Report Generator
 * 
 * V0.2.31: PRODUCTION-COMPATIBLE — Removed dependency on sandbox-only utilities
 * (manus-render-diagram, manus-md-to-pdf) that don't exist in production.
 * 
 * Now generates:
 * 1. Rich Markdown content with embedded Mermaid code blocks (rendered client-side)
 * 2. Markdown uploaded to S3 for download
 * 3. Mermaid diagrams kept as code blocks — rendered by the frontend viewer
 * 
 * Report Types:
 * - executive: High-level summary for C-level stakeholders
 * - technical: Architecture & code details for engineers
 * - detailed: Comprehensive report with all data
 * - project-management: Timeline, risks, dependencies for PM
 */

import { invokeLLM } from "./_core/llm";
import * as fs from "fs";
import * as path from "path";
import { storagePut } from "./storage";

const REPORT_DIR = "/tmp/quantum-reports";

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// ═══════════════════════════════════════════════════════
// MERMAID DIAGRAM GENERATION (code only — rendered client-side)
// ═══════════════════════════════════════════════════════

interface MermaidDiagram {
  id: string;
  title: string;
  code: string;
}

// ═══════════════════════════════════════════════════════
// REPORT TYPE DEFINITIONS
// ═══════════════════════════════════════════════════════

export type ReportType = "executive" | "technical" | "detailed" | "project-management";

interface ReportConfig {
  title: string;
  description: string;
  systemPrompt: string;
  includeDiagrams: string[];
  maxSections: number;
}

const REPORT_CONFIGS: Record<ReportType, ReportConfig> = {
  executive: {
    title: "Executive Summary Report",
    description: "High-level strategic overview for C-level stakeholders",
    systemPrompt: `You are a senior technology strategist writing an executive summary report for C-level stakeholders. 
Your writing style is:
- Concise and impactful — every sentence must carry weight
- Focus on BUSINESS IMPACT, not technical details
- Use metrics and KPIs to quantify progress
- Highlight risks and mitigation strategies
- Include strategic recommendations
- Maximum 2 pages of content
- Use clear section headers
- Include a "Key Decisions Required" section`,
    includeDiagrams: ["sprint_progress", "risk_matrix"],
    maxSections: 5,
  },
  technical: {
    title: "Technical Architecture Report",
    description: "Detailed technical analysis for engineering teams",
    systemPrompt: `You are a principal software architect writing a technical report for the engineering team.
Your writing style is:
- Technically precise with specific file paths, module names, and API contracts
- Include code architecture decisions and their rationale
- Reference specific agents, services, and their interactions
- Highlight technical debt and architectural drift
- Include dependency analysis
- Provide specific refactoring recommendations with file-level granularity
- Use technical terminology appropriate for senior engineers`,
    includeDiagrams: ["architecture", "dependency_graph", "data_flow"],
    maxSections: 8,
  },
  detailed: {
    title: "Comprehensive Detailed Report",
    description: "Full report with all data, analysis, and recommendations",
    systemPrompt: `You are a senior project analyst writing a comprehensive detailed report that covers ALL aspects of the sprint.
Your writing style is:
- Exhaustive and thorough — cover every task, gap, dependency, and risk
- Include both technical and business perspectives
- Provide historical context and trend analysis
- Include detailed task-by-task status analysis
- Document all gaps with their resolution status
- Include recommendations for each area
- Cross-reference dependencies between sprints
- This is the definitive reference document`,
    includeDiagrams: ["sprint_progress", "architecture", "dependency_graph", "gantt", "risk_matrix"],
    maxSections: 12,
  },
  "project-management": {
    title: "Project Management Report",
    description: "Timeline, risks, dependencies, and resource allocation for project managers",
    systemPrompt: `You are a certified PMP project manager writing a project management report.
Your writing style is:
- Focus on timeline, milestones, and deliverables
- Use earned value management concepts (SPI, CPI)
- Highlight critical path and blockers
- Include resource allocation analysis
- Risk register with probability and impact scoring
- Dependency tracking with lead/lag analysis
- Include a RAID log (Risks, Assumptions, Issues, Dependencies)
- Provide recommendations for schedule optimization`,
    includeDiagrams: ["gantt", "dependency_graph", "risk_matrix"],
    maxSections: 8,
  },
};

// ═══════════════════════════════════════════════════════
// DIAGRAM GENERATORS (return Mermaid code blocks)
// ═══════════════════════════════════════════════════════

interface SprintData {
  id: string;
  name: string;
  focus: string;
  status: string;
  progress: number;
  horizon: string;
  priority: string;
  tasks: { id: string; title: string; status: string; assignee?: string; source?: string }[];
  gapsResolved: string[];
  dependencies?: string[];
  startDate?: string;
  endDate?: string;
}

interface GapData {
  id: string;
  type: string;
  title: string;
  severity: string;
  description: string;
  impact: string;
  resolutionPath: string;
}

function generateSprintProgressDiagram(sprint: SprintData): MermaidDiagram {
  const completed = sprint.tasks.filter(t => t.status === "completed").length;
  const inProgress = sprint.tasks.filter(t => t.status === "in-progress").length;
  const blocked = sprint.tasks.filter(t => t.status === "blocked").length;
  const pending = sprint.tasks.filter(t => t.status === "pending").length;

  return {
    id: "sprint_progress",
    title: `Sprint ${sprint.id} Task Status`,
    code: `pie title ${sprint.id} Task Distribution
    "Completed" : ${completed}
    "In Progress" : ${inProgress}
    "Blocked" : ${blocked}
    "Pending" : ${pending}`,
  };
}

function generateArchitectureDiagram(sprint: SprintData): MermaidDiagram {
  const taskNodes = sprint.tasks.slice(0, 12).map((t, i) => {
    const status = t.status === "completed" ? "✅" : t.status === "in-progress" ? "🔄" : t.status === "blocked" ? "🚫" : "⏳";
    return `    T${i}["${status} ${t.id}"]`;
  }).join("\n");

  return {
    id: "architecture",
    title: `${sprint.id} Task Architecture`,
    code: `graph TD
    S["${sprint.id}: ${sprint.name}"]
${taskNodes}
${sprint.tasks.slice(0, 12).map((_, i) => `    S --> T${i}`).join("\n")}`,
  };
}

function generateDependencyDiagram(sprint: SprintData, allSprints: SprintData[]): MermaidDiagram {
  const nodes: string[] = [];
  const edges: string[] = [];

  const relevantSprints = [sprint, ...allSprints.filter(s => sprint.dependencies?.includes(s.id))];

  relevantSprints.forEach(s => {
    const statusClass = s.status === "completed" ? ":::done" : s.status === "active" ? ":::active" : "";
    nodes.push(`    ${s.id}["${s.id}: ${s.name} (${s.progress}%)"]${statusClass}`);
  });

  if (sprint.dependencies) {
    sprint.dependencies.forEach(dep => {
      edges.push(`    ${dep} --> ${sprint.id}`);
    });
  }

  return {
    id: "dependency_graph",
    title: `${sprint.id} Dependency Graph`,
    code: `graph LR
${nodes.join("\n")}
${edges.join("\n")}
    classDef done fill:#22c55e,stroke:#16a34a,color:#fff
    classDef active fill:#06b6d4,stroke:#0891b2,color:#fff`,
  };
}

function generateGanttDiagram(sprint: SprintData): MermaidDiagram {
  const tasks = sprint.tasks.slice(0, 10).map(t => {
    const status = t.status === "completed" ? "done," : t.status === "in-progress" ? "active," : t.status === "blocked" ? "crit," : "";
    const safeName = t.title.replace(/[[\]{}|]/g, "").substring(0, 40);
    return `    ${safeName} :${status} ${t.id}, 1d`;
  }).join("\n");

  return {
    id: "gantt",
    title: `${sprint.id} Timeline`,
    code: `gantt
    title ${sprint.id} — ${sprint.name}
    dateFormat YYYY-MM-DD
    section Tasks
${tasks}`,
  };
}

function generateRiskMatrixDiagram(sprint: SprintData, gaps: GapData[]): MermaidDiagram {
  const blockedTasks = sprint.tasks.filter(t => t.status === "blocked");
  const criticalGaps = gaps.filter(g => g.severity === "critical" || g.severity === "high");

  const riskItems: string[] = [];
  blockedTasks.forEach(t => {
    riskItems.push(`    BLOCKED["🚫 ${t.id}: ${t.title.substring(0, 30)}"]`);
  });
  criticalGaps.forEach(g => {
    riskItems.push(`    GAP_${g.id.replace(/[^a-zA-Z0-9]/g, "")}["⚠️ ${g.id}: ${g.title.substring(0, 30)}"]`);
  });

  if (riskItems.length === 0) {
    riskItems.push(`    NONE["✅ No critical risks identified"]`);
  }

  return {
    id: "risk_matrix",
    title: `${sprint.id} Risk Assessment`,
    code: `graph TD
    RISK["🎯 Risk Assessment"]
${riskItems.join("\n")}
${riskItems.map((_, i) => `    RISK --> ${riskItems[i].trim().split("[")[0].trim()}`).join("\n")}`,
  };
}

function generateDataFlowDiagram(sprint: SprintData): MermaidDiagram {
  return {
    id: "data_flow",
    title: `${sprint.id} Data Flow`,
    code: `graph LR
    INPUT["📥 Sprint Input"] --> PROCESS["⚙️ Task Processing"]
    PROCESS --> COMPLETED["✅ Completed: ${sprint.tasks.filter(t => t.status === 'completed').length}"]
    PROCESS --> PENDING["⏳ Pending: ${sprint.tasks.filter(t => t.status === 'pending').length}"]
    PROCESS --> BLOCKED["🚫 Blocked: ${sprint.tasks.filter(t => t.status === 'blocked').length}"]
    COMPLETED --> OUTPUT["📤 Sprint Output"]`,
  };
}

// ═══════════════════════════════════════════════════════
// MAIN REPORT GENERATION
// ═══════════════════════════════════════════════════════

export interface GenerateReportInput {
  reportType: ReportType;
  sprintId: string;
  sprintData: SprintData;
  allSprintsData: SprintData[];
  gapsData: GapData[];
  taskOverrides?: { taskId: string; status: string }[];
  projectContext: string;
}

export interface GenerateReportOutput {
  pdfUrl: string;
  markdownContent: string;
  diagrams: { id: string; title: string; pngPath: string | null }[];
  reportType: ReportType;
  generatedAt: string;
}

export async function generateReport(input: GenerateReportInput): Promise<GenerateReportOutput> {
  const config = REPORT_CONFIGS[input.reportType];
  const reportId = `${input.sprintId}_${input.reportType}_${Date.now()}`;
  const outputDir = path.join(REPORT_DIR, reportId);
  ensureDir(outputDir);

  // Apply task overrides if any
  const effectiveSprint = { ...input.sprintData };
  if (input.taskOverrides) {
    effectiveSprint.tasks = effectiveSprint.tasks.map(t => {
      const override = input.taskOverrides!.find(o => o.taskId === t.id);
      return override ? { ...t, status: override.status } : t;
    });
  }

  // 1. Generate Mermaid diagrams as code blocks (no external rendering needed)
  const diagramGenerators: Record<string, () => MermaidDiagram> = {
    sprint_progress: () => generateSprintProgressDiagram(effectiveSprint),
    architecture: () => generateArchitectureDiagram(effectiveSprint),
    dependency_graph: () => generateDependencyDiagram(effectiveSprint, input.allSprintsData),
    gantt: () => generateGanttDiagram(effectiveSprint),
    risk_matrix: () => generateRiskMatrixDiagram(effectiveSprint, input.gapsData),
    data_flow: () => generateDataFlowDiagram(effectiveSprint),
  };

  const diagrams: { id: string; title: string; pngPath: string | null }[] = [];
  const diagramMarkdownParts: string[] = [];

  for (const diagramId of config.includeDiagrams) {
    const generator = diagramGenerators[diagramId];
    if (generator) {
      const diagram = generator();
      diagrams.push({ id: diagram.id, title: diagram.title, pngPath: null });
      // Embed Mermaid code blocks directly in Markdown — rendered client-side
      diagramMarkdownParts.push(`\n### ${diagram.title}\n\n\`\`\`mermaid\n${diagram.code}\n\`\`\`\n`);
    }
  }

  // 2. Build sprint context for LLM
  const completedTasks = effectiveSprint.tasks.filter(t => t.status === "completed").length;
  const totalTasks = effectiveSprint.tasks.length;
  const progressPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const taskDetails = effectiveSprint.tasks.map(t =>
    `- [${t.status === "completed" ? "x" : t.status === "in-progress" ? "~" : t.status === "blocked" ? "!" : " "}] ${t.id}: ${t.title} (${t.status}${t.assignee ? `, assigned: ${t.assignee}` : ""}${t.source ? `, source: ${t.source}` : ""})`
  ).join("\n");

  const gapDetails = input.gapsData.map(g =>
    `- **${g.id}** (${g.severity}): ${g.title} — ${g.description.substring(0, 200)}...`
  ).join("\n");

  const depDetails = effectiveSprint.dependencies
    ? effectiveSprint.dependencies.map(d => {
        const dep = input.allSprintsData.find(s => s.id === d);
        return dep ? `- ${d}: ${dep.name} (${dep.status}, ${dep.progress}%)` : `- ${d}: (unknown)`;
      }).join("\n")
    : "No dependencies";

  // 3. Generate report content via LLM
  const userPrompt = `Generate a ${config.title} for Sprint ${input.sprintId}.

## Sprint Overview
- **ID**: ${effectiveSprint.id}
- **Name**: ${effectiveSprint.name}
- **Focus**: ${effectiveSprint.focus}
- **Status**: ${effectiveSprint.status}
- **Progress**: ${progressPct}% (${completedTasks}/${totalTasks} tasks)
- **Horizon**: ${effectiveSprint.horizon}
- **Priority**: ${effectiveSprint.priority}
- **Start Date**: ${effectiveSprint.startDate || "TBD"}
- **End Date**: ${effectiveSprint.endDate || "TBD"}

## Tasks
${taskDetails}

## Gaps & Recommendations Addressed
${gapDetails}

## Dependencies
${depDetails}

## Project Context
${input.projectContext}

## Instructions
Write the report in Markdown format. Use ## for main sections and ### for subsections.
Include specific data points and metrics from the sprint data above.
Do NOT include Mermaid code blocks — the diagrams will be appended separately.
The report must be in English.
Maximum ${config.maxSections} main sections.
Be specific and data-driven. Never fabricate data — use only what is provided above.`;

  let markdownContent = "";

  try {
    const response = await invokeLLM({
      messages: [
        { role: "system", content: config.systemPrompt },
        { role: "user", content: userPrompt },
      ],
    });

    markdownContent = (response.choices?.[0]?.message?.content as string) || "";
  } catch (err) {
    console.error("[ReportGenerator] LLM report generation failed, using fallback:", err);
    markdownContent = generateFallbackReport(config, effectiveSprint, input.gapsData, progressPct);
  }

  // 4. Assemble final markdown with Mermaid diagrams
  const header = `# ${config.title}\n\n**Sprint**: ${effectiveSprint.id} — ${effectiveSprint.name}  \n**Generated**: ${new Date().toISOString().split("T")[0]}  \n**Type**: ${config.description}  \n**Status**: ${effectiveSprint.status} | **Progress**: ${progressPct}%\n\n---\n`;

  const diagramSection = diagramMarkdownParts.length > 0
    ? `\n## Visual Analysis\n${diagramMarkdownParts.join("\n")}\n---\n`
    : "";

  const footer = `\n---\n\n*Report generated by Quantum Tracker V0.2.31 — ${new Date().toISOString()}*\n*Quantum Collective © 2026*\n`;

  const fullMarkdown = header + markdownContent + diagramSection + footer;

  // 5. Save markdown
  const mdPath = path.join(outputDir, `${reportId}.md`);
  fs.writeFileSync(mdPath, fullMarkdown, "utf-8");

  // 6. Upload Markdown to S3 as the "PDF" (production-compatible)
  // The frontend renders Mermaid diagrams client-side and provides download
  let pdfUrl = "";
  try {
    const mdBuffer = Buffer.from(fullMarkdown, "utf-8");
    const s3Key = `reports/${input.sprintId}/${reportId}.md`;
    const result = await storagePut(s3Key, mdBuffer, "text/markdown");
    pdfUrl = result.url;
  } catch (err) {
    console.error("[ReportGenerator] S3 upload failed:", err);
    // Return the markdown content directly — the frontend can still display it
    pdfUrl = "";
  }

  return {
    pdfUrl,
    markdownContent: fullMarkdown,
    diagrams,
    reportType: input.reportType,
    generatedAt: new Date().toISOString(),
  };
}

// ═══════════════════════════════════════════════════════
// FALLBACK REPORT (when LLM is unavailable)
// ═══════════════════════════════════════════════════════

function generateFallbackReport(
  config: ReportConfig,
  sprint: SprintData,
  gaps: GapData[],
  progressPct: number
): string {
  const completed = sprint.tasks.filter(t => t.status === "completed").length;
  const inProgress = sprint.tasks.filter(t => t.status === "in-progress").length;
  const blocked = sprint.tasks.filter(t => t.status === "blocked").length;
  const pending = sprint.tasks.filter(t => t.status === "pending").length;

  let md = `## Overview\n\n`;
  md += `Sprint **${sprint.id} — ${sprint.name}** is currently **${sprint.status}** with **${progressPct}%** completion.\n\n`;
  md += `| Metric | Value |\n|--------|-------|\n`;
  md += `| Total Tasks | ${sprint.tasks.length} |\n`;
  md += `| Completed | ${completed} |\n`;
  md += `| In Progress | ${inProgress} |\n`;
  md += `| Blocked | ${blocked} |\n`;
  md += `| Pending | ${pending} |\n`;
  md += `| Priority | ${sprint.priority} |\n`;
  md += `| Horizon | ${sprint.horizon} |\n\n`;

  md += `## Task Breakdown\n\n`;
  sprint.tasks.forEach(t => {
    const icon = t.status === "completed" ? "✅" : t.status === "in-progress" ? "🔄" : t.status === "blocked" ? "🚫" : "⏳";
    md += `- ${icon} **${t.id}**: ${t.title} — *${t.status}*${t.assignee ? ` (${t.assignee})` : ""}\n`;
  });

  md += `\n## Gaps & Recommendations\n\n`;
  gaps.forEach(g => {
    md += `### ${g.id}: ${g.title}\n\n`;
    md += `**Severity**: ${g.severity}\n\n`;
    md += `${g.description.substring(0, 500)}\n\n`;
  });

  md += `## Recommendations\n\n`;
  md += `1. Focus on completing the ${inProgress} in-progress tasks before starting new work.\n`;
  if (blocked > 0) {
    md += `2. Unblock the ${blocked} blocked tasks — these are creating bottlenecks.\n`;
  }
  md += `${blocked > 0 ? '3' : '2'}. Review dependencies to ensure no circular blocking.\n`;

  return md;
}


// ═══════════════════════════════════════════════════════
// ST4-T9: FULL ROADMAP EXPORT (Markdown with Mermaid code blocks)
// ═══════════════════════════════════════════════════════

export interface RoadmapExportOutput {
  pdfUrl: string;
  markdownContent: string;
  diagrams: { id: string; title: string; pngPath: string | null }[];
  generatedAt: string;
}

function generateRoadmapOverviewDiagram(allSprints: SprintData[]): MermaidDiagram {
  const horizons = Array.from(new Set(allSprints.map(s => s.horizon)));
  let code = `graph TD\n`;
  code += `    QT["Quantum Collective\\nAnti-Drift Roadmap v5.0"]\n`;

  horizons.forEach((h, hi) => {
    const hId = `H${hi}`;
    code += `    ${hId}["${h}"]\n`;
    code += `    QT --> ${hId}\n`;

    const hSprints = allSprints.filter(s => s.horizon === h);
    hSprints.forEach(s => {
      const statusIcon = s.status === "completed" ? "✅" : s.status === "active" ? "🔄" : "⏳";
      code += `    ${s.id}["${statusIcon} ${s.id}: ${s.name}\\n${s.progress}%"]\n`;
      code += `    ${hId} --> ${s.id}\n`;
    });
  });

  return {
    id: "roadmap_overview",
    title: "Quantum Roadmap — Full Architecture",
    code,
  };
}

function generateRoadmapProgressDiagram(allSprints: SprintData[]): MermaidDiagram {
  const completed = allSprints.filter(s => s.status === "completed").length;
  const active = allSprints.filter(s => s.status === "active").length;
  const planned = allSprints.filter(s => s.status === "planned").length;

  return {
    id: "roadmap_progress",
    title: "Roadmap Sprint Status Distribution",
    code: `pie title Sprint Status Distribution
    "Completed" : ${completed}
    "Active" : ${active}
    "Planned" : ${planned}`,
  };
}

function generateRoadmapDependencyDiagram(allSprints: SprintData[]): MermaidDiagram {
  let code = `graph LR\n`;

  allSprints.forEach(s => {
    const statusColor = s.status === "completed" ? "#22c55e" : s.status === "active" ? "#00d4d4" : "#6b7280";
    code += `    ${s.id}["${s.id}: ${s.name}"]\n`;
    code += `    style ${s.id} fill:${statusColor},color:#000\n`;
  });

  allSprints.forEach(s => {
    if (s.dependencies) {
      s.dependencies.forEach(depId => {
        code += `    ${depId} --> ${s.id}\n`;
      });
    }
  });

  return {
    id: "roadmap_dependencies",
    title: "Sprint Dependency Chain",
    code,
  };
}

function generateRoadmapGanttDiagram(allSprints: SprintData[]): MermaidDiagram {
  let code = `gantt\n    title Quantum Collective — Full Roadmap Timeline\n    dateFormat YYYY-MM-DD\n`;

  const horizons = Array.from(new Set(allSprints.map(s => s.horizon)));

  horizons.forEach(h => {
    code += `    section ${h}\n`;
    const hSprints = allSprints.filter(s => s.horizon === h);
    hSprints.forEach(s => {
      const status = s.status === "completed" ? "done" : s.status === "active" ? "active" : "";
      const statusPrefix = status ? `${status}, ` : "";
      const start = s.startDate || "2026-02-12";
      const duration = `${(s.tasks.length * 2) + 5}d`;
      code += `    ${s.name.substring(0, 35)} :${statusPrefix}${s.id}, ${start}, ${duration}\n`;
    });
  });

  return {
    id: "roadmap_gantt",
    title: "Roadmap Gantt Chart",
    code,
  };
}

export async function exportFullRoadmap(
  allSprints: SprintData[],
  gapsData: GapData[]
): Promise<RoadmapExportOutput> {
  const reportId = `roadmap_export_${Date.now()}`;
  const outputDir = path.join(REPORT_DIR, reportId);
  ensureDir(outputDir);

  // 1. Generate Mermaid diagrams as code blocks
  const diagramDefs = [
    generateRoadmapOverviewDiagram(allSprints),
    generateRoadmapProgressDiagram(allSprints),
    generateRoadmapDependencyDiagram(allSprints),
    generateRoadmapGanttDiagram(allSprints),
  ];

  const diagrams: { id: string; title: string; pngPath: string | null }[] = [];
  const diagramMarkdownParts: string[] = [];

  for (const diagram of diagramDefs) {
    diagrams.push({ id: diagram.id, title: diagram.title, pngPath: null });
    // Embed Mermaid code blocks directly — rendered client-side
    diagramMarkdownParts.push(`\n### ${diagram.title}\n\n\`\`\`mermaid\n${diagram.code}\n\`\`\`\n`);
  }

  // 2. Compute aggregate KPIs
  const totalSprints = allSprints.length;
  const totalTasks = allSprints.reduce((sum, s) => sum + s.tasks.length, 0);
  const completedTasks = allSprints.reduce((sum, s) => sum + s.tasks.filter(t => t.status === "completed").length, 0);
  const inProgressTasks = allSprints.reduce((sum, s) => sum + s.tasks.filter(t => t.status === "in-progress").length, 0);
  const blockedTasks = allSprints.reduce((sum, s) => sum + s.tasks.filter(t => t.status === "blocked").length, 0);
  const pendingTasks = totalTasks - completedTasks - inProgressTasks - blockedTasks;
  const overallProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const completedSprints = allSprints.filter(s => s.status === "completed").length;
  const horizons = Array.from(new Set(allSprints.map(s => s.horizon)));

  // 3. Build Markdown report
  let md = `# Quantum Collective — Anti-Drift Roadmap v5.0\n\n`;
  md += `**SSOT Master Export** — Generated: ${new Date().toISOString().split("T")[0]}  \n`;
  md += `**Sprints**: ${totalSprints} | **Horizons**: ${horizons.length} | **Tasks**: ${totalTasks}  \n`;
  md += `**Overall Progress**: ${overallProgress}% (${completedTasks}/${totalTasks} tasks done)  \n`;
  md += `**Completed Sprints**: ${completedSprints}/${totalSprints}\n\n`;
  md += `---\n\n`;

  // KPI Table
  md += `## Aggregated KPIs\n\n`;
  md += `| KPI | Value |\n|-----|-------|\n`;
  md += `| Total Sprints | ${totalSprints} |\n`;
  md += `| Total Tasks | ${totalTasks} |\n`;
  md += `| Completed Tasks | ${completedTasks} |\n`;
  md += `| In Progress | ${inProgressTasks} |\n`;
  md += `| Blocked | ${blockedTasks} |\n`;
  md += `| Pending | ${pendingTasks} |\n`;
  md += `| Overall Progress | ${overallProgress}% |\n`;
  md += `| Completed Sprints | ${completedSprints}/${totalSprints} |\n\n`;

  // Diagrams section
  if (diagramMarkdownParts.length > 0) {
    md += `## Visual Analysis\n${diagramMarkdownParts.join("\n")}\n---\n\n`;
  }

  // Per-horizon breakdown
  for (const horizon of horizons) {
    const hSprints = allSprints.filter(s => s.horizon === horizon);
    const hTasks = hSprints.reduce((sum, s) => sum + s.tasks.length, 0);
    const hCompleted = hSprints.reduce((sum, s) => sum + s.tasks.filter(t => t.status === "completed").length, 0);
    const hProgress = hTasks > 0 ? Math.round((hCompleted / hTasks) * 100) : 0;

    md += `## ${horizon}\n\n`;
    md += `**Sprints**: ${hSprints.length} | **Tasks**: ${hTasks} | **Progress**: ${hProgress}%\n\n`;

    for (const sprint of hSprints) {
      const sCompleted = sprint.tasks.filter(t => t.status === "completed").length;
      const sProgress = sprint.tasks.length > 0 ? Math.round((sCompleted / sprint.tasks.length) * 100) : 0;
      const statusBadge = sprint.status === "completed" ? "✅ DONE" : sprint.status === "active" ? "🔄 ACTIVE" : "⏳ PLANNED";

      md += `### ${sprint.id}: ${sprint.name} — ${statusBadge} (${sProgress}%)\n\n`;
      md += `**Focus**: ${sprint.focus} | **Priority**: ${sprint.priority}`;
      if (sprint.dependencies && sprint.dependencies.length > 0) {
        md += ` | **Depends on**: ${sprint.dependencies.join(", ")}`;
      }
      md += `\n\n`;

      sprint.tasks.forEach(t => {
        const icon = t.status === "completed" ? "✅" : t.status === "in-progress" ? "🔄" : t.status === "blocked" ? "🚫" : "⏳";
        md += `- ${icon} **${t.id}**: ${t.title} — *${t.status}*`;
        if (t.assignee) md += ` (${t.assignee})`;
        md += `\n`;
      });
      md += `\n`;
    }
  }

  // Gaps section
  if (gapsData.length > 0) {
    md += `## Gaps & Recommendations\n\n`;
    gapsData.forEach(g => {
      md += `### ${g.id}: ${g.title}\n\n`;
      md += `**Severity**: ${g.severity} | **Type**: ${g.type}\n\n`;
      md += `${g.description}\n\n`;
      md += `**Resolution Path**: ${g.resolutionPath}\n\n`;
    });
  }

  md += `\n---\n\n*Quantum Collective Anti-Drift Roadmap — SSOT Master Export*  \n`;
  md += `*Generated by Quantum Tracker V0.2.31 — ${new Date().toISOString()}*  \n`;
  md += `*© 2026 Quantum Collective*\n`;

  // 4. Save markdown
  const mdPath = path.join(outputDir, `${reportId}.md`);
  fs.writeFileSync(mdPath, md, "utf-8");

  // 5. Upload Markdown to S3
  let pdfUrl = "";
  try {
    const mdBuffer = Buffer.from(md, "utf-8");
    const s3Key = `reports/roadmap/${reportId}.md`;
    const result = await storagePut(s3Key, mdBuffer, "text/markdown");
    pdfUrl = result.url;
  } catch (err) {
    console.error("[ReportGenerator] S3 upload failed for roadmap export:", err);
    pdfUrl = "";
  }

  return {
    pdfUrl,
    markdownContent: md,
    diagrams,
    generatedAt: new Date().toISOString(),
  };
}
