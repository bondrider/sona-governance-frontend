import { useAuth } from "@/_core/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { trpc } from "@/lib/trpc";
import {
  Activity, ArrowLeft, Brain, CheckCircle2, AlertTriangle, XCircle,
  Package, Server, Database, Globe, Cpu, Shield, Layers, Loader2,
  RefreshCw, Plus, ExternalLink, Lightbulb, TrendingUp, Clock,
  Boxes, Code2, Wrench, Zap, Search
} from "lucide-react";
import { useState, useMemo } from "react";
import { Link } from "wouter";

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
  repo?: string; // Which repo uses this
  dependencies?: string[]; // IDs of other tech items this depends on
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

const categoryConfig: Record<string, { label: string; icon: typeof Package; color: string }> = {
  'core-framework': { label: 'Core Framework', icon: Boxes, color: 'text-blue-400' },
  'ai-engine': { label: 'AI Engine', icon: Brain, color: 'text-purple-400' },
  'agent-infra': { label: 'Agent Infrastructure', icon: Cpu, color: 'text-cyan-400' },
  'database': { label: 'Database & Storage', icon: Database, color: 'text-green-400' },
  'frontend': { label: 'Frontend', icon: Globe, color: 'text-pink-400' },
  'devops': { label: 'DevOps & Tools', icon: Wrench, color: 'text-amber-400' },
  'service': { label: 'Service', icon: Server, color: 'text-orange-400' },
  'library': { label: 'Library', icon: Code2, color: 'text-slate-400' },
};

const statusConfig: Record<StackStatus, { label: string; color: string; bgColor: string; icon: typeof CheckCircle2 }> = {
  active: { label: 'Active', color: 'text-green-400', bgColor: 'bg-green-500/10', icon: CheckCircle2 },
  planned: { label: 'Planned', color: 'text-blue-400', bgColor: 'bg-blue-500/10', icon: Clock },
  deprecated: { label: 'Deprecated', color: 'text-red-400', bgColor: 'bg-red-500/10', icon: XCircle },
  evaluating: { label: 'Evaluating', color: 'text-amber-400', bgColor: 'bg-amber-500/10', icon: Search },
  critical: { label: 'Critical Issue', color: 'text-red-400', bgColor: 'bg-red-500/10', icon: AlertTriangle },
};

const riskConfig: Record<string, { color: string; bgColor: string }> = {
  low: { color: 'text-green-400', bgColor: 'bg-green-500/10' },
  medium: { color: 'text-amber-400', bgColor: 'bg-amber-500/10' },
  high: { color: 'text-orange-400', bgColor: 'bg-orange-500/10' },
  critical: { color: 'text-red-400', bgColor: 'bg-red-500/10' },
};

function TechItemCard({ item }: { item: TechItem }) {
  const cat = categoryConfig[item.category] || categoryConfig['library'];
  const status = statusConfig[item.status];
  const risk = riskConfig[item.risk || 'low'];
  const CatIcon = cat.icon;
  const StatusIcon = status.icon;

  return (
    <Card className="glass-card overflow-hidden group hover:border-primary/30 transition-all">
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-2">
            <CatIcon className={cn("w-4 h-4", cat.color)} />
            <CardTitle className="text-sm font-display">{item.name}</CardTitle>
            {item.version && (
              <Badge variant="outline" className="text-[10px] h-5 font-mono border-white/10">
                {item.version}
              </Badge>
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

        <div className="flex items-center gap-2 flex-wrap">
          {item.repo && (
            <Badge variant="outline" className="text-[9px] h-4 border-white/10 text-muted-foreground">
              {item.repo}
            </Badge>
          )}
          {item.relatedSprints?.map(s => (
            <Link key={s} href={`/sprint/${s}`}>
              <Badge variant="outline" className="text-[9px] h-4 border-primary/30 text-primary cursor-pointer hover:bg-primary/10">
                {s}
              </Badge>
            </Link>
          ))}
          {item.url && (
            <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary">
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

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
      </div>

      {analysis ? (
        <div className="space-y-4">
          <div className="glass-panel rounded-lg p-4">
            <p className="text-sm text-foreground">{analysis.overallAssessment}</p>
            <div className="flex items-center gap-4 mt-3">
              <Badge variant="outline" className={cn("text-xs",
                analysis.riskScore > 60 ? "text-red-400 bg-red-500/10" :
                analysis.riskScore > 30 ? "text-amber-400 bg-amber-500/10" :
                "text-green-400 bg-green-500/10"
              )}>
                Risk Score: {analysis.riskScore}/100
              </Badge>
              <Badge variant="outline" className="text-xs text-purple-400 bg-purple-500/10">
                Maturity: {analysis.maturityLevel}
              </Badge>
            </div>
          </div>

          {analysis.insights?.map((insight: any, i: number) => (
            <Card key={i} className="glass-card">
              <CardContent className="pt-4 space-y-2">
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
              </CardContent>
            </Card>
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
            <Badge variant="outline" className="font-mono text-[10px] border-primary/30 text-primary">
              {stats.total} items
            </Badge>
          </div>
        </div>
      </header>

      <main className="flex-1 container py-6 space-y-6">
        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="glass-panel p-3 rounded-lg text-center">
            <div className="text-2xl font-mono font-bold text-primary">{stats.total}</div>
            <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Total</div>
          </div>
          <div className="glass-panel p-3 rounded-lg text-center">
            <div className="text-2xl font-mono font-bold text-green-400">{stats.active}</div>
            <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Active</div>
          </div>
          <div className="glass-panel p-3 rounded-lg text-center">
            <div className="text-2xl font-mono font-bold text-blue-400">{stats.planned}</div>
            <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Planned</div>
          </div>
          <div className="glass-panel p-3 rounded-lg text-center">
            <div className="text-2xl font-mono font-bold text-red-400">{stats.critical}</div>
            <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Critical</div>
          </div>
          <div className="glass-panel p-3 rounded-lg text-center">
            <div className="text-2xl font-mono font-bold text-orange-400">{stats.highRisk}</div>
            <div className="text-[10px] text-muted-foreground uppercase tracking-wider">High Risk</div>
          </div>
        </div>

        <Tabs defaultValue="inventory" className="space-y-4">
          <TabsList className="bg-muted/30 border border-white/5">
            <TabsTrigger value="inventory" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
              <Boxes className="w-4 h-4 mr-2" />
              Inventory
            </TabsTrigger>
            <TabsTrigger value="dependencies" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
              <Layers className="w-4 h-4 mr-2" />
              Dependencies
            </TabsTrigger>
            <TabsTrigger value="ai-analysis" className="data-[state=active]:bg-purple-500/20 data-[state=active]:text-purple-400">
              <Brain className="w-4 h-4 mr-2" />
              AI Analysis
            </TabsTrigger>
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
                    <Button
                      key={cat}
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
                  );
                })}
              </div>
            </div>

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

          {/* Dependencies Tab */}
          <TabsContent value="dependencies" className="space-y-4">
            <div className="space-y-6">
              {Object.entries(categoryConfig).map(([catKey, catConfig]) => {
                const items = techStack.filter(t => t.category === catKey);
                if (items.length === 0) return null;
                const CatIcon = catConfig.icon;
                return (
                  <div key={catKey}>
                    <h3 className={cn("text-sm font-display font-bold flex items-center gap-2 mb-3", catConfig.color)}>
                      <CatIcon className="w-4 h-4" />
                      {catConfig.label}
                      <Badge variant="outline" className="text-[10px] h-4 border-white/10 text-muted-foreground ml-1">
                        {items.length}
                      </Badge>
                    </h3>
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
                                <Badge variant="outline" className={cn("text-[9px] h-4", statusConfig[item.status].color, statusConfig[item.status].bgColor)}>
                                  {item.status}
                                </Badge>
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
                            {item.risk && item.risk !== 'low' && (
                              <AlertTriangle className={cn("w-4 h-4 shrink-0", riskConfig[item.risk].color)} />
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
