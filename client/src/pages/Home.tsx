import { useAuth } from "@/_core/hooks/useAuth";
import { AntiDriftPanel } from "@/components/AntiDriftPanel";
import { DriftAlertSystem } from "@/components/DriftAlertSystem";
import { RoadmapTimeline } from "@/components/RoadmapTimeline";
import { SprintCard } from "@/components/SprintCard";
import { SprintFilters } from "@/components/SprintFilters";
import { SprintProgressRadial } from "@/components/SprintProgressRadial";
import { VelocityChart } from "@/components/VelocityChart";
import { DashboardKPI } from "@/components/DashboardKPI";
import { PromptMetrics } from "@/components/PromptMetrics";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { sprints, getTotalMetrics, getSprintsByHorizon, getSprintsByProductLine, type Sprint, type ProductLine } from "@/lib/sprints";
import { Activity, Github, LayoutDashboard, LogIn, LogOut, Layers, Zap, Rocket, Brain, ListTodo, Package, FileText, Terminal, Cpu, Scale, Shield, Music, Gauge } from "lucide-react";
import { getLoginUrl } from "@/const";
import { useState, useCallback, useMemo } from "react";
import { Link } from "wouter";

export default function Home() {
  const { user, isAuthenticated, logout } = useAuth();
  const [filteredSprints, setFilteredSprints] = useState<Sprint[] | null>(null);

  const activeSprints = sprints.filter(s => s.status === 'active');
  const activeSprint = activeSprints[0];
  const metrics = getTotalMetrics();
  const musicMetrics = getTotalMetrics('sona-music');
  const trackerMetrics = getTotalMetrics('sona-tracker');

  const displaySprints = filteredSprints ?? sprints;
  const isFiltered = filteredSprints !== null;

  const stabilizationSprints = useMemo(() =>
    displaySprints.filter(s => s.horizon === 'stabilization' && s.status !== 'active'),
    [displaySprints]
  );
  const consolidationSprints = useMemo(() =>
    displaySprints.filter(s => s.horizon === 'consolidation'),
    [displaySprints]
  );
  const evolutionSprints = useMemo(() =>
    displaySprints.filter(s => s.horizon === 'evolution'),
    [displaySprints]
  );

  const handleFilterChange = useCallback((filtered: Sprint[]) => {
    if (filtered.length === sprints.length) {
      setFilteredSprints(null);
    } else {
      setFilteredSprints(filtered);
    }
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground selection:bg-primary/20">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center shadow-[0_0_15px_var(--primary)]">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <span className="font-display font-bold text-xl tracking-tight">
              SONA <span className="text-primary">TRACKER</span>
            </span>
            <Badge variant="outline" className="ml-2 font-mono text-[10px] border-primary/30 text-primary">
              V0.1.0-α
            </Badge>
          </div>
          
          <nav className="flex items-center gap-4">
            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary">
              <LayoutDashboard className="w-4 h-4 mr-2" />
              Dashboard
            </Button>
            <Link href="/insights">
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-purple-400">
                <Brain className="w-4 h-4 mr-2" />
                Insights
              </Button>
            </Link>
            <Link href="/bucket-list">
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-cyan-400">
                <ListTodo className="w-4 h-4 mr-2" />
                Bucket List
              </Button>
            </Link>
            <Link href="/versions">
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-green-400">
                <Package className="w-4 h-4 mr-2" />
                Versions
              </Button>
            </Link>
            <Link href="/documents">
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-blue-400">
                <FileText className="w-4 h-4 mr-2" />
                Docs
              </Button>
            </Link>
            <Link href="/tech-stack">
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-orange-400">
                <Cpu className="w-4 h-4 mr-2" />
                Tech Stack
              </Button>
            </Link>
            <Link href="/context">
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-amber-400">
                <Terminal className="w-4 h-4 mr-2" />
                Prompts
              </Button>
            </Link>
            <Link href="/prompts/history">
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-teal-400">
                <Terminal className="w-4 h-4 mr-2" />
                History
              </Button>
            </Link>
            <Link href="/rebalancing">
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-orange-400">
                <Scale className="w-4 h-4 mr-2" />
                Rebalance
              </Button>
            </Link>
            <Link href="/architecture">
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-red-400">
                <Shield className="w-4 h-4 mr-2" />
                Architecture
              </Button>
            </Link>
            <Link href="/reports">
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-amber-400">
                <FileText className="w-4 h-4 mr-2" />
                Reports
              </Button>
            </Link>
            <Link href="/deployments">
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-emerald-400">
                <Rocket className="w-4 h-4 mr-2" />
                Deploys
              </Button>
            </Link>
            <Link href="/github">
              <Button variant="outline" size="sm" className="border-white/10 hover:bg-white/5">
                <Github className="w-4 h-4 mr-2" />
                Repository
              </Button>
            </Link>
            {isAuthenticated ? (
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive" onClick={() => logout()}>
                <LogOut className="w-4 h-4 mr-2" />
                {user?.name || 'Logout'}
              </Button>
            ) : (
              <Button variant="default" size="sm" asChild>
                <a href={getLoginUrl()}>
                  <LogIn className="w-4 h-4 mr-2" />
                  Login
                </a>
              </Button>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1 container py-8 space-y-8">
        {/* Hero Section */}
        <div className="flex flex-col md:flex-row gap-8 items-start">
          <div className="flex-1 space-y-2">
            <h1 className="text-4xl md:text-5xl font-display font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-white to-white/50">
              The Definitive <br/>
              <span className="text-primary">Anti-Drift Roadmap</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl">
              Live tracking of {metrics.totalSprints} strategic sprints across 3 horizons — {metrics.totalTasks} tasks to restore and evolve the SONA Collective.
            </p>
          </div>
          
          {/* Stats / Quick Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 w-full md:w-auto">
            <div className="glass-panel p-4 rounded-lg text-center min-w-[100px]">
              <div className="text-3xl font-mono font-bold text-primary">{metrics.totalSprints}</div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Sprints</div>
            </div>
            <div className="glass-panel p-4 rounded-lg text-center min-w-[100px]">
              <div className="text-3xl font-mono font-bold text-cyan-400">{metrics.totalTasks}</div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Tasks</div>
            </div>
            <div className="glass-panel p-4 rounded-lg text-center min-w-[100px]">
              <div className="text-3xl font-mono font-bold text-purple-400">{metrics.newTasks}</div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">New (Audit)</div>
            </div>
            <div className="glass-panel p-4 rounded-lg text-center min-w-[100px]">
              <div className="text-3xl font-mono font-bold text-green-400">{metrics.overallProgress}%</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Overall</div>
          </div>
        </div>

        {/* Product Line Breakdown */}
        <div className="grid grid-cols-2 gap-3 w-full">
          <div className="glass-panel p-3 rounded-lg flex items-center gap-3 border border-cyan-500/20">
            <div className="w-10 h-10 rounded-lg bg-cyan-500/15 flex items-center justify-center">
              <Music className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <div className="text-sm font-bold text-cyan-400">SONA Music</div>
              <div className="text-xs text-muted-foreground">{musicMetrics.totalSprints} sprints · {musicMetrics.totalTasks} tasks · {musicMetrics.overallProgress}%</div>
            </div>
          </div>
          <div className="glass-panel p-3 rounded-lg flex items-center gap-3 border border-amber-500/20">
            <div className="w-10 h-10 rounded-lg bg-amber-500/15 flex items-center justify-center">
              <Gauge className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <div className="text-sm font-bold text-amber-400">SONA Tracker</div>
              <div className="text-xs text-muted-foreground">{trackerMetrics.totalSprints} sprints · {trackerMetrics.totalTasks} tasks · {trackerMetrics.overallProgress}%</div>
            </div>
          </div>
        </div>
        </div>

        {/* Aggregated KPI Dashboard */}
        <DashboardKPI />

        {/* Prompt Genius-Mode Metrics */}
        <PromptMetrics />

        {/* Horizon Summary Bar */}
        <div className="grid grid-cols-3 gap-4">
          <div className="glass-panel rounded-lg p-4 border-l-4 border-red-500/60">
            <div className="flex items-center gap-2 mb-1">
              <Zap className="w-4 h-4 text-red-400" />
              <span className="text-sm font-bold text-red-400 uppercase tracking-wider">Stabilization</span>
            </div>
            <div className="text-xs text-muted-foreground">
              {metrics.horizonBreakdown.stabilization} sprints — Immediate fixes
            </div>
          </div>
          <div className="glass-panel rounded-lg p-4 border-l-4 border-amber-500/60">
            <div className="flex items-center gap-2 mb-1">
              <Layers className="w-4 h-4 text-amber-400" />
              <span className="text-sm font-bold text-amber-400 uppercase tracking-wider">Consolidation</span>
            </div>
            <div className="text-xs text-muted-foreground">
              {metrics.horizonBreakdown.consolidation} sprints — Architecture
            </div>
          </div>
          <div className="glass-panel rounded-lg p-4 border-l-4 border-emerald-500/60">
            <div className="flex items-center gap-2 mb-1">
              <Rocket className="w-4 h-4 text-emerald-400" />
              <span className="text-sm font-bold text-emerald-400 uppercase tracking-wider">Evolution</span>
            </div>
            <div className="text-xs text-muted-foreground">
              {metrics.horizonBreakdown.evolution} sprints — Advanced capabilities
            </div>
          </div>
        </div>

        {/* Filters */}
        <SprintFilters sprints={sprints} onFilterChange={handleFilterChange} />

        {/* Timeline */}
        <section className="glass-panel rounded-xl p-1">
          <RoadmapTimeline sprints={displaySprints} />
        </section>

        {/* Velocity & Overview Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <VelocityChart />
          <SprintProgressRadial />
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Active Sprint, Drift Alert & Anti-Drift Panel */}
          <div className="lg:col-span-4 space-y-6">
            {activeSprint && !isFiltered && (
              <div className="space-y-4">
                <h2 className="text-xl font-display font-bold flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                  Current Focus
                </h2>
                <SprintCard sprint={activeSprint} isActive={true} />
              </div>
            )}
            
            {/* Drift Alert System */}
            <DriftAlertSystem />
            
            <AntiDriftPanel />
          </div>

          {/* Right Column: Sprints by Horizon */}
          <div className="lg:col-span-8 space-y-8">
            
            {/* Horizon 1: Stabilization */}
            {stabilizationSprints.length > 0 && (
              <div className="space-y-4">
                <h2 className="text-xl font-display font-bold flex items-center gap-2 text-red-400">
                  <Zap className="w-5 h-5" />
                  Stabilization
                  <Badge variant="outline" className="text-[10px] border-red-500/30 text-red-400 ml-2">
                    S1–S3
                  </Badge>
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {stabilizationSprints.map(sprint => (
                    <SprintCard key={sprint.id} sprint={sprint} />
                  ))}
                </div>
              </div>
            )}

            {/* Horizon 2: Consolidation */}
            {consolidationSprints.length > 0 && (
              <div className="space-y-4">
                <h2 className="text-xl font-display font-bold flex items-center gap-2 text-amber-400">
                  <Layers className="w-5 h-5" />
                  Consolidation
                  <Badge variant="outline" className="text-[10px] border-amber-500/30 text-amber-400 ml-2">
                    S4–S8
                  </Badge>
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {consolidationSprints.map(sprint => (
                    <SprintCard key={sprint.id} sprint={sprint} />
                  ))}
                </div>
              </div>
            )}

            {/* Horizon 3: Evolution */}
            {evolutionSprints.length > 0 && (
              <div className="space-y-4">
                <h2 className="text-xl font-display font-bold flex items-center gap-2 text-emerald-400">
                  <Rocket className="w-5 h-5" />
                  Evolution
                  <Badge variant="outline" className="text-[10px] border-emerald-500/30 text-emerald-400 ml-2">
                    S9–S16
                  </Badge>
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {evolutionSprints.map(sprint => (
                    <SprintCard key={sprint.id} sprint={sprint} />
                  ))}
                </div>
              </div>
            )}

            {/* No results */}
            {isFiltered && stabilizationSprints.length === 0 && consolidationSprints.length === 0 && evolutionSprints.length === 0 && (
              <div className="text-center py-16 text-muted-foreground">
                <p className="text-lg">No sprints match the current filters.</p>
                <p className="text-sm mt-2">Try adjusting the filter criteria above.</p>
              </div>
            )}

          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 py-8 mt-12 bg-black/20">
        <div className="container text-center text-sm text-muted-foreground">
          <p>SONA Collective &copy; 2026. Powered by Manus AI (AEGIS-1).</p>
          <p className="mt-2 font-mono text-xs opacity-50">
            System Status: ONLINE | {metrics.totalSprints} Sprints | {metrics.totalTasks} Tasks | {metrics.newTasks} from Strategic Audit
          </p>
        </div>
      </footer>
    </div>
  );
}
