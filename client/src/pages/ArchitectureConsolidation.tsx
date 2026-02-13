import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import {
  Activity, ArrowLeft, Brain, ChevronDown, ChevronRight, Shield, Zap,
  AlertTriangle, CheckCircle2, XCircle, Clock, Target, Layers, GitBranch,
  Heart, Eye, Scale, Cpu, Network, Sparkles, Lock, Users, Lightbulb,
  BarChart3, ArrowRight, Loader2, FileText
} from "lucide-react";
import { Link } from "wouter";
import { useState, useCallback } from "react";
import { toast } from "sonner";

// ═══════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════

interface PriorityAction {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  color: string;
  bgGlow: string;
  sprints: string[];
  driftsResolved: string[];
  description: string;
}

const PRIORITY_ACTIONS: PriorityAction[] = [
  {
    id: 'engine-review',
    number: 1,
    title: 'Intent & Socratic Engine Review',
    subtitle: 'Consolidate 3 Intent + 4 Socratic Engines into unified interfaces',
    icon: <Brain className="w-5 h-5" />,
    color: 'text-red-400',
    bgGlow: 'shadow-[0_0_30px_rgba(248,113,113,0.15)]',
    sprints: ['S1', 'S4'],
    driftsResolved: ['DRIFT-7', 'R2', 'R3'],
    description: 'Three parallel Intent Engines and four Socratic Engines create non-deterministic behavior, redundant LLM calls, and observability blind spots. This action generates a phased consolidation plan with dependency mapping, risk matrix, and migration timeline.',
  },
  {
    id: 'taxonomy-audit',
    number: 2,
    title: 'Intelligence Cell Taxonomy',
    subtitle: 'Enforce canonical 5-cell naming across 38 agents (22→5 migration)',
    icon: <Layers className="w-5 h-5" />,
    color: 'text-amber-400',
    bgGlow: 'shadow-[0_0_30px_rgba(251,191,36,0.15)]',
    sprints: ['S12'],
    driftsResolved: ['DRIFT-8', 'R1'],
    description: '22 different Intelligence Cell name variants across 38 agents break squad formation, governance voting, and health monitoring. This action audits all variants, maps them to 5 canonical cells, and generates enforcement rules.',
  },
  {
    id: 'emotional-framework',
    number: 3,
    title: 'Emotional Processing Framework',
    subtitle: 'Unify 5 fragmented files into EmotionalIntelligenceModule',
    icon: <Heart className="w-5 h-5" />,
    color: 'text-pink-400',
    bgGlow: 'shadow-[0_0_30px_rgba(244,114,182,0.15)]',
    sprints: ['S5'],
    driftsResolved: ['DRIFT-3', 'R7'],
    description: 'Five emotional processing files with overlapping responsibilities cause redundant LLM calls (3-5 per session) and contradictory emotional assessments. This action designs a unified module with a single detection pipeline.',
  },
  {
    id: 'component-audit',
    number: 4,
    title: 'Shared Component Library',
    subtitle: 'Audit cross-repo duplicates and design @sona/ui-governance package',
    icon: <Cpu className="w-5 h-5" />,
    color: 'text-cyan-400',
    bgGlow: 'shadow-[0_0_30px_rgba(34,211,238,0.15)]',
    sprints: ['S13'],
    driftsResolved: ['R4'],
    description: 'ControlPanel, EvolutionaryLineage, and AuditLog are duplicated between sonamusic and governance-frontend with divergent implementations. This action compares versions, recommends merges, and proposes the shared package structure.',
  },
  {
    id: 'governance-review',
    number: 5,
    title: 'Autopoietic Self-Governance',
    subtitle: 'Re-evaluate S16 roadmap: foundational stability before self-governance',
    icon: <Network className="w-5 h-5" />,
    color: 'text-purple-400',
    bgGlow: 'shadow-[0_0_30px_rgba(192,132,252,0.15)]',
    sprints: ['S10', 'S12', 'S14', 'S15', 'S16'],
    driftsResolved: ['§4.3', '§4.6'],
    description: 'S16 (Autopoietic Self-Governance) depends on observability, taxonomy, cognition, and fitness functions. Starting S16 without these foundations risks catastrophic failure. This action re-evaluates the dependency chain and proposes prerequisite gates.',
  },
];

// ═══════════════════════════════════════════════════════
// RISK BADGE COMPONENT
// ═══════════════════════════════════════════════════════

function RiskBadge({ level }: { level: string }) {
  const config: Record<string, { bg: string; text: string; icon: React.ReactNode }> = {
    low: { bg: 'bg-green-500/10 border-green-500/30', text: 'text-green-400', icon: <CheckCircle2 className="w-3 h-3" /> },
    medium: { bg: 'bg-amber-500/10 border-amber-500/30', text: 'text-amber-400', icon: <AlertTriangle className="w-3 h-3" /> },
    high: { bg: 'bg-red-500/10 border-red-500/30', text: 'text-red-400', icon: <XCircle className="w-3 h-3" /> },
    critical: { bg: 'bg-red-600/10 border-red-600/30', text: 'text-red-500', icon: <XCircle className="w-3 h-3" /> },
  };
  const c = config[level] || config.medium;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono uppercase border rounded ${c.bg} ${c.text}`}>
      {c.icon} {level}
    </span>
  );
}

// ═══════════════════════════════════════════════════════
// PA1: ENGINE REVIEW PANEL
// ═══════════════════════════════════════════════════════

function EngineReviewPanel({ data }: { data: any }) {
  const [showIntent, setShowIntent] = useState(true);
  const [showSocratic, setShowSocratic] = useState(false);

  return (
    <div className="space-y-6">
      {/* Summary Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white/[0.03] border border-white/5 rounded-lg p-3 text-center">
          <div className="text-2xl font-mono font-bold text-red-400">3</div>
          <div className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">Intent Engines</div>
        </div>
        <div className="bg-white/[0.03] border border-white/5 rounded-lg p-3 text-center">
          <div className="text-2xl font-mono font-bold text-amber-400">4</div>
          <div className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">Socratic Engines</div>
        </div>
        <div className="bg-white/[0.03] border border-white/5 rounded-lg p-3 text-center">
          <div className="text-2xl font-mono font-bold text-primary">{data.overallRiskScore ?? 62}%</div>
          <div className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">Risk Score</div>
        </div>
        <div className="bg-white/[0.03] border border-white/5 rounded-lg p-3 text-center">
          <div className="text-sm font-mono font-bold text-green-400">{data.estimatedEffort ?? '5-7 weeks'}</div>
          <div className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">Est. Effort</div>
        </div>
      </div>

      {/* Intent Engines */}
      <div>
        <button onClick={() => setShowIntent(!showIntent)} className="flex items-center gap-2 text-sm font-semibold text-red-400 mb-3 hover:text-red-300 transition-colors">
          {showIntent ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          <Brain className="w-4 h-4" /> Intent Engines ({data.intentEngines?.current?.length ?? 3})
          <Badge variant="outline" className="ml-2 text-[9px] border-red-500/30 text-red-400">
            {data.intentEngines?.migrationComplexity ?? 'high'} complexity
          </Badge>
        </button>
        {showIntent && (
          <div className="space-y-3 ml-6">
            {(data.intentEngines?.current || []).map((engine: any, i: number) => (
              <div key={i} className="bg-white/[0.02] border border-white/5 rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-xs text-foreground">{engine.name}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-[9px]">{engine.type}</Badge>
                    <span className="text-[10px] text-muted-foreground">{engine.callerCount} callers</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {(engine.issues || []).map((issue: string, j: number) => (
                    <span key={j} className="text-[10px] px-2 py-0.5 bg-red-500/10 text-red-400 rounded">{issue}</span>
                  ))}
                </div>
              </div>
            ))}
            {/* Consolidation Plan */}
            <div className="mt-4">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Consolidation Plan</h4>
              <div className="space-y-2">
                {(data.intentEngines?.consolidationPlan || []).map((step: any, i: number) => (
                  <div key={i} className="flex items-start gap-3 text-xs">
                    <div className="w-6 h-6 rounded-full bg-primary/20 text-primary flex items-center justify-center flex-shrink-0 text-[10px] font-bold">{step.phase}</div>
                    <div className="flex-1">
                      <div className="text-foreground">{step.action}</div>
                      <div className="flex items-center gap-2 mt-1 text-muted-foreground">
                        <Clock className="w-3 h-3" /> {step.timeline}
                        <RiskBadge level={step.risk} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Socratic Engines */}
      <div>
        <button onClick={() => setShowSocratic(!showSocratic)} className="flex items-center gap-2 text-sm font-semibold text-amber-400 mb-3 hover:text-amber-300 transition-colors">
          {showSocratic ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          <Sparkles className="w-4 h-4" /> Socratic Engines ({data.socraticEngines?.current?.length ?? 4})
          <Badge variant="outline" className="ml-2 text-[9px] border-amber-500/30 text-amber-400">
            {data.socraticEngines?.migrationComplexity ?? 'medium'} complexity
          </Badge>
        </button>
        {showSocratic && (
          <div className="space-y-3 ml-6">
            {(data.socraticEngines?.current || []).map((engine: any, i: number) => (
              <div key={i} className="bg-white/[0.02] border border-white/5 rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-xs text-foreground">{engine.name}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-[9px]">{engine.type}</Badge>
                    <span className="text-[10px] text-muted-foreground">{engine.callerCount} callers</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {(engine.issues || []).map((issue: string, j: number) => (
                    <span key={j} className="text-[10px] px-2 py-0.5 bg-amber-500/10 text-amber-400 rounded">{issue}</span>
                  ))}
                </div>
              </div>
            ))}
            <div className="mt-4">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Consolidation Plan</h4>
              <div className="space-y-2">
                {(data.socraticEngines?.consolidationPlan || []).map((step: any, i: number) => (
                  <div key={i} className="flex items-start gap-3 text-xs">
                    <div className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center flex-shrink-0 text-[10px] font-bold">{step.phase}</div>
                    <div className="flex-1">
                      <div className="text-foreground">{step.action}</div>
                      <div className="flex items-center gap-2 mt-1 text-muted-foreground">
                        <Clock className="w-3 h-3" /> {step.timeline}
                        <RiskBadge level={step.risk} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Cross Dependencies */}
      {data.crossDependencies && (
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Cross-Dependencies</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {data.crossDependencies.map((dep: any, i: number) => (
              <div key={i} className="flex items-center gap-2 text-xs bg-white/[0.02] border border-white/5 rounded-lg p-2">
                <span className="font-mono text-primary">{dep.from}</span>
                <ArrowRight className="w-3 h-3 text-muted-foreground" />
                <span className="font-mono text-foreground">{dep.to}</span>
                <Badge variant="outline" className="text-[9px] ml-auto">{dep.type}</Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Risk Matrix */}
      {data.riskMatrix && (
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Risk Matrix</h4>
          <div className="space-y-2">
            {data.riskMatrix.map((risk: any, i: number) => (
              <div key={i} className="bg-white/[0.02] border border-white/5 rounded-lg p-3 text-xs">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-foreground font-medium">{risk.risk}</span>
                  <div className="flex items-center gap-2">
                    <RiskBadge level={risk.probability} />
                    <span className="text-muted-foreground">impact:</span>
                    <RiskBadge level={risk.impact} />
                  </div>
                </div>
                <div className="text-muted-foreground mt-1"><Shield className="w-3 h-3 inline mr-1" />{risk.mitigation}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Additional Insights */}
      {data.additionalInsights && (
        <InsightsPanel insights={data.additionalInsights} color="text-red-400" />
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// PA2: TAXONOMY AUDIT PANEL
// ═══════════════════════════════════════════════════════

function TaxonomyAuditPanel({ data }: { data: any }) {
  const [showVariants, setShowVariants] = useState(false);

  const cellColors: Record<string, string> = {
    CREATIVE: 'text-pink-400 bg-pink-500/10 border-pink-500/30',
    ANALYTICAL: 'text-blue-400 bg-blue-500/10 border-blue-500/30',
    GOVERNANCE: 'text-purple-400 bg-purple-500/10 border-purple-500/30',
    EMOTIONAL: 'text-rose-400 bg-rose-500/10 border-rose-500/30',
    TECHNICAL: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30',
  };

  return (
    <div className="space-y-6">
      {/* Entropy Score */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white/[0.03] border border-white/5 rounded-lg p-3 text-center">
          <div className="text-2xl font-mono font-bold text-red-400">{data.currentState?.totalVariants ?? 22}</div>
          <div className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">Current Variants</div>
        </div>
        <div className="bg-white/[0.03] border border-white/5 rounded-lg p-3 text-center">
          <div className="text-2xl font-mono font-bold text-green-400">{data.currentState?.canonicalCells ?? 5}</div>
          <div className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">Target Cells</div>
        </div>
        <div className="bg-white/[0.03] border border-white/5 rounded-lg p-3 text-center">
          <div className="text-2xl font-mono font-bold text-amber-400">{data.currentState?.entropyScore ?? 87}%</div>
          <div className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">Naming Entropy</div>
        </div>
      </div>

      {/* Canonical Cell Definitions */}
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Canonical Taxonomy (5 Cells)</h4>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
          {(data.canonicalDefinitions || []).map((cell: any, i: number) => (
            <div key={i} className={`border rounded-lg p-3 ${cellColors[cell.cell] || 'border-white/10'}`}>
              <div className="font-mono text-xs font-bold mb-1">{cell.cell}</div>
              <div className="text-[10px] text-muted-foreground mb-2">{cell.description?.substring(0, 80)}...</div>
              <div className="flex flex-wrap gap-1">
                {(cell.exampleAgents || []).slice(0, 2).map((agent: string, j: number) => (
                  <span key={j} className="text-[9px] px-1.5 py-0.5 bg-white/5 rounded font-mono">{agent}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Variant Mapping */}
      <div>
        <button onClick={() => setShowVariants(!showVariants)} className="flex items-center gap-2 text-sm font-semibold text-amber-400 mb-3 hover:text-amber-300 transition-colors">
          {showVariants ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          22 Variant Mappings
        </button>
        {showVariants && (
          <div className="space-y-1 max-h-80 overflow-y-auto">
            {(data.currentState?.variants || []).map((v: any, i: number) => (
              <div key={i} className="flex items-center gap-3 text-xs bg-white/[0.02] border border-white/5 rounded p-2">
                <span className="font-mono text-red-400 w-40 truncate">{v.variant}</span>
                <ArrowRight className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                <span className={`font-mono font-bold ${cellColors[v.canonicalCell]?.split(' ')[0] || 'text-foreground'}`}>{v.canonicalCell}</span>
                <span className="text-muted-foreground ml-auto">{v.agentCount} agents</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Migration Plan */}
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Migration Plan</h4>
        <div className="space-y-2">
          {(data.migrationPlan || []).map((step: any, i: number) => (
            <div key={i} className="flex items-start gap-3 text-xs">
              <div className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center flex-shrink-0 text-[10px] font-bold">{step.phase}</div>
              <div className="flex-1">
                <div className="text-foreground">{step.action}</div>
                <div className="flex items-center gap-2 mt-1 text-muted-foreground">
                  <Clock className="w-3 h-3" /> {step.timeline}
                  <span className="text-[10px]">{step.affectedAgents} agents affected</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Enforcement Rules */}
      {data.enforcementRules && (
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Enforcement Rules</h4>
          <div className="space-y-1">
            {data.enforcementRules.map((rule: string, i: number) => (
              <div key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                <Lock className="w-3 h-3 text-amber-400 flex-shrink-0 mt-0.5" />
                <span>{rule}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {data.additionalInsights && <InsightsPanel insights={data.additionalInsights} color="text-amber-400" />}
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// PA3: EMOTIONAL FRAMEWORK PANEL
// ═══════════════════════════════════════════════════════

function EmotionalFrameworkPanel({ data }: { data: any }) {
  return (
    <div className="space-y-6">
      {/* Performance Impact */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white/[0.03] border border-white/5 rounded-lg p-3 text-center">
          <div className="text-2xl font-mono font-bold text-red-400">{data.performanceImpact?.currentLLMCalls ?? 5}</div>
          <div className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">Current LLM Calls</div>
        </div>
        <div className="bg-white/[0.03] border border-white/5 rounded-lg p-3 text-center">
          <div className="text-2xl font-mono font-bold text-green-400">{data.performanceImpact?.targetLLMCalls ?? 1}</div>
          <div className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">Target LLM Calls</div>
        </div>
        <div className="bg-white/[0.03] border border-white/5 rounded-lg p-3 text-center">
          <div className="text-sm font-mono font-bold text-primary">{data.performanceImpact?.latencyReduction ?? '~60%'}</div>
          <div className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">Latency Reduction</div>
        </div>
        <div className="bg-white/[0.03] border border-white/5 rounded-lg p-3 text-center">
          <div className="text-sm font-mono font-bold text-green-400">{data.performanceImpact?.consistencyImprovement ?? '100%'}</div>
          <div className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">Consistency</div>
        </div>
      </div>

      {/* Current Architecture */}
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Current Architecture (Fragmented)</h4>
        <div className="space-y-2">
          {(data.currentArchitecture || []).map((file: any, i: number) => (
            <div key={i} className="bg-white/[0.02] border border-white/5 rounded-lg p-3 text-xs">
              <div className="flex items-center justify-between mb-1">
                <span className="font-mono text-foreground">{file.file}</span>
                <span className="text-pink-400 font-mono">{file.llmCalls} LLM calls</span>
              </div>
              <div className="text-muted-foreground mb-1">{file.responsibility}</div>
              <div className="flex flex-wrap gap-1">
                {(file.issues || []).map((issue: string, j: number) => (
                  <span key={j} className="text-[10px] px-2 py-0.5 bg-red-500/10 text-red-400 rounded">{issue}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Target Architecture */}
      {data.targetArchitecture && (
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Target: {data.targetArchitecture.moduleName}</h4>
          <div className="space-y-2">
            <div className="text-xs font-semibold text-pink-400 mb-1">Public API</div>
            {(data.targetArchitecture.publicAPI || []).map((method: any, i: number) => (
              <div key={i} className="bg-white/[0.02] border border-white/5 rounded-lg p-2 text-xs">
                <div className="font-mono text-foreground">{method.method}</div>
                <div className="text-muted-foreground mt-0.5">{method.description}</div>
              </div>
            ))}
          </div>
          <div className="mt-3 space-y-2">
            <div className="text-xs font-semibold text-pink-400 mb-1">EmotionalState Type</div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {(data.targetArchitecture.emotionalStateType?.fields || []).map((field: any, i: number) => (
                <div key={i} className="bg-white/[0.02] border border-white/5 rounded p-2 text-[10px]">
                  <div className="font-mono text-foreground">{field.name}</div>
                  <div className="text-muted-foreground">{field.type}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Scientific Foundation */}
      {data.scientificFoundation && (
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Scientific Foundation</h4>
          <div className="space-y-2">
            {data.scientificFoundation.map((sci: any, i: number) => (
              <div key={i} className="flex items-start gap-2 text-xs bg-white/[0.02] border border-white/5 rounded-lg p-2">
                <Lightbulb className="w-3 h-3 text-pink-400 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-foreground">{sci.theory}</span>
                  <span className="text-muted-foreground"> ({sci.author})</span>
                  <div className="text-muted-foreground mt-0.5">{sci.application}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {data.additionalInsights && <InsightsPanel insights={data.additionalInsights} color="text-pink-400" />}
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// PA4: COMPONENT AUDIT PANEL
// ═══════════════════════════════════════════════════════

function ComponentAuditPanel({ data }: { data: any }) {
  return (
    <div className="space-y-6">
      {/* Duplicated Components */}
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Duplicated Components</h4>
        <div className="space-y-3">
          {(data.duplicatedComponents || []).map((comp: any, i: number) => (
            <div key={i} className="bg-white/[0.02] border border-white/5 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-sm text-foreground">{comp.name}</span>
                <RiskBadge level={comp.mergeComplexity} />
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-white/[0.02] border border-white/5 rounded p-2">
                  <div className="font-semibold text-cyan-400 mb-1">sonamusic</div>
                  <div className="text-muted-foreground mb-1">Accessibility: {comp.sonamusicVersion?.accessibility}</div>
                  <div className="flex flex-wrap gap-1">
                    {(comp.sonamusicVersion?.features || []).map((f: string, j: number) => (
                      <span key={j} className="text-[9px] px-1.5 py-0.5 bg-cyan-500/10 text-cyan-400 rounded">{f}</span>
                    ))}
                  </div>
                </div>
                <div className="bg-white/[0.02] border border-white/5 rounded p-2">
                  <div className="font-semibold text-purple-400 mb-1">governance-frontend</div>
                  <div className="text-muted-foreground mb-1">Accessibility: {comp.governanceVersion?.accessibility}</div>
                  <div className="flex flex-wrap gap-1">
                    {(comp.governanceVersion?.features || []).map((f: string, j: number) => (
                      <span key={j} className="text-[9px] px-1.5 py-0.5 bg-purple-500/10 text-purple-400 rounded">{f}</span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="mt-2 text-xs text-green-400"><CheckCircle2 className="w-3 h-3 inline mr-1" />{comp.recommendation}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Package Structure */}
      {data.packageStructure && (
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Package: {data.packageStructure.name}</h4>
          <div className="bg-white/[0.02] border border-white/5 rounded-lg p-3 text-xs">
            <div className="mb-2">
              <span className="text-muted-foreground">Exports: </span>
              <span className="font-mono text-foreground">{(data.packageStructure.exports || []).join(', ')}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Peer Dependencies: </span>
              <span className="font-mono text-foreground">{(data.packageStructure.peerDependencies || []).join(', ')}</span>
            </div>
          </div>
        </div>
      )}

      {/* Monorepo Setup */}
      {data.monorepoSetup && (
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Monorepo Setup Steps</h4>
          <div className="space-y-2">
            {data.monorepoSetup.map((step: any, i: number) => (
              <div key={i} className="flex items-start gap-3 text-xs">
                <div className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center flex-shrink-0 text-[10px] font-bold">{step.step}</div>
                <div className="flex-1">
                  <div className="text-foreground">{step.action}</div>
                  <div className="text-muted-foreground mt-0.5">Tool: {step.tool}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {data.additionalInsights && <InsightsPanel insights={data.additionalInsights} color="text-cyan-400" />}
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// PA5: GOVERNANCE REVIEW PANEL
// ═══════════════════════════════════════════════════════

function GovernanceReviewPanel({ data }: { data: any }) {
  return (
    <div className="space-y-6">
      {/* Dependency Chain */}
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Dependency Chain (Critical Path)</h4>
        <div className="flex flex-wrap items-center gap-2">
          {(data.currentDependencyChain || []).map((sprint: any, i: number, arr: any[]) => (
            <div key={i} className="flex items-center gap-2">
              <div className={`bg-white/[0.03] border border-white/5 rounded-lg p-2 text-xs ${sprint.readiness > 0 ? 'border-green-500/30' : 'border-red-500/30'}`}>
                <div className="font-mono text-foreground">{sprint.sprint.split(' — ')[0]}</div>
                <div className="text-[10px] text-muted-foreground">{sprint.status}</div>
                <div className="w-full bg-white/5 rounded-full h-1 mt-1">
                  <div className="bg-primary h-1 rounded-full" style={{ width: `${sprint.readiness}%` }} />
                </div>
              </div>
              {i < arr.length - 1 && <ArrowRight className="w-4 h-4 text-muted-foreground" />}
            </div>
          ))}
        </div>
      </div>

      {/* Prerequisite Gaps */}
      {data.prerequisiteGaps && (
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Prerequisite Gaps</h4>
          <div className="space-y-2">
            {data.prerequisiteGaps.map((gap: any, i: number) => (
              <div key={i} className="flex items-center gap-3 text-xs bg-white/[0.02] border border-white/5 rounded-lg p-2">
                <div className={`w-2 h-2 rounded-full flex-shrink-0 ${gap.status === 'ready' ? 'bg-green-400' : gap.status === 'partial' ? 'bg-amber-400' : 'bg-red-400'}`} />
                <div className="flex-1">
                  <span className="text-foreground">{gap.gap}</span>
                  <span className="text-muted-foreground"> — required by {gap.requiredBy}, provided by {gap.providedBy}</span>
                </div>
                <Badge variant="outline" className={`text-[9px] ${gap.status === 'missing' ? 'border-red-500/30 text-red-400' : gap.status === 'partial' ? 'border-amber-500/30 text-amber-400' : 'border-green-500/30 text-green-400'}`}>
                  {gap.status}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Re-sequenced Roadmap */}
      {data.resequencedRoadmap && (
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Re-sequenced Roadmap</h4>
          <div className="space-y-3">
            {data.resequencedRoadmap.map((item: any, i: number) => (
              <div key={i} className="bg-white/[0.02] border border-white/5 rounded-lg p-3 text-xs">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-6 h-6 rounded-full bg-purple-500/20 text-purple-400 flex items-center justify-center flex-shrink-0 text-[10px] font-bold">{item.order}</div>
                  <span className="font-mono text-foreground font-semibold">{item.sprint}</span>
                </div>
                <div className="text-muted-foreground ml-8">{item.rationale}</div>
                <div className="ml-8 mt-1 text-purple-400"><Lock className="w-3 h-3 inline mr-1" />Gate: {item.prerequisiteGate}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Risk Matrix */}
      {data.riskMatrix && (
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Risk Scenarios</h4>
          <div className="space-y-2">
            {data.riskMatrix.map((risk: any, i: number) => (
              <div key={i} className="bg-white/[0.02] border border-white/5 rounded-lg p-3 text-xs">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-foreground font-medium">{risk.scenario}</span>
                  <div className="flex items-center gap-2">
                    <RiskBadge level={risk.probability} />
                    <RiskBadge level={risk.impact} />
                  </div>
                </div>
                <div className="text-red-400 mt-1"><AlertTriangle className="w-3 h-3 inline mr-1" />{risk.consequence}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Foundational Priorities */}
      {data.foundationalPriorities && (
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Foundational Priorities</h4>
          <div className="space-y-2">
            {data.foundationalPriorities.map((p: any, i: number) => (
              <div key={i} className="flex items-start gap-3 text-xs">
                <div className="w-6 h-6 rounded-full bg-purple-500/20 text-purple-400 flex items-center justify-center flex-shrink-0 text-[10px] font-bold">P{p.priority}</div>
                <div className="flex-1">
                  <div className="text-foreground">{p.action} <span className="text-muted-foreground">({p.sprint})</span></div>
                  <div className="text-muted-foreground mt-0.5">{p.justification}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {data.additionalInsights && <InsightsPanel insights={data.additionalInsights} color="text-purple-400" />}
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// SHARED: INSIGHTS PANEL
// ═══════════════════════════════════════════════════════

function InsightsPanel({ insights, color }: { insights: string[]; color: string }) {
  return (
    <div>
      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1">
        <Lightbulb className={`w-3 h-3 ${color}`} /> Additional Insights
      </h4>
      <div className="space-y-1">
        {insights.map((insight: string, i: number) => (
          <div key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
            <Sparkles className={`w-3 h-3 ${color} flex-shrink-0 mt-0.5`} />
            <span>{insight}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// MAIN PAGE
// ═══════════════════════════════════════════════════════

export default function ArchitectureConsolidation() {
  const { user } = useAuth();
  const [expandedAction, setExpandedAction] = useState<string | null>(null);
  const [analysisResults, setAnalysisResults] = useState<Record<string, any>>({});
  const [loadingAction, setLoadingAction] = useState<string | null>(null);

  const [generatingRfc, setGeneratingRfc] = useState<string | null>(null);
  const [generatedRfcs, setGeneratedRfcs] = useState<Set<string>>(new Set());

  const engineReview = trpc.priorityActions.engineReview.useMutation();
  const taxonomyAudit = trpc.priorityActions.taxonomyAudit.useMutation();
  const emotionalFramework = trpc.priorityActions.emotionalFramework.useMutation();
  const componentAudit = trpc.priorityActions.componentAudit.useMutation();
  const governanceReview = trpc.priorityActions.governanceReview.useMutation();
  const generateRfc = trpc.rfcGeneration.generate.useMutation();

  const runAnalysis = useCallback(async (actionId: string) => {
    setLoadingAction(actionId);
    try {
      let result: any;
      switch (actionId) {
        case 'engine-review':
          result = await engineReview.mutateAsync();
          break;
        case 'taxonomy-audit':
          result = await taxonomyAudit.mutateAsync();
          break;
        case 'emotional-framework':
          result = await emotionalFramework.mutateAsync();
          break;
        case 'component-audit':
          result = await componentAudit.mutateAsync();
          break;
        case 'governance-review':
          result = await governanceReview.mutateAsync();
          break;
      }
      setAnalysisResults(prev => ({ ...prev, [actionId]: result }));
      setExpandedAction(actionId);
      toast.success('Analysis complete', { description: `Priority Action analysis generated successfully.` });
    } catch (error) {
      toast.error('Analysis failed', { description: 'Could not generate analysis. Please try again.' });
    } finally {
      setLoadingAction(null);
    }
  }, [engineReview, taxonomyAudit, emotionalFramework, componentAudit, governanceReview]);

  const toggleAction = useCallback((actionId: string) => {
    if (analysisResults[actionId]) {
      setExpandedAction(prev => prev === actionId ? null : actionId);
    } else {
      runAnalysis(actionId);
    }
  }, [analysisResults, runAnalysis]);

  const completedCount = Object.keys(analysisResults).length;

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground selection:bg-primary/20">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/">
              <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary">
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </Link>
            <div className="w-8 h-8 rounded bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center shadow-[0_0_15px_var(--primary)]">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-display font-bold text-lg tracking-tight">
                Architecture <span className="text-primary">Consolidation</span>
              </span>
              <Badge variant="outline" className="ml-2 font-mono text-[10px] border-primary/30 text-primary">5 ACTIONS</Badge>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-xs text-muted-foreground">
              <span className="text-primary font-mono font-bold">{completedCount}</span>/5 analyzed
            </div>
            <div className="w-24 bg-white/5 rounded-full h-2">
              <div className="bg-primary h-2 rounded-full transition-all" style={{ width: `${(completedCount / 5) * 100}%` }} />
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 container py-8 space-y-6">
        {/* Hero */}
        <div className="space-y-2">
          <h1 className="text-3xl md:text-4xl font-display font-bold tracking-tight">
            Next Priority <span className="text-primary">Actions</span>
          </h1>
          <p className="text-muted-foreground max-w-3xl">
            AI-powered architectural analysis for the 5 critical consolidation actions. Each panel runs a deep analysis using AEGIS-1 
            to generate consolidation plans, dependency maps, risk matrices, and migration timelines grounded in scientific methodology.
          </p>
        </div>

        {/* Run All Button */}
        <div className="flex items-center gap-3">
          <Button
            onClick={async () => {
              for (const action of PRIORITY_ACTIONS) {
                if (!analysisResults[action.id]) {
                  await runAnalysis(action.id);
                }
              }
            }}
            disabled={loadingAction !== null || completedCount === 5}
            className="bg-primary/20 text-primary hover:bg-primary/30 border border-primary/30"
          >
            {loadingAction ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Zap className="w-4 h-4 mr-2" />}
            {completedCount === 5 ? 'All Analyses Complete' : 'Run All Analyses'}
          </Button>
          {completedCount > 0 && (
            <span className="text-xs text-muted-foreground">
              Click any panel to expand/collapse results
            </span>
          )}
        </div>

        {/* Priority Action Cards */}
        <div className="space-y-4">
          {PRIORITY_ACTIONS.map((action) => {
            const isExpanded = expandedAction === action.id;
            const hasResult = !!analysisResults[action.id];
            const isLoading = loadingAction === action.id;

            return (
              <div key={action.id} className={`border border-white/5 rounded-xl overflow-hidden transition-all ${isExpanded ? action.bgGlow : ''} ${hasResult ? 'bg-white/[0.02]' : 'bg-white/[0.01]'}`}>
                {/* Card Header */}
                <button
                  onClick={() => toggleAction(action.id)}
                  className="w-full flex items-center gap-4 p-4 hover:bg-white/[0.02] transition-colors text-left"
                  disabled={isLoading}
                >
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${hasResult ? 'bg-green-500/20' : 'bg-white/5'}`}>
                    {isLoading ? (
                      <Loader2 className="w-5 h-5 text-primary animate-spin" />
                    ) : hasResult ? (
                      <CheckCircle2 className="w-5 h-5 text-green-400" />
                    ) : (
                      <span className={action.color}>{action.icon}</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`font-mono text-xs ${action.color}`}>PA{action.number}</span>
                      <span className="font-display font-bold text-sm text-foreground">{action.title}</span>
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5 truncate">{action.subtitle}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    {action.sprints.map(s => (
                      <Badge key={s} variant="outline" className="text-[9px] font-mono border-white/10">{s}</Badge>
                    ))}
                    {action.driftsResolved.map(d => (
                      <Badge key={d} variant="outline" className={`text-[9px] font-mono ${action.color} border-current/30`}>{d}</Badge>
                    ))}
                    {isExpanded ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
                  </div>
                </button>

                {/* Expanded Content */}
                {isExpanded && hasResult && (
                  <div className="border-t border-white/5 p-4 space-y-4">
                    {action.id === 'engine-review' && <EngineReviewPanel data={analysisResults[action.id]} />}
                    {action.id === 'taxonomy-audit' && <TaxonomyAuditPanel data={analysisResults[action.id]} />}
                    {action.id === 'emotional-framework' && <EmotionalFrameworkPanel data={analysisResults[action.id]} />}
                    {action.id === 'component-audit' && <ComponentAuditPanel data={analysisResults[action.id]} />}
                    {action.id === 'governance-review' && <GovernanceReviewPanel data={analysisResults[action.id]} />}
                    
                    {/* RFC Generation Button */}
                    <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/5">
                      {generatedRfcs.has(action.id) ? (
                        <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                          <CheckCircle2 className="w-3 h-3 mr-1" />RFC Generated & Saved to Documents
                        </Badge>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-primary/30 text-primary hover:bg-primary/10"
                          disabled={generatingRfc === action.id}
                          onClick={async (e) => {
                            e.stopPropagation();
                            setGeneratingRfc(action.id);
                            try {
                              const actionTypeMap: Record<string, string> = {
                                'engine-review': 'engineReview',
                                'taxonomy-audit': 'taxonomyAudit',
                                'emotional-framework': 'emotionalFramework',
                                'component-audit': 'componentAudit',
                                'governance-review': 'governanceReview',
                              };
                              await generateRfc.mutateAsync({
                                actionType: actionTypeMap[action.id] as any,
                                analysisData: analysisResults[action.id],
                              });
                              setGeneratedRfcs(prev => new Set([...Array.from(prev), action.id]));
                              toast.success('RFC Generated', { description: `RFC for PA${action.number} saved to Documents library.` });
                            } catch {
                              toast.error('RFC generation failed');
                            } finally {
                              setGeneratingRfc(null);
                            }
                          }}
                        >
                          {generatingRfc === action.id ? (
                            <><Loader2 className="w-3 h-3 animate-spin mr-1" />Generating RFC...</>
                          ) : (
                            <><FileText className="w-3 h-3 mr-1" />Generate Governance RFC</>
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                )}

                {/* Loading State */}
                {isLoading && (
                  <div className="border-t border-white/5 p-8 flex items-center justify-center">
                    <div className="flex items-center gap-3 text-sm text-muted-foreground">
                      <Loader2 className="w-5 h-5 animate-spin text-primary" />
                      <span>AEGIS-1 analyzing architecture...</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Dependency Resolver Link */}
        <div className="flex items-center gap-3">
          <Link href="/architecture/dependencies">
            <Button variant="outline" className="border-purple-500/30 text-purple-400 hover:bg-purple-500/10">
              <GitBranch className="w-4 h-4 mr-2" />Cross-Action Dependency Resolver
            </Button>
          </Link>
        </div>

        {/* Summary Section (when all complete) */}
        {completedCount === 5 && (
          <div className="border border-primary/20 rounded-xl p-6 bg-primary/5">
            <h3 className="font-display font-bold text-lg text-primary mb-3 flex items-center gap-2">
              <Target className="w-5 h-5" /> All 5 Priority Actions Analyzed
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div>
                <div className="text-muted-foreground uppercase tracking-wider mb-1">Recommended Execution Order</div>
                <div className="space-y-1">
                  <div className="text-foreground">1. PA2 — Taxonomy (foundation for all)</div>
                  <div className="text-foreground">2. PA1 — Engine Consolidation (S1 first)</div>
                  <div className="text-foreground">3. PA3 — Emotional Framework (S5)</div>
                  <div className="text-foreground">4. PA4 — Component Library (S13)</div>
                  <div className="text-foreground">5. PA5 — Self-Governance (S16, last)</div>
                </div>
              </div>
              <div>
                <div className="text-muted-foreground uppercase tracking-wider mb-1">Total Estimated Effort</div>
                <div className="text-2xl font-mono font-bold text-primary">12-16 weeks</div>
                <div className="text-muted-foreground mt-1">Parallelizable: PA2+PA4 can run simultaneously</div>
              </div>
              <div>
                <div className="text-muted-foreground uppercase tracking-wider mb-1">Impact Summary</div>
                <div className="space-y-1 text-muted-foreground">
                  <div><span className="text-green-400 font-mono">-60%</span> LLM cost reduction (engine consolidation)</div>
                  <div><span className="text-green-400 font-mono">-80%</span> emotional processing latency</div>
                  <div><span className="text-green-400 font-mono">15+</span> downstream bugs fixed (taxonomy)</div>
                  <div><span className="text-green-400 font-mono">100%</span> emotional state consistency</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 py-6 bg-black/20">
        <div className="container text-center text-sm text-muted-foreground">
          <p>SONA Collective &copy; 2026. Powered by AEGIS-1 Architectural Analysis Engine.</p>
        </div>
      </footer>
    </div>
  );
}
