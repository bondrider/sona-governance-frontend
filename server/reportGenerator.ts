/**
 * SONA Sprint Tracker — Report Generator
 * 
 * Generates professional PDF reports with Mermaid diagrams for sprints.
 * Uses LLM for intelligent content generation and manus-render-diagram
 * for Mermaid → PNG conversion, then manus-md-to-pdf for final PDF.
 * 
 * Report Types:
 * - executive: High-level summary for C-level stakeholders
 * - technical: Architecture & code details for engineers
 * - detailed: Comprehensive report with all data
 * - project-management: Timeline, risks, dependencies for PM
 */

import { invokeLLM } from "./_core/llm";
import { execSync } from "child_process";
import * as fs from "fs";
import * as path from "path";
import { storagePut } from "./storage";

const REPORT_DIR = "/tmp/sona-reports";

// Ensure report directory exists
function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// ═══════════════════════════════════════════════════════
// MERMAID DIAGRAM RENDERING
// ═══════════════════════════════════════════════════════

interface MermaidDiagram {
  id: string;
  title: string;
  code: string;
}

function renderMermaidDiagram(diagram: MermaidDiagram, outputDir: string): string | null {
  const inputPath = path.join(outputDir, `${diagram.id}.mmd`);
  const outputPath = path.join(outputDir, `${diagram.id}.png`);

  try {
    fs.writeFileSync(inputPath, diagram.code, "utf-8");
    execSync(`manus-render-diagram "${inputPath}" "${outputPath}"`, {
      timeout: 30000,
      stdio: "pipe",
    });
    if (fs.existsSync(outputPath)) {
      return outputPath;
    }
    return null;
  } catch (err) {
    console.error(`Failed to render Mermaid diagram ${diagram.id}:`, err);
    return null;
  }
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
// DIAGRAM GENERATORS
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
  const pending = sprint.tasks.filter(t => t.status === "pending").length;
  const blocked = sprint.tasks.filter(t => t.status === "blocked").length;

  return {
    id: "sprint_progress",
    title: "Sprint Task Status Distribution",
    code: `pie title ${sprint.id} Task Status
    "Completed" : ${completed}
    "In Progress" : ${inProgress}
    "Pending" : ${pending}
    "Blocked" : ${blocked}`,
  };
}

function generateArchitectureDiagram(sprint: SprintData): MermaidDiagram {
  const agents = sprint.tasks
    .filter(t => t.assignee)
    .map(t => t.assignee!)
    .filter((v, i, a) => a.indexOf(v) === i);

  let code = `graph TD\n`;
  code += `    Sprint["${sprint.id}: ${sprint.name}"]\n`;
  
  agents.forEach((agent, i) => {
    const agentId = `A${i}`;
    code += `    ${agentId}["${agent}"]\n`;
    code += `    Sprint --> ${agentId}\n`;
    
    const agentTasks = sprint.tasks.filter(t => t.assignee === agent);
    agentTasks.forEach((task, j) => {
      const taskId = `T${i}_${j}`;
      const statusEmoji = task.status === "completed" ? "✅" : task.status === "in-progress" ? "🔄" : task.status === "blocked" ? "🚫" : "⏳";
      code += `    ${taskId}["${statusEmoji} ${task.id}"]\n`;
      code += `    ${agentId} --> ${taskId}\n`;
    });
  });

  return {
    id: "architecture",
    title: "Sprint Architecture & Agent Allocation",
    code,
  };
}

function generateDependencyDiagram(sprint: SprintData, allSprints: SprintData[]): MermaidDiagram {
  let code = `graph LR\n`;
  code += `    style ${sprint.id} fill:#00d4d4,color:#000\n`;
  code += `    ${sprint.id}["${sprint.id}: ${sprint.name}"]\n`;

  if (sprint.dependencies) {
    sprint.dependencies.forEach(depId => {
      const dep = allSprints.find(s => s.id === depId);
      if (dep) {
        code += `    ${depId}["${depId}: ${dep.name}"] --> ${sprint.id}\n`;
      }
    });
  }

  // Find sprints that depend on this one
  allSprints.forEach(s => {
    if (s.dependencies?.includes(sprint.id)) {
      code += `    ${sprint.id} --> ${s.id}["${s.id}: ${s.name}"]\n`;
    }
  });

  return {
    id: "dependency_graph",
    title: "Sprint Dependency Graph",
    code,
  };
}

function generateGanttDiagram(sprint: SprintData): MermaidDiagram {
  let code = `gantt\n    title ${sprint.id} — ${sprint.name}\n    dateFormat YYYY-MM-DD\n`;
  
  const startDate = sprint.startDate || "2026-02-12";
  
  sprint.tasks.forEach((task, i) => {
    const status = task.status === "completed" ? "done" : task.status === "in-progress" ? "active" : task.status === "blocked" ? "crit" : "";
    const statusPrefix = status ? `${status}, ` : "";
    const duration = `${i + 1}d`;
    code += `    ${task.title.substring(0, 40)} :${statusPrefix}t${i}, ${startDate}, ${duration}\n`;
  });

  return {
    id: "gantt",
    title: "Sprint Gantt Chart",
    code,
  };
}

function generateRiskMatrixDiagram(sprint: SprintData, gaps: GapData[]): MermaidDiagram {
  let code = `quadrantChart\n    title Risk Assessment Matrix\n    x-axis Low Impact --> High Impact\n    y-axis Low Probability --> High Probability\n`;

  const severityToImpact: Record<string, number> = { critical: 0.9, high: 0.7, medium: 0.5, low: 0.3 };
  const blockedTasks = sprint.tasks.filter(t => t.status === "blocked").length;
  const totalTasks = sprint.tasks.length;
  const blockRatio = totalTasks > 0 ? blockedTasks / totalTasks : 0;

  gaps.forEach((gap, i) => {
    const impact = severityToImpact[gap.severity] || 0.5;
    const probability = 0.3 + (blockRatio * 0.5) + (Math.random() * 0.2);
    code += `    "${gap.id}": [${impact.toFixed(2)}, ${Math.min(probability, 0.95).toFixed(2)}]\n`;
  });

  return {
    id: "risk_matrix",
    title: "Risk Assessment Matrix",
    code,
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

  // 1. Generate Mermaid diagrams
  const diagramGenerators: Record<string, () => MermaidDiagram> = {
    sprint_progress: () => generateSprintProgressDiagram(effectiveSprint),
    architecture: () => generateArchitectureDiagram(effectiveSprint),
    dependency_graph: () => generateDependencyDiagram(effectiveSprint, input.allSprintsData),
    gantt: () => generateGanttDiagram(effectiveSprint),
    risk_matrix: () => generateRiskMatrixDiagram(effectiveSprint, input.gapsData),
  };

  const diagrams: { id: string; title: string; pngPath: string | null }[] = [];
  const diagramMarkdownParts: string[] = [];

  for (const diagramId of config.includeDiagrams) {
    const generator = diagramGenerators[diagramId];
    if (generator) {
      const diagram = generator();
      const pngPath = renderMermaidDiagram(diagram, outputDir);
      diagrams.push({ id: diagram.id, title: diagram.title, pngPath });
      if (pngPath) {
        diagramMarkdownParts.push(`\n### ${diagram.title}\n\n![${diagram.title}](${pngPath})\n`);
      }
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
Do NOT include Mermaid code blocks — the diagrams are already rendered as images.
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
    console.error("LLM report generation failed, using fallback:", err);
    markdownContent = generateFallbackReport(config, effectiveSprint, input.gapsData, progressPct);
  }

  // 4. Assemble final markdown with diagrams
  const header = `# ${config.title}\n\n**Sprint**: ${effectiveSprint.id} — ${effectiveSprint.name}  \n**Generated**: ${new Date().toISOString().split("T")[0]}  \n**Type**: ${config.description}  \n**Status**: ${effectiveSprint.status} | **Progress**: ${progressPct}%\n\n---\n`;

  const diagramSection = diagramMarkdownParts.length > 0
    ? `\n## Visual Analysis\n${diagramMarkdownParts.join("\n")}\n---\n`
    : "";

  const footer = `\n---\n\n*Report generated by SONA Sprint Tracker v0.1.0 ALPHA — ${new Date().toISOString()}*\n*SONA Collective © 2026*\n`;

  const fullMarkdown = header + markdownContent + diagramSection + footer;

  // 5. Save markdown and generate PDF
  const mdPath = path.join(outputDir, `${reportId}.md`);
  const pdfPath = path.join(outputDir, `${reportId}.pdf`);

  fs.writeFileSync(mdPath, fullMarkdown, "utf-8");

  try {
    execSync(`manus-md-to-pdf "${mdPath}" "${pdfPath}"`, {
      timeout: 60000,
      stdio: "pipe",
    });
  } catch (err) {
    console.error("PDF generation failed:", err);
    // Fallback: just provide the markdown
  }

  // 6. Upload PDF to S3
  let pdfUrl = "";
  if (fs.existsSync(pdfPath)) {
    try {
      const pdfBuffer = fs.readFileSync(pdfPath);
      const s3Key = `reports/${input.sprintId}/${reportId}.pdf`;
      const result = await storagePut(s3Key, pdfBuffer, "application/pdf");
      pdfUrl = result.url;
    } catch (err) {
      console.error("S3 upload failed:", err);
      // Provide local path as fallback
      pdfUrl = pdfPath;
    }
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
    md += `**Severity**: ${g.severity} | **Type**: ${g.type}\n\n`;
    md += `${g.description}\n\n`;
    md += `**Resolution Path**: ${g.resolutionPath}\n\n`;
  });

  return md;
}
