import { useAuth } from "@/_core/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { trpc } from "@/lib/trpc";
import { getWarningForTechItem, type WarningDescription } from "@/lib/warningDescriptions";
import { getTechDetail, findSimilarTech, type TechDetailDescription } from "@/lib/techDetailDescriptions";
import {
  Activity, ArrowLeft, Brain, CheckCircle2, AlertTriangle, XCircle,
  Package, Server, Database, Globe, Cpu, Shield, Layers, Loader2,
  RefreshCw, Plus, ExternalLink, Lightbulb, TrendingUp, Clock,
  Boxes, Code2, Wrench, Zap, Search, Copy, Check, Info,
  DollarSign, Ban, ArrowRightLeft, FileText, ChevronRight, Sparkles, CircleAlert
} from "lucide-react";
import { useState, useMemo, useCallback } from "react";
import { Link } from "wouter";
import { toast } from "sonner";

// ═══════════════════════════════════════════════════════
// TECH STACK DATA — SONA Collective Technology Inventory
// ═══════════════════════════════════════════════════════

type StackStatus = 'active' | 'planned' | 'deprecated' | 'evaluating' | 'critical';

interface TechItem {
  id: string;
  name: string;
  version?: string;
  category: 'core-framework' | 'ai-engine' | 'agent-infra' | 'database' | 'frontend' | 'devops' | 'service' | 'library';
  description: string;
  status: StackStatus;
  repo?: string;
  dependencies?: string[];
  relatedSprints?: string[];
  url?: string;
  notes?: string;
  risk?: 'low' | 'medium' | 'high' | 'critical';
}

const techStack: TechItem[] = [
  // Core Frameworks
  { id: 'node', name: 'Node.js', version: '22.x', category: 'core-framework', description: 'Server runtime for all SONA backend services', status: 'active', repo: 'sonamusic', risk: 'low', url: 'https://nodejs.org' },
  { id: 'react', name: 'React', version: '19.x', category: 'frontend', description: 'Frontend UI framework for all client applications', status: 'active', repo: 'all', risk: 'low', url: 'https://react.dev' },
  { id: 'typescript', name: 'TypeScript', version: '5.9', category: 'core-framework', description: 'Type-safe language across all repositories', status: 'active', repo: 'all', risk: 'low', url: 'https://typescriptlang.org' },
  { id: 'express', name: 'Express.js', version: '4.x', category: 'core-framework', description: 'HTTP server framework for API endpoints', status: 'active', repo: 'sonamusic', risk: 'low', url: 'https://expressjs.com' },
  { id: 'trpc', name: 'tRPC', version: '11.x', category: 'core-framework', description: 'End-to-end typesafe API layer (sprint tracker)', status: 'active', repo: 'sona-sprint-tracker', risk: 'low', url: 'https://trpc.io' },
  { id: 'vite', name: 'Vite', version: '7.x', category: 'devops', description: 'Build tool and dev server for frontend applications', status: 'active', repo: 'all', risk: 'low', url: 'https://vitejs.dev' },
  { id: 'tailwind', name: 'Tailwind CSS', version: '4.x', category: 'frontend', description: 'Utility-first CSS framework for styling', status: 'active', repo: 'all', risk: 'low', url: 'https://tailwindcss.com' },

  // AI & Agent Infrastructure
  { id: 'nexus-agent', name: 'Nexus.ai Agent', category: 'ai-engine', description: 'Model-agnostic LLM gateway — routes to any LLM engine (GPT, Claude, Gemini, local models)', status: 'active', repo: 'sonamusic', relatedSprints: ['S1'], risk: 'medium', notes: 'Central to S1 — unifying all LLM calls through Nexus' },
  { id: 'vora-engine', name: 'VORA Engine', category: 'ai-engine', description: 'Voice-Oriented Responsive Architecture — 8-dimensional emotional analysis engine', status: 'active', repo: 'sonamusic', relatedSprints: ['S2', 'S3', 'S4'], risk: 'medium', notes: '8 dimensions: valence, arousal, dominance, tension, novelty, complexity, familiarity, engagement' },
  { id: 'intent-engine', name: 'Intent Engine', category: 'ai-engine', description: 'Unified intent extraction from natural language — currently 3 parallel implementations (being consolidated)', status: 'critical', repo: 'sonamusic', relatedSprints: ['S1'], risk: 'critical', notes: 'DRIFT-3: 3 parallel engines need unification. S1 addresses this.' },
  { id: 'socratic-engine', name: 'Socratic Engine', category: 'ai-engine', description: 'Dialogue management via Socratic questioning — 4 implementations (3 active + 1 legacy PT)', status: 'active', repo: 'sonamusic', relatedSprints: ['S4'], risk: 'high', notes: 'DRIFT-5: 4 engines, 1 legacy in Portuguese without deprecation path' },
  { id: 'agent-orchestrator', name: 'Agent Orchestrator', category: 'agent-infra', description: 'Central coordination layer for all 38 autonomous agents', status: 'active', repo: 'sonamusic', relatedSprints: ['S7', 'S14'], risk: 'medium' },
  { id: 'maestro-squad', name: 'Maestro Squad Coordinator', category: 'agent-infra', description: 'Squad-level agent coordination for music creation workflows', status: 'active', repo: 'sonamusic', risk: 'low' },
  { id: 'swarm-healing', name: 'Swarm Healing Manager', category: 'agent-infra', description: 'Self-healing mechanism for agent failures and recovery', status: 'active', repo: 'sonamusic', relatedSprints: ['S14'], risk: 'medium' },
  { id: 'shared-ontology', name: 'Shared Ontology', category: 'agent-infra', description: 'Collective vocabulary and concept mapping for inter-agent communication', status: 'active', repo: 'sonamusic', relatedSprints: ['S12'], risk: 'medium', notes: '22 inconsistent Intelligence Cell names need canonical mapping' },
  { id: 'dynamic-registry', name: 'Dynamic Registry', category: 'agent-infra', description: 'Runtime agent registration and capability discovery', status: 'active', repo: 'sonamusic', relatedSprints: ['S7'], risk: 'low' },
  { id: 'event-bus', name: 'EventBus / SocraticEventBridge', category: 'agent-infra', description: 'Event-driven communication backbone for agent messaging', status: 'active', repo: 'sonamusic', risk: 'low' },
  { id: 'aegis-1', name: 'AEGIS-1 (AI Advisor)', category: 'ai-engine', description: 'Strategic AI advisor for the SONA Collective — powers insights, gap analysis, and prompt generation', status: 'active', repo: 'sona-sprint-tracker', risk: 'low' },

  // Database & Storage
  { id: 'tidb', name: 'TiDB / MySQL', category: 'database', description: 'Primary relational database for persistent data', status: 'active', repo: 'sona-sprint-tracker', risk: 'low' },
  { id: 's3', name: 'AWS S3', category: 'database', description: 'Object storage for files, images, and media assets', status: 'active', repo: 'all', risk: 'low' },

  // Frontend Libraries
  { id: 'shadcn', name: 'shadcn/ui', category: 'frontend', description: 'Component library built on Radix UI primitives', status: 'active', repo: 'all', risk: 'low', url: 'https://ui.shadcn.com' },
  { id: 'recharts', name: 'Recharts', category: 'frontend', description: 'Charting library for data visualization (velocity, progress)', status: 'active', repo: 'sona-sprint-tracker', risk: 'low', url: 'https://recharts.org' },
  { id: 'framer-motion', name: 'Framer Motion', category: 'frontend', description: 'Animation library for React components', status: 'active', repo: 'all', risk: 'low', url: 'https://www.framer.com/motion/' },
  { id: 'wouter', name: 'Wouter', category: 'frontend', description: 'Lightweight routing for React applications', status: 'active', repo: 'sona-sprint-tracker', risk: 'low' },

  // DevOps & Tools
  { id: 'drizzle', name: 'Drizzle ORM', category: 'devops', description: 'TypeScript ORM for database schema and migrations', status: 'active', repo: 'sona-sprint-tracker', risk: 'low', url: 'https://orm.drizzle.team' },
  { id: 'vitest', name: 'Vitest', category: 'devops', description: 'Testing framework for unit and integration tests', status: 'active', repo: 'sona-sprint-tracker', risk: 'low', url: 'https://vitest.dev' },
  { id: 'pnpm', name: 'pnpm', category: 'devops', description: 'Fast, disk space efficient package manager', status: 'active', repo: 'all', risk: 'low', url: 'https://pnpm.io' },

  // Planned / Evaluating
  { id: 'openapi-schema', name: 'OpenAPI Schema Registry', category: 'service', description: 'API contract validation and documentation — planned for S8', status: 'planned', relatedSprints: ['S8'], risk: 'low', notes: 'Insight-2: API contract drift risk needs formal schema registry' },
  { id: 'opentelemetry', name: 'OpenTelemetry', category: 'devops', description: 'Distributed tracing and observability — planned for S10', status: 'planned', relatedSprints: ['S10'], risk: 'low', notes: 'Insight-3: Current observability deficit needs addressing', url: 'https://opentelemetry.io' },
  { id: 'episodic-memory', name: 'Episodic Memory Store', category: 'agent-infra', description: 'Long-term agent memory with temporal context — planned for S6', status: 'planned', relatedSprints: ['S6'], risk: 'medium', notes: 'Insight-1: Agents lack persistent episodic memory' },
  { id: 'shared-component-lib', name: 'Shared Component Library', category: 'frontend', description: 'Unified UI component library across all repos — planned for S13', status: 'planned', relatedSprints: ['S13'], risk: 'low', notes: 'R4: 3 duplicated components across repos' },
];

const categoryConfig: Record<string, { label: string; icon: typeof Package; color: string; description: string }> = {
  'core-framework': { label: 'Core Framework', icon: Boxes, color: 'text-blue-400', description: 'Foundational technologies that power the entire SONA platform' },
  'ai-engine': { label: 'AI Engine', icon: Brain, color: 'text-purple-400', description: 'Artificial intelligence engines for understanding, creating, and analysing music' },
  'agent-infra': { label: 'Agent Infrastructure', icon: Cpu, color: 'text-cyan-400', description: 'Infrastructure for coordinating the 38 autonomous AI agents' },
  'database': { label: 'Database & Storage', icon: Database, color: 'text-green-400', description: 'Data persistence and file storage systems' },
  'frontend': { label: 'Frontend', icon: Globe, color: 'text-pink-400', description: 'User interface libraries and frameworks' },
  'devops': { label: 'DevOps & Tools', icon: Wrench, color: 'text-amber-400', description: 'Development tools, build systems, and deployment infrastructure' },
  'service': { label: 'Service', icon: Server, color: 'text-orange-400', description: 'External services and API integrations' },
  'library': { label: 'Library', icon: Code2, color: 'text-slate-400', description: 'Utility libraries and shared code packages' },
};

const statusConfig: Record<StackStatus, { label: string; color: string; bgColor: string; icon: typeof CheckCircle2; description: string }> = {
  active: { label: 'Active', color: 'text-green-400', bgColor: 'bg-green-500/10', icon: CheckCircle2, description: 'Currently in production and actively maintained' },
  planned: { label: 'Planned', color: 'text-blue-400', bgColor: 'bg-blue-500/10', icon: Clock, description: 'Scheduled for implementation in a future sprint' },
  deprecated: { label: 'Deprecated', color: 'text-red-400', bgColor: 'bg-red-500/10', icon: XCircle, description: 'Being phased out — should not be used for new features' },
  evaluating: { label: 'Evaluating', color: 'text-amber-400', bgColor: 'bg-amber-500/10', icon: Search, description: 'Under evaluation to determine if it fits the project needs' },
  critical: { label: 'Critical Issue', color: 'text-red-400', bgColor: 'bg-red-500/10', icon: AlertTriangle, description: 'Has a critical issue that needs immediate attention' },
};

const riskConfig: Record<string, { color: string; bgColor: string; description: string }> = {
  low: { color: 'text-green-400', bgColor: 'bg-green-500/10', description: 'Low risk — stable and well-tested' },
  medium: { color: 'text-amber-400', bgColor: 'bg-amber-500/10', description: 'Medium risk — some known issues or incomplete calibration' },
  high: { color: 'text-orange-400', bgColor: 'bg-orange-500/10', description: 'High risk — significant issues that affect reliability' },
  critical: { color: 'text-red-400', bgColor: 'bg-red-500/10', description: 'Critical risk — blocking issue that needs immediate resolution' },
};

// ═══════════════════════════════════════════════════════
// WARNING POPUP COMPONENT
// ═══════════════════════════════════════════════════════

function WarningPopup({ item }: { item: TechItem }) {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'simple' | 'tech'>('simple');
  const warning = getWarningForTechItem(item.id);

  if (!warning) {
    // Fallback for items with risk but no detailed warning description
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="cursor-help">
            <AlertTriangle className={cn("w-4 h-4 shrink-0", riskConfig[item.risk || 'medium'].color)} />
          </div>
        </TooltipTrigger>
        <TooltipContent side="left" className="max-w-xs">
          <p className="text-xs font-bold mb-1">{item.name} — {(item.risk || 'medium').toUpperCase()} RISK</p>
          <p className="text-xs">{item.notes || item.description}</p>
        </TooltipContent>
      </Tooltip>
    );
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(warning.manusPrompt);
    setCopied(true);
    toast.success('Manus instruction copied to clipboard');
    setTimeout(() => setCopied(false), 3000);
  };

  const severityColors = {
    critical: 'border-red-500/40 bg-red-500/5',
    high: 'border-orange-500/40 bg-orange-500/5',
    medium: 'border-amber-500/40 bg-amber-500/5',
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className="cursor-pointer hover:scale-110 transition-transform focus:outline-none focus:ring-2 focus:ring-primary/50 rounded">
          <AlertTriangle className={cn("w-4 h-4 shrink-0 animate-pulse", riskConfig[item.risk || 'medium'].color)} />
        </button>
      </PopoverTrigger>
      <PopoverContent side="left" align="start" className={cn("w-[420px] max-h-[500px] overflow-y-auto p-0 border-2", severityColors[warning.severity])}>
        {/* Header */}
        <div className="p-4 border-b border-white/10">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className={cn("w-5 h-5", riskConfig[item.risk || 'medium'].color)} />
            <h3 className="font-bold text-sm text-foreground">{warning.title}</h3>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className={cn("text-[10px]", 
              warning.severity === 'critical' ? 'text-red-400 border-red-500/30 bg-red-500/10' :
              warning.severity === 'high' ? 'text-orange-400 border-orange-500/30 bg-orange-500/10' :
              'text-amber-400 border-amber-500/30 bg-amber-500/10'
            )}>
              {warning.severity.toUpperCase()}
            </Badge>
            <Badge variant="outline" className="text-[10px] border-white/10 text-muted-foreground">
              ~{warning.estimatedEffort}
            </Badge>
            {warning.relatedDrifts.map(d => (
              <Badge key={d} variant="outline" className="text-[10px] border-red-500/20 text-red-400">{d}</Badge>
            ))}
            {warning.relatedSprints.map(s => (
              <Link key={s} href={`/sprint/${s}`}>
                <Badge variant="outline" className="text-[10px] border-primary/30 text-primary cursor-pointer hover:bg-primary/10">{s}</Badge>
              </Link>
            ))}
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-white/10">
          <button
            onClick={() => setActiveTab('simple')}
            className={cn(
              "flex-1 py-2 text-xs font-medium transition-colors",
              activeTab === 'simple' ? 'text-primary border-b-2 border-primary bg-primary/5' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <Info className="w-3 h-3 inline mr-1" />
            Simple Explanation
          </button>
          <button
            onClick={() => setActiveTab('tech')}
            className={cn(
              "flex-1 py-2 text-xs font-medium transition-colors",
              activeTab === 'tech' ? 'text-cyan-400 border-b-2 border-cyan-400 bg-cyan-500/5' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <Code2 className="w-3 h-3 inline mr-1" />
            Technical Details
          </button>
        </div>

        {/* Content */}
        <div className="p-4">
          {activeTab === 'simple' ? (
            <p className="text-sm text-muted-foreground leading-relaxed">{warning.nonTechExplanation}</p>
          ) : (
            <p className="text-sm text-muted-foreground leading-relaxed font-mono">{warning.techExplanation}</p>
          )}
        </div>

        {/* Manus Fix Prompt */}
        <div className="p-4 border-t border-white/10 bg-primary/5">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-bold text-primary flex items-center gap-1">
              <Zap className="w-3 h-3" />
              Manus Fix Instruction
            </h4>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopy}
              className="h-6 text-[10px] border-primary/30 text-primary hover:bg-primary/10"
            >
              {copied ? <><Check className="w-3 h-3 mr-1" />Copied</> : <><Copy className="w-3 h-3 mr-1" />Copy Prompt</>}
            </Button>
          </div>
          <div className="bg-black/30 rounded-lg p-3 max-h-32 overflow-y-auto">
            <pre className="text-[11px] text-muted-foreground whitespace-pre-wrap font-mono leading-relaxed">
              {warning.manusPrompt.substring(0, 300)}...
            </pre>
          </div>
          <p className="text-[10px] text-muted-foreground mt-2 italic">
            Copy the full prompt and paste it into a new Manus conversation to get step-by-step resolution guidance.
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
}

// ═══════════════════════════════════════════════════════
// TECH DETAIL MODAL
// ═══════════════════════════════════════════════════════

function TechDetailModal({ item, detail }: { item: TechItem; detail: TechDetailDescription }) {
  const [activeTab, setActiveTab] = useState<'simple' | 'tech'>('simple');
  const cat = categoryConfig[item.category] || categoryConfig['library'];
  const status = statusConfig[item.status];
  const CatIcon = cat.icon;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center", cat.color === 'text-blue-400' ? 'bg-blue-500/10' : cat.color === 'text-purple-400' ? 'bg-purple-500/10' : cat.color === 'text-cyan-400' ? 'bg-cyan-500/10' : cat.color === 'text-green-400' ? 'bg-green-500/10' : cat.color === 'text-pink-400' ? 'bg-pink-500/10' : cat.color === 'text-amber-400' ? 'bg-amber-500/10' : 'bg-orange-500/10')}>
          <CatIcon className={cn("w-5 h-5", cat.color)} />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-display font-bold text-lg">{item.name}</span>
            {item.version && <Badge variant="outline" className="text-[10px] font-mono border-white/10">{item.version}</Badge>}
          </div>
          <p className="text-xs text-muted-foreground">{cat.label} · {status.label}</p>
        </div>
      </div>

      {/* Purpose */}
      <div className="glass-panel rounded-lg p-3">
        <h4 className="text-xs font-bold text-primary flex items-center gap-1.5 mb-1">
          <Sparkles className="w-3.5 h-3.5" />
          Purpose
        </h4>
        <p className="text-sm text-foreground">{detail.purpose}</p>
      </div>

      {/* Tab Switcher: Simple / Technical */}
      <div className="flex border-b border-white/10">
        <button
          onClick={() => setActiveTab('simple')}
          className={cn(
            "flex-1 py-2 text-xs font-medium transition-colors",
            activeTab === 'simple' ? 'text-primary border-b-2 border-primary bg-primary/5' : 'text-muted-foreground hover:text-foreground'
          )}
        >
          <Info className="w-3 h-3 inline mr-1" />
          Non-Technical
        </button>
        <button
          onClick={() => setActiveTab('tech')}
          className={cn(
            "flex-1 py-2 text-xs font-medium transition-colors",
            activeTab === 'tech' ? 'text-cyan-400 border-b-2 border-cyan-400 bg-cyan-500/5' : 'text-muted-foreground hover:text-foreground'
          )}
        >
          <Code2 className="w-3 h-3 inline mr-1" />
          Technical
        </button>
      </div>

      <div className="p-1">
        {activeTab === 'simple' ? (
          <p className="text-sm text-muted-foreground leading-relaxed">{detail.nonTechExplanation}</p>
        ) : (
          <p className="text-sm text-muted-foreground leading-relaxed font-mono">{detail.techExplanation}</p>
        )}
      </div>

      {/* Cost Info */}
      <div className="glass-panel rounded-lg p-3">
        <h4 className="text-xs font-bold text-green-400 flex items-center gap-1.5 mb-1">
          <DollarSign className="w-3.5 h-3.5" />
          Cost
        </h4>
        <p className="text-sm text-muted-foreground">{detail.costInfo}</p>
      </div>

      {/* Limitations */}
      <div className="glass-panel rounded-lg p-3">
        <h4 className="text-xs font-bold text-amber-400 flex items-center gap-1.5 mb-2">
          <CircleAlert className="w-3.5 h-3.5" />
          Limitations
        </h4>
        <ul className="space-y-1">
          {detail.limitations.map((lim, i) => (
            <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
              <Ban className="w-3 h-3 text-amber-400/60 mt-0.5 shrink-0" />
              {lim}
            </li>
          ))}
        </ul>
      </div>

      {/* What Happens If Stopped */}
      <div className="glass-panel rounded-lg p-3 border border-red-500/20">
        <h4 className="text-xs font-bold text-red-400 flex items-center gap-1.5 mb-1">
          <XCircle className="w-3.5 h-3.5" />
          If Stopped / Removed
        </h4>
        <p className="text-sm text-muted-foreground">{detail.ifStopped}</p>
      </div>

      {/* Alternatives */}
      <div className="glass-panel rounded-lg p-3">
        <h4 className="text-xs font-bold text-blue-400 flex items-center gap-1.5 mb-2">
          <ArrowRightLeft className="w-3.5 h-3.5" />
          Alternatives
        </h4>
        <div className="flex flex-wrap gap-1.5">
          {detail.alternatives.map((alt, i) => (
            <Badge key={i} variant="outline" className="text-[10px] border-blue-500/20 text-blue-400">{alt}</Badge>
          ))}
        </div>
      </div>

      {/* Setup Instructions (if available) */}
      {detail.setupInstructions && (
        <div className="glass-panel rounded-lg p-3">
          <h4 className="text-xs font-bold text-purple-400 flex items-center gap-1.5 mb-2">
            <FileText className="w-3.5 h-3.5" />
            Setup Instructions
          </h4>
          <ScrollArea className="max-h-48">
            <pre className="text-[11px] text-muted-foreground whitespace-pre-wrap font-mono leading-relaxed">{detail.setupInstructions}</pre>
          </ScrollArea>
        </div>
      )}

      {/* Related Sprints & Docs */}
      <div className="flex items-center gap-2 flex-wrap">
        {item.relatedSprints?.map(s => (
          <Link key={s} href={`/sprint/${s}`}>
            <Badge variant="outline" className="text-[10px] border-primary/30 text-primary cursor-pointer hover:bg-primary/10">{s}</Badge>
          </Link>
        ))}
        {item.url && (
          <a href={item.url} target="_blank" rel="noopener noreferrer">
            <Badge variant="outline" className="text-[10px] border-white/10 text-muted-foreground hover:text-primary cursor-pointer">
              <ExternalLink className="w-3 h-3 mr-1" />
              Docs
            </Badge>
          </a>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// TECH ITEM CARD (clickable — opens detail modal)
// ═══════════════════════════════════════════════════════

function TechItemCard({ item }: { item: TechItem }) {
  const cat = categoryConfig[item.category] || categoryConfig['library'];
  const status = statusConfig[item.status];
  const risk = riskConfig[item.risk || 'low'];
  const CatIcon = cat.icon;
  const StatusIcon = status.icon;
  const detail = getTechDetail(item.id);

  const cardContent = (
    <Card className={cn("glass-card overflow-hidden group hover:border-primary/30 transition-all", detail && "cursor-pointer")}>
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-2">
            <CatIcon className={cn("w-4 h-4", cat.color)} />
            <CardTitle className="text-sm font-display">{item.name}</CardTitle>
            {item.version && (
              <Badge variant="outline" className="text-[10px] h-5 font-mono border-white/10">{item.version}</Badge>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <Badge variant="outline" className={cn("text-[10px] h-5", status.color, status.bgColor)}>
              <StatusIcon className="w-3 h-3 mr-0.5" />
              {status.label}
            </Badge>
            {item.risk && item.risk !== 'low' && (
              <Badge variant="outline" className={cn("text-[10px] h-5", risk.color, risk.bgColor)}>
                {item.risk.toUpperCase()} RISK
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        <p className="text-xs text-muted-foreground line-clamp-2">{item.description}</p>
        
        {item.notes && (
          <p className="text-xs text-amber-400/80 italic">{item.notes}</p>
        )}

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 flex-wrap">
            {item.repo && (
              <Badge variant="outline" className="text-[9px] h-4 border-white/10 text-muted-foreground">{item.repo}</Badge>
            )}
            {item.relatedSprints?.map(s => (
              <Badge key={s} variant="outline" className="text-[9px] h-4 border-primary/30 text-primary">{s}</Badge>
            ))}
            {item.url && (
              <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary" onClick={e => e.stopPropagation()}>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
          {detail && (
            <ChevronRight className="w-4 h-4 text-muted-foreground/50 group-hover:text-primary transition-colors" />
          )}
        </div>
      </CardContent>
    </Card>
  );

  if (!detail) return cardContent;

  return (
    <Dialog>
      <DialogTrigger asChild>
        {cardContent}
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto bg-background border-white/10">
        <DialogHeader>
          <DialogTitle className="sr-only">{item.name} Details</DialogTitle>
          <DialogDescription className="sr-only">Detailed information about {item.name}</DialogDescription>
        </DialogHeader>
        <TechDetailModal item={item} detail={detail} />
      </DialogContent>
    </Dialog>
  );
}

// ═══════════════════════════════════════════════════════
// INSIGHT CARD WITH INTEGRATION IMPACT ANALYSIS
// ═══════════════════════════════════════════════════════

function InsightCardWithImpact({ insight }: { insight: any }) {
  const [showImpact, setShowImpact] = useState(false);
  const [impactData, setImpactData] = useState<any>(null);
  const [copied, setCopied] = useState(false);

  const impactMutation = trpc.aiInsights.analyzeIntegrationImpact.useMutation({
    onSuccess: (data) => {
      setImpactData(data);
      setShowImpact(true);
    },
    onError: () => toast.error('Impact analysis failed. Please try again.'),
  });

  const handleAnalyzeImpact = () => {
    // Extract sprint references from the recommendation text
    const sprintMatches = (insight.recommendation + ' ' + insight.analysis).match(/S\d+/g) || [];
    const affectedSprints = Array.from(new Set(sprintMatches));

    impactMutation.mutate({
      recommendationTitle: insight.title,
      recommendationAnalysis: insight.analysis,
      recommendationText: insight.recommendation,
      severity: insight.severity || 'medium',
      affectedSprints: affectedSprints.length > 0 ? affectedSprints : ['S1', 'S4'],
      scientificBasis: insight.scientificBasis || '',
    });
  };

  const handleCopyPrompt = (prompt: string) => {
    navigator.clipboard.writeText(prompt);
    setCopied(true);
    toast.success('Anti-drift prompt copied to clipboard!');
    setTimeout(() => setCopied(false), 3000);
  };

  const getAlignmentColor = (score: number) => {
    if (score >= 50) return 'text-green-400';
    if (score >= 20) return 'text-emerald-400';
    if (score >= 0) return 'text-amber-400';
    if (score >= -30) return 'text-orange-400';
    return 'text-red-400';
  };

  const getVerdictBadge = (verdict: string) => {
    const map: Record<string, { color: string; label: string }> = {
      'ALIGNS': { color: 'text-green-400 bg-green-500/10', label: 'ALIGNS' },
      'PARTIAL_DRIFT': { color: 'text-amber-400 bg-amber-500/10', label: 'PARTIAL DRIFT' },
      'HIGH_DRIFT': { color: 'text-orange-400 bg-orange-500/10', label: 'HIGH DRIFT' },
      'CRITICAL_DRIFT': { color: 'text-red-400 bg-red-500/10', label: 'CRITICAL DRIFT' },
    };
    return map[verdict] || map['PARTIAL_DRIFT'];
  };

  return (
    <Card className="glass-card">
      <CardContent className="pt-4 space-y-2">
        {/* Original insight content */}
        <div className="flex items-start justify-between">
          <h4 className="text-sm font-bold text-foreground flex items-center gap-1.5">
            <Lightbulb className="w-4 h-4 text-amber-400" />
            {insight.title}
          </h4>
          <Badge variant="outline" className={cn("text-[10px]",
            insight.severity === 'critical' ? "text-red-400 bg-red-500/10" :
            insight.severity === 'high' ? "text-orange-400 bg-orange-500/10" :
            "text-amber-400 bg-amber-500/10"
          )}>
            {insight.severity}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">{insight.analysis}</p>
        <div className="glass-panel rounded p-3 mt-2">
          <p className="text-xs text-primary"><strong>Recommendation:</strong> {insight.recommendation}</p>
        </div>
        <p className="text-[10px] text-purple-400/70 italic">{insight.scientificBasis}</p>

        {/* Analyze Integration Impact Button */}
        <div className="flex items-center gap-2 pt-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                onClick={handleAnalyzeImpact}
                disabled={impactMutation.isPending}
                className="border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 text-xs"
              >
                {impactMutation.isPending ? (
                  <><Loader2 className="w-3 h-3 mr-1.5 animate-spin" />Analyzing Impact...</>
                ) : (
                  <><TrendingUp className="w-3 h-3 mr-1.5" />Analyze Integration Impact</>
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-xs">
              <p className="text-xs">Analyses whether integrating this recommendation into the current SSoT roadmap creates alignment or drift, and generates an anti-drift prompt for Manus with full context</p>
            </TooltipContent>
          </Tooltip>

          {impactData && !showImpact && (
            <Button variant="ghost" size="sm" onClick={() => setShowImpact(true)} className="text-xs text-muted-foreground">
              Show Analysis
            </Button>
          )}
          {showImpact && (
            <Button variant="ghost" size="sm" onClick={() => setShowImpact(false)} className="text-xs text-muted-foreground">
              Hide Analysis
            </Button>
          )}
        </div>

        {/* Impact Analysis Panel */}
        {showImpact && impactData && (
          <div className="mt-3 space-y-3 border-t border-white/5 pt-3">
            {/* Alignment Score */}
            <div className="glass-panel rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <h5 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-cyan-400" />
                  Alignment Assessment
                </h5>
                <div className="flex items-center gap-2">
                  <span className={cn("text-lg font-mono font-bold", getAlignmentColor(impactData.alignmentScore))}>
                    {impactData.alignmentScore > 0 ? '+' : ''}{impactData.alignmentScore}
                  </span>
                  <Badge variant="outline" className={cn("text-[9px]", getVerdictBadge(impactData.alignmentVerdict).color)}>
                    {getVerdictBadge(impactData.alignmentVerdict).label}
                  </Badge>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">{impactData.overallAssessment}</p>
            </div>

            {/* Impacted Sprints */}
            {impactData.impactedSprints?.length > 0 && (
              <div className="glass-panel rounded-lg p-3">
                <h5 className="text-xs font-bold text-foreground mb-2 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-purple-400" />
                  Sprint Impact Map
                </h5>
                <div className="space-y-1.5">
                  {impactData.impactedSprints.map((s: any, idx: number) => (
                    <div key={idx} className="flex items-start gap-2 text-xs">
                      <Badge variant="outline" className={cn("text-[9px] shrink-0",
                        s.impact === 'positive' ? 'text-green-400 bg-green-500/10' :
                        s.impact === 'negative' ? 'text-red-400 bg-red-500/10' :
                        'text-gray-400 bg-gray-500/10'
                      )}>
                        {s.sprintId}
                      </Badge>
                      <span className="text-muted-foreground">{s.explanation}</span>
                      {s.suggestedAction === 'add_task' && s.newTaskTitle && (
                        <Badge variant="outline" className="text-[8px] text-cyan-400 bg-cyan-500/10 shrink-0">+task</Badge>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Drift Risks */}
            {impactData.driftRisks?.length > 0 && (
              <div className="glass-panel rounded-lg p-3">
                <h5 className="text-xs font-bold text-foreground mb-2 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-orange-400" />
                  Drift Risks
                </h5>
                <div className="space-y-1.5">
                  {impactData.driftRisks.map((r: any, idx: number) => (
                    <div key={idx} className="text-xs">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className={cn("text-[9px]",
                          r.severity === 'high' || r.severity === 'critical' ? 'text-red-400 bg-red-500/10' :
                          r.severity === 'medium' ? 'text-orange-400 bg-orange-500/10' :
                          'text-amber-400 bg-amber-500/10'
                        )}>{r.severity}</Badge>
                        <span className="text-muted-foreground">{r.risk}</span>
                      </div>
                      <p className="text-[10px] text-green-400/70 ml-12 mt-0.5">Mitigation: {r.mitigation}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Integration Strategy */}
            <div className="glass-panel rounded-lg p-3">
              <h5 className="text-xs font-bold text-foreground mb-1 flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5 text-emerald-400" />
                Integration Strategy
              </h5>
              <Badge variant="outline" className="text-[10px] text-emerald-400 bg-emerald-500/10">
                {impactData.integrationStrategy?.replace(/_/g, ' ').toUpperCase()}
              </Badge>
              {impactData.extraSprintProposal?.needed && (
                <div className="mt-2 p-2 rounded bg-purple-500/5 border border-purple-500/20">
                  <p className="text-xs font-bold text-purple-400">Extra Sprint: {impactData.extraSprintProposal.title}</p>
                  <p className="text-[10px] text-muted-foreground mt-1">{impactData.extraSprintProposal.rationale}</p>
                  {impactData.extraSprintProposal.tasks?.length > 0 && (
                    <ul className="mt-1 space-y-0.5">
                      {impactData.extraSprintProposal.tasks.map((t: string, idx: number) => (
                        <li key={idx} className="text-[10px] text-purple-300/70 flex items-start gap-1">
                          <span className="text-purple-400 mt-0.5">•</span> {t}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* Anti-Drift Guards & Verification */}
            <div className="grid grid-cols-2 gap-3">
              <div className="glass-panel rounded-lg p-3">
                <h5 className="text-[10px] font-bold text-red-400 mb-1.5 flex items-center gap-1">
                  <Shield className="w-3 h-3" /> Anti-Drift Guards
                </h5>
                <ul className="space-y-0.5">
                  {impactData.antiDriftGuards?.map((g: string, idx: number) => (
                    <li key={idx} className="text-[10px] text-muted-foreground flex items-start gap-1">
                      <XCircle className="w-2.5 h-2.5 text-red-400/60 mt-0.5 shrink-0" /> {g}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="glass-panel rounded-lg p-3">
                <h5 className="text-[10px] font-bold text-green-400 mb-1.5 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Verification Checklist
                </h5>
                <ul className="space-y-0.5">
                  {impactData.verificationChecklist?.map((v: string, idx: number) => (
                    <li key={idx} className="text-[10px] text-muted-foreground flex items-start gap-1">
                      <CheckCircle2 className="w-2.5 h-2.5 text-green-400/60 mt-0.5 shrink-0" /> {v}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Scientific Rationale */}
            <p className="text-[10px] text-purple-400/60 italic">{impactData.scientificRationale}</p>

            {/* Manus Anti-Drift Prompt */}
            <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/5 p-3">
              <div className="flex items-center justify-between mb-2">
                <h5 className="text-xs font-bold text-cyan-400 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5" />
                  Anti-Drift Manus Prompt
                </h5>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleCopyPrompt(impactData.manusPrompt)}
                      className="border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 text-xs h-7"
                    >
                      {copied ? <><Check className="w-3 h-3 mr-1" />Copied!</> : <><Copy className="w-3 h-3 mr-1" />Copy Prompt</>}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent><p className="text-xs">Copy this anti-drift prompt to paste into Manus dialogue. It contains full context to prevent drift and close gaps.</p></TooltipContent>
                </Tooltip>
              </div>
              <ScrollArea className="max-h-48">
                <pre className="text-[11px] text-cyan-200/80 whitespace-pre-wrap font-mono leading-relaxed">{impactData.manusPrompt}</pre>
              </ScrollArea>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ═══════════════════════════════════════════════════════
// AI STACK ANALYSIS
// ═══════════════════════════════════════════════════════

function AIStackAnalysis() {
  const [analysis, setAnalysis] = useState<any>(null);
  const analyzeMutation = trpc.aiInsights.analyze.useMutation({
    onSuccess: (data) => setAnalysis(data),
  });

  const handleAnalyze = () => {
    const stackSummary = techStack.map(t => `${t.name} (${t.status}, risk: ${t.risk || 'low'}): ${t.description}`).join('\n');
    analyzeMutation.mutate({
      sprintContext: `Tech Stack Analysis Request:\n${stackSummary}`,
      focusArea: 'architecture',
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-display font-bold flex items-center gap-2">
          <Brain className="w-5 h-5 text-purple-400" />
          AI Stack Recommendations
        </h3>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              onClick={handleAnalyze}
              disabled={analyzeMutation.isPending}
              className="border-purple-500/30 text-purple-400 hover:bg-purple-500/10"
            >
              {analyzeMutation.isPending ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Analyzing...</>
              ) : (
                <><Brain className="w-4 h-4 mr-2" />Analyze Stack</>
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent><p className="text-xs">Ask AEGIS-1 to analyse the entire tech stack and provide risk assessment, maturity scoring, and recommendations</p></TooltipContent>
        </Tooltip>
      </div>

      {analysis ? (
        <div className="space-y-4">
          <div className="glass-panel rounded-lg p-4">
            <p className="text-sm text-foreground">{analysis.overallAssessment}</p>
            <div className="flex items-center gap-4 mt-3">
              <Tooltip>
                <TooltipTrigger>
                  <Badge variant="outline" className={cn("text-xs",
                    analysis.riskScore > 60 ? "text-red-400 bg-red-500/10" :
                    analysis.riskScore > 30 ? "text-amber-400 bg-amber-500/10" :
                    "text-green-400 bg-green-500/10"
                  )}>
                    Risk Score: {analysis.riskScore}/100
                  </Badge>
                </TooltipTrigger>
                <TooltipContent><p className="text-xs">Overall risk score based on the number and severity of issues across all technologies</p></TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger>
                  <Badge variant="outline" className="text-xs text-purple-400 bg-purple-500/10">
                    Maturity: {analysis.maturityLevel}
                  </Badge>
                </TooltipTrigger>
                <TooltipContent><p className="text-xs">How mature and production-ready the overall tech stack is</p></TooltipContent>
              </Tooltip>
            </div>
          </div>

          {analysis.insights?.map((insight: any, i: number) => (
            <InsightCardWithImpact key={i} insight={insight} />
          ))}

          {analysis.nextPriorityActions?.length > 0 && (
            <div className="glass-panel rounded-lg p-4">
              <h4 className="text-sm font-bold text-primary mb-2 flex items-center gap-1.5">
                <Zap className="w-4 h-4" />
                Priority Actions
              </h4>
              <ul className="space-y-1">
                {analysis.nextPriorityActions.map((action: string, i: number) => (
                  <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                    <TrendingUp className="w-3 h-3 text-primary mt-0.5 shrink-0" />
                    {action}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : !analyzeMutation.isPending ? (
        <div className="glass-panel rounded-lg p-8 text-center">
          <Brain className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">Click "Analyze Stack" to get AI-powered recommendations for your technology stack</p>
        </div>
      ) : null}
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// PRODUCT SUGGESTION ENGINE
// ═══════════════════════════════════════════════════════

function ProductSuggestionEngine() {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  const suggestions = useMemo(() => {
    if (!query || query.length < 2) return [];
    return findSimilarTech(query, techStack);
  }, [query]);

  if (!isOpen) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={() => setIsOpen(true)}
        className="border-dashed border-primary/30 text-primary hover:bg-primary/10 w-full"
      >
        <Plus className="w-4 h-4 mr-2" />
        Add / Check Product
      </Button>
    );
  }

  return (
    <div className="glass-panel rounded-lg p-4 space-y-3 border border-primary/20">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-display font-bold flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          Product Intelligence Engine
        </h4>
        <Button variant="ghost" size="sm" onClick={() => { setIsOpen(false); setQuery(''); }} className="h-7 text-xs text-muted-foreground">
          Close
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Describe the product or capability you want to add. The engine will check if something equivalent already exists in the stack.
      </p>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="e.g. music generation AI, voice synthesis, payment processing..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-9 bg-muted/30 border-white/10"
          autoFocus
        />
      </div>

      {suggestions.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-xs font-bold text-amber-400">Similar technologies already in stack:</span>
          </div>
          {suggestions.map(s => {
            const detail = getTechDetail(s.id);
            return (
              <div key={s.id} className={cn(
                "glass-panel rounded-lg p-3 flex items-start gap-3",
                s.similarity === 'high' ? 'border border-amber-500/30' : s.similarity === 'medium' ? 'border border-yellow-500/20' : 'border border-white/5'
              )}>
                <Badge variant="outline" className={cn(
                  "text-[9px] shrink-0 mt-0.5",
                  s.similarity === 'high' ? 'text-amber-400 bg-amber-500/10' : s.similarity === 'medium' ? 'text-yellow-400 bg-yellow-500/10' : 'text-gray-400 bg-gray-500/10'
                )}>
                  {s.similarity}
                </Badge>
                <div className="flex-1">
                  <span className="text-sm font-medium text-foreground">{s.name}</span>
                  <p className="text-xs text-muted-foreground mt-0.5">{s.description}</p>
                  {detail && (
                    <p className="text-[10px] text-primary/70 mt-1 italic">{detail.purpose}</p>
                  )}
                </div>
              </div>
            );
          })}
          <p className="text-[10px] text-muted-foreground italic">
            Review the matches above before adding a new product. If none match your needs, proceed with the AI Analysis tab for a full integration impact assessment.
          </p>
        </div>
      )}

      {query.length >= 2 && suggestions.length === 0 && (
        <div className="glass-panel rounded-lg p-3 border border-green-500/20">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />
            <span className="text-xs font-bold text-green-400">No similar technology found in the stack</span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            This appears to be a new capability. Use the <strong>AI Analysis</strong> tab to run a full integration impact assessment before adding it.
          </p>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// MAIN TECH STACK PAGE
// ═══════════════════════════════════════════════════════

export default function TechStack() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const categories = useMemo(() => {
    const cats = new Set(techStack.map(t => t.category));
    return ['all', ...Array.from(cats)];
  }, []);

  const filteredStack = useMemo(() => {
    return techStack.filter(item => {
      const matchesSearch = !searchQuery ||
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, selectedCategory]);

  const stats = useMemo(() => ({
    total: techStack.length,
    active: techStack.filter(t => t.status === 'active').length,
    planned: techStack.filter(t => t.status === 'planned').length,
    critical: techStack.filter(t => t.status === 'critical' || t.risk === 'critical').length,
    highRisk: techStack.filter(t => t.risk === 'high' || t.risk === 'critical').length,
  }), []);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-xl">
        <div className="container flex h-14 items-center gap-4">
          <Link href="/">
            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Dashboard
            </Button>
          </Link>
          <Separator orientation="vertical" className="h-6 border-white/10" />
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-primary" />
            <h1 className="font-display font-bold text-lg">Tech Stack</h1>
            <Tooltip>
              <TooltipTrigger>
                <Badge variant="outline" className="font-mono text-[10px] border-primary/30 text-primary">
                  {stats.total} items
                </Badge>
              </TooltipTrigger>
              <TooltipContent><p className="text-xs">Complete inventory of all technologies used in the SONA Collective ecosystem</p></TooltipContent>
            </Tooltip>
          </div>
        </div>
      </header>

      <main className="flex-1 container py-6 space-y-6">
        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="glass-panel p-3 rounded-lg text-center cursor-help">
                <div className="text-2xl font-mono font-bold text-primary">{stats.total}</div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Total</div>
              </div>
            </TooltipTrigger>
            <TooltipContent><p className="text-xs">Total number of technologies in the SONA ecosystem</p></TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="glass-panel p-3 rounded-lg text-center cursor-help">
                <div className="text-2xl font-mono font-bold text-green-400">{stats.active}</div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Active</div>
              </div>
            </TooltipTrigger>
            <TooltipContent><p className="text-xs">Technologies currently in production and actively maintained</p></TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="glass-panel p-3 rounded-lg text-center cursor-help">
                <div className="text-2xl font-mono font-bold text-blue-400">{stats.planned}</div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Planned</div>
              </div>
            </TooltipTrigger>
            <TooltipContent><p className="text-xs">Technologies scheduled for implementation in upcoming sprints</p></TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="glass-panel p-3 rounded-lg text-center cursor-help">
                <div className="text-2xl font-mono font-bold text-red-400">{stats.critical}</div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Critical</div>
              </div>
            </TooltipTrigger>
            <TooltipContent><p className="text-xs">Technologies with critical issues that need immediate attention — click the warning icons for details</p></TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="glass-panel p-3 rounded-lg text-center cursor-help">
                <div className="text-2xl font-mono font-bold text-orange-400">{stats.highRisk}</div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">High Risk</div>
              </div>
            </TooltipTrigger>
            <TooltipContent><p className="text-xs">Technologies with high or critical risk levels that may impact project stability</p></TooltipContent>
          </Tooltip>
        </div>

        <Tabs defaultValue="inventory" className="space-y-4">
          <TabsList className="bg-muted/30 border border-white/5">
            <Tooltip>
              <TooltipTrigger asChild>
                <TabsTrigger value="inventory" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
                  <Boxes className="w-4 h-4 mr-2" />
                  Inventory
                </TabsTrigger>
              </TooltipTrigger>
              <TooltipContent><p className="text-xs">Browse all technologies with search and category filters</p></TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <TabsTrigger value="dependencies" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
                  <Layers className="w-4 h-4 mr-2" />
                  Dependencies
                </TabsTrigger>
              </TooltipTrigger>
              <TooltipContent><p className="text-xs">View technology dependencies and relationships — warning icons show issues that need attention</p></TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <TabsTrigger value="ai-analysis" className="data-[state=active]:bg-purple-500/20 data-[state=active]:text-purple-400">
                  <Brain className="w-4 h-4 mr-2" />
                  AI Analysis
                </TabsTrigger>
              </TooltipTrigger>
              <TooltipContent><p className="text-xs">Get AI-powered analysis of the entire tech stack with risk scoring and recommendations</p></TooltipContent>
            </Tooltip>
          </TabsList>

          {/* Inventory Tab */}
          <TabsContent value="inventory" className="space-y-4">
            {/* Search & Filter */}
            <div className="flex items-center gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search tech stack..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 bg-muted/30 border-white/10"
                />
              </div>
              <div className="flex items-center gap-1 flex-wrap">
                {categories.map(cat => {
                  const config = cat === 'all' ? null : categoryConfig[cat];
                  return (
                    <Tooltip key={cat}>
                      <TooltipTrigger asChild>
                        <Button
                          variant={selectedCategory === cat ? "default" : "outline"}
                          size="sm"
                          className={cn(
                            "text-xs h-7",
                            selectedCategory === cat
                              ? "bg-primary/20 text-primary border-primary/30"
                              : "border-white/10 text-muted-foreground"
                          )}
                          onClick={() => setSelectedCategory(cat)}
                        >
                          {config ? config.label : 'All'}
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent><p className="text-xs">{config ? config.description : 'Show all technologies across all categories'}</p></TooltipContent>
                    </Tooltip>
                  );
                })}
              </div>
            </div>

            {/* Product Suggestion Engine */}
            <ProductSuggestionEngine />

            {/* Tech Items Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredStack.map(item => (
                <TechItemCard key={item.id} item={item} />
              ))}
            </div>

            {filteredStack.length === 0 && (
              <div className="glass-panel rounded-lg p-8 text-center">
                <Package className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No items match your search</p>
              </div>
            )}
          </TabsContent>

          {/* Dependencies Tab — with Warning Popups */}
          <TabsContent value="dependencies" className="space-y-4">
            <div className="space-y-6">
              {Object.entries(categoryConfig).map(([catKey, catConfig]) => {
                const items = techStack.filter(t => t.category === catKey);
                if (items.length === 0) return null;
                const CatIcon = catConfig.icon;
                return (
                  <div key={catKey}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <h3 className={cn("text-sm font-display font-bold flex items-center gap-2 mb-3 cursor-help", catConfig.color)}>
                          <CatIcon className="w-4 h-4" />
                          {catConfig.label}
                          <Badge variant="outline" className="text-[10px] h-4 border-white/10 text-muted-foreground ml-1">
                            {items.length}
                          </Badge>
                        </h3>
                      </TooltipTrigger>
                      <TooltipContent><p className="text-xs">{catConfig.description}</p></TooltipContent>
                    </Tooltip>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {items.map(item => {
                        const deps = item.dependencies?.map(d => techStack.find(t => t.id === d)).filter(Boolean) || [];
                        const dependents = techStack.filter(t => t.dependencies?.includes(item.id));
                        return (
                          <div key={item.id} className="glass-panel rounded-lg p-3 flex items-center gap-3">
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-foreground">{item.name}</span>
                                {item.version && <span className="text-[10px] font-mono text-muted-foreground">{item.version}</span>}
                                <Tooltip>
                                  <TooltipTrigger>
                                    <Badge variant="outline" className={cn("text-[9px] h-4", statusConfig[item.status].color, statusConfig[item.status].bgColor)}>
                                      {item.status}
                                    </Badge>
                                  </TooltipTrigger>
                                  <TooltipContent><p className="text-xs">{statusConfig[item.status].description}</p></TooltipContent>
                                </Tooltip>
                              </div>
                              {deps.length > 0 && (
                                <div className="flex items-center gap-1 mt-1">
                                  <span className="text-[10px] text-muted-foreground">Depends on:</span>
                                  {deps.map(d => d && (
                                    <Badge key={d.id} variant="outline" className="text-[9px] h-4 border-white/10">{d.name}</Badge>
                                  ))}
                                </div>
                              )}
                              {dependents.length > 0 && (
                                <div className="flex items-center gap-1 mt-1">
                                  <span className="text-[10px] text-cyan-400">Used by:</span>
                                  {dependents.map(d => (
                                    <Badge key={d.id} variant="outline" className="text-[9px] h-4 border-cyan-500/20 text-cyan-400">{d.name}</Badge>
                                  ))}
                                </div>
                              )}
                            </div>
                            {/* WARNING POPUP — replaces the plain AlertTriangle */}
                            {item.risk && item.risk !== 'low' && (
                              <WarningPopup item={item} />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </TabsContent>

          {/* AI Analysis Tab */}
          <TabsContent value="ai-analysis">
            <AIStackAnalysis />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
