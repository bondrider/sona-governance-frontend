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
import { VersionChangelog } from "@/components/VersionChangelog";
import { DynamicHeroText } from "@/components/DynamicHeroText";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSprintData, type Sprint } from "@/hooks/useSprintData";
import {
  Activity, Github, LayoutDashboard, LogIn, LogOut, Layers, Zap, Rocket,
  Brain, ListTodo, Package, FileText, Terminal, Cpu, Scale, Shield, Music,
  Gauge, Menu, X
} from "lucide-react";
import { getLoginUrl } from "@/const";
import { useState, useCallback, useMemo } from "react";
import { Link } from "wouter";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, color: "hover:text-primary" },
  { href: "/insights", label: "Insights", icon: Brain, color: "hover:text-purple-400" },
  { href: "/bucket-list", label: "Bucket List", icon: ListTodo, color: "hover:text-cyan-400" },
  { href: "/versions", label: "Versions", icon: Package, color: "hover:text-green-400" },
  { href: "/documents", label: "Docs", icon: FileText, color: "hover:text-blue-400" },
  { href: "/tech-stack", label: "Tech Stack", icon: Cpu, color: "hover:text-orange-400" },
  { href: "/context", label: "Prompts", icon: Terminal, color: "hover:text-amber-400" },
  { href: "/prompts/history", label: "History", icon: Terminal, color: "hover:text-teal-400" },
  { href: "/rebalancing", label: "Rebalance", icon: Scale, color: "hover:text-orange-400" },
  { href: "/architecture", label: "Architecture", icon: Shield, color: "hover:text-red-400" },
  { href: "/reports", label: "Reports", icon: FileText, color: "hover:text-amber-400" },
  { href: "/deployments", label: "Deploys", icon: Rocket, color: "hover:text-emerald-400" },
  { href: "/github", label: "Repository", icon: Github, color: "hover:text-foreground" },
  { href: "/agents", label: "Agents", icon: Activity, color: "hover:text-green-400" },
];

export default function Home() {
  const { user, isAuthenticated, logout } = useAuth();
  const [filteredSprints, setFilteredSprints] = useState<Sprint[] | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { sprints, metrics: serverMetrics, isLoading, getTotalMetrics } = useSprintData();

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
  }, [sprints]);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground selection:bg-primary/20">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-xl">
        <div className="container flex h-14 sm:h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center shadow-[0_0_15px_var(--primary)]">
              <Activity className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </div>
            <span className="font-display font-bold text-lg sm:text-xl tracking-tight">
              SONA <span className="text-primary">TRACKER</span>
            </span>
            <Badge variant="outline" className="hidden sm:inline-flex ml-2 font-mono text-[10px] border-primary/30 text-primary">
              V0.2.0-α
            </Badge>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden xl:flex items-center gap-1">
            {NAV_ITEMS.slice(0, 8).map(item => (
              <Link key={item.href} href={item.href}>
                <Button variant="ghost" size="sm" className={`text-muted-foreground ${item.color} text-xs px-2`}>
                  <item.icon className="w-3.5 h-3.5 mr-1" />
                  {item.label}
                </Button>
              </Link>
            ))}
            {isAuthenticated ? (
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive text-xs px-2" onClick={() => logout()}>
                <LogOut className="w-3.5 h-3.5 mr-1" />
                {user?.name || 'Logout'}
              </Button>
            ) : (
              <Button variant="default" size="sm" asChild>
                <a href={getLoginUrl()}>
                  <LogIn className="w-3.5 h-3.5 mr-1" />
                  Login
                </a>
              </Button>
            )}
          </nav>

          {/* Mobile Hamburger */}
          <Button
            variant="ghost"
            size="sm"
            className="xl:hidden text-muted-foreground"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </Button>
        </div>

        {/* Mobile Menu Drawer */}
        {mobileMenuOpen && (
          <div className="xl:hidden border-t border-white/5 bg-background/95 backdrop-blur-xl max-h-[70vh] overflow-y-auto">
            <div className="container py-3 space-y-1">
              {NAV_ITEMS.map(item => (
                <Link key={item.href} href={item.href}>
                  <Button
                    variant="ghost"
                    className={`w-full justify-start text-muted-foreground ${item.color} text-sm h-11`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <item.icon className="w-4 h-4 mr-3" />
                    {item.label}
                  </Button>
                </Link>
              ))}
              <div className="border-t border-white/10 pt-2 mt-2">
                {isAuthenticated ? (
                  <Button
                    variant="ghost"
                    className="w-full justify-start text-muted-foreground hover:text-destructive text-sm h-11"
                    onClick={() => { logout(); setMobileMenuOpen(false); }}
                  >
                    <LogOut className="w-4 h-4 mr-3" />
                    {user?.name || 'Logout'}
                  </Button>
                ) : (
                  <Button variant="default" className="w-full h-11" asChild>
                    <a href={getLoginUrl()}>
                      <LogIn className="w-4 h-4 mr-3" />
                      Login
                    </a>
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 container py-4 sm:py-6 lg:py-8 space-y-4 sm:space-y-6 lg:space-y-8">
        {/* Hero Section */}
        <div className="flex flex-col gap-4 sm:gap-6 lg:flex-row lg:gap-8 items-start">
          <div className="flex-1 space-y-2">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl xl:text-5xl font-display font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-white to-white/50">
              The Definitive <br/>
              <span className="text-primary">Anti-Drift Roadmap</span>
            </h1>
            <DynamicHeroText />
          </div>

          {/* Stats / Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 w-full lg:w-auto">
            <div className="glass-panel p-3 sm:p-4 rounded-lg text-center">
              <div className="text-2xl sm:text-3xl font-mono font-bold text-primary">{metrics.totalSprints}</div>
              <div className="text-[11px] sm:text-xs text-muted-foreground uppercase tracking-wider mt-1">Sprints</div>
            </div>
            <div className="glass-panel p-3 sm:p-4 rounded-lg text-center">
              <div className="text-2xl sm:text-3xl font-mono font-bold text-cyan-400">{metrics.totalTasks}</div>
              <div className="text-[11px] sm:text-xs text-muted-foreground uppercase tracking-wider mt-1">Tasks</div>
            </div>
            <div className="glass-panel p-3 sm:p-4 rounded-lg text-center">
              <div className="text-2xl sm:text-3xl font-mono font-bold text-purple-400">{metrics.newTasks}</div>
              <div className="text-[11px] sm:text-xs text-muted-foreground uppercase tracking-wider mt-1">New (Audit)</div>
            </div>
            <div className="glass-panel p-3 sm:p-4 rounded-lg text-center">
              <div className="text-2xl sm:text-3xl font-mono font-bold text-green-400">{metrics.overallProgress}%</div>
              <div className="text-[11px] sm:text-xs text-muted-foreground uppercase tracking-wider mt-1">Overall</div>
            </div>
          </div>
        </div>

        {/* Product Line Breakdown */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
          <div className="glass-panel p-3 rounded-lg flex items-center gap-3 border border-cyan-500/20">
            <div className="w-10 h-10 rounded-lg bg-cyan-500/15 flex items-center justify-center shrink-0">
              <Music className="w-5 h-5 text-cyan-400" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-cyan-400">SONA Music</div>
              <div className="text-xs text-muted-foreground truncate">{musicMetrics.totalSprints} sprints · {musicMetrics.totalTasks} tasks · {musicMetrics.overallProgress}%</div>
            </div>
          </div>
          <div className="glass-panel p-3 rounded-lg flex items-center gap-3 border border-amber-500/20">
            <div className="w-10 h-10 rounded-lg bg-amber-500/15 flex items-center justify-center shrink-0">
              <Gauge className="w-5 h-5 text-amber-400" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-amber-400">SONA Tracker</div>
              <div className="text-xs text-muted-foreground truncate">{trackerMetrics.totalSprints} sprints · {trackerMetrics.totalTasks} tasks · {trackerMetrics.overallProgress}%</div>
            </div>
          </div>
        </div>

        {/* Aggregated KPI Dashboard */}
        <DashboardKPI />

        {/* Prompt Genius-Mode Metrics */}
        <PromptMetrics />

        {/* Horizon Summary Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4">
          <div className="glass-panel rounded-lg p-3 sm:p-4 border-l-4 border-red-500/60">
            <div className="flex items-center gap-2 mb-1">
              <Zap className="w-4 h-4 text-red-400" />
              <span className="text-sm font-bold text-red-400 uppercase tracking-wider">Stabilization</span>
            </div>
            <div className="text-xs text-muted-foreground">
              {metrics.horizonBreakdown.stabilization} sprints — Immediate fixes
            </div>
          </div>
          <div className="glass-panel rounded-lg p-3 sm:p-4 border-l-4 border-amber-500/60">
            <div className="flex items-center gap-2 mb-1">
              <Layers className="w-4 h-4 text-amber-400" />
              <span className="text-sm font-bold text-amber-400 uppercase tracking-wider">Consolidation</span>
            </div>
            <div className="text-xs text-muted-foreground">
              {metrics.horizonBreakdown.consolidation} sprints — Architecture
            </div>
          </div>
          <div className="glass-panel rounded-lg p-3 sm:p-4 border-l-4 border-emerald-500/60">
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
        <section className="glass-panel rounded-xl p-1 overflow-x-auto">
          <RoadmapTimeline sprints={displaySprints} />
        </section>

        {/* Velocity & Overview Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <VelocityChart />
          <SprintProgressRadial />
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-8">

          {/* Left Column: Active Sprint, Drift Alert & Anti-Drift Panel */}
          <div className="lg:col-span-4 space-y-4 sm:space-y-6">
            {activeSprint && !isFiltered && (
              <div className="space-y-3 sm:space-y-4">
                <h2 className="text-lg sm:text-xl font-display font-bold flex items-center gap-2">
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
          <div className="lg:col-span-8 space-y-6 sm:space-y-8">

            {/* Horizon 1: Stabilization */}
            {stabilizationSprints.length > 0 && (
              <div className="space-y-3 sm:space-y-4">
                <h2 className="text-lg sm:text-xl font-display font-bold flex items-center gap-2 text-red-400">
                  <Zap className="w-5 h-5" />
                  Stabilization
                  <Badge variant="outline" className="text-[10px] border-red-500/30 text-red-400 ml-2">
                    S1–S3
                  </Badge>
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                  {stabilizationSprints.map(sprint => (
                    <SprintCard key={sprint.id} sprint={sprint} />
                  ))}
                </div>
              </div>
            )}

            {/* Horizon 2: Consolidation */}
            {consolidationSprints.length > 0 && (
              <div className="space-y-3 sm:space-y-4">
                <h2 className="text-lg sm:text-xl font-display font-bold flex items-center gap-2 text-amber-400">
                  <Layers className="w-5 h-5" />
                  Consolidation
                  <Badge variant="outline" className="text-[10px] border-amber-500/30 text-amber-400 ml-2">
                    S4–S8
                  </Badge>
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                  {consolidationSprints.map(sprint => (
                    <SprintCard key={sprint.id} sprint={sprint} />
                  ))}
                </div>
              </div>
            )}

            {/* Horizon 3: Evolution */}
            {evolutionSprints.length > 0 && (
              <div className="space-y-3 sm:space-y-4">
                <h2 className="text-lg sm:text-xl font-display font-bold flex items-center gap-2 text-emerald-400">
                  <Rocket className="w-5 h-5" />
                  Evolution
                  <Badge variant="outline" className="text-[10px] border-emerald-500/30 text-emerald-400 ml-2">
                    S9–S16
                  </Badge>
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                  {evolutionSprints.map(sprint => (
                    <SprintCard key={sprint.id} sprint={sprint} />
                  ))}
                </div>
              </div>
            )}

            {/* No results */}
            {isFiltered && stabilizationSprints.length === 0 && consolidationSprints.length === 0 && evolutionSprints.length === 0 && (
              <div className="text-center py-12 sm:py-16 text-muted-foreground">
                <p className="text-base sm:text-lg">No sprints match the current filters.</p>
                <p className="text-sm mt-2">Try adjusting the filter criteria above.</p>
              </div>
            )}

          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 py-6 sm:py-8 mt-8 sm:mt-12 bg-black/20">
        <div className="container text-center text-sm text-muted-foreground">
          <p>SONA Collective &copy; 2026. Powered by Manus AI (AEGIS-1).</p>
          <p className="mt-2 font-mono text-xs opacity-50">
            System Status: ONLINE | {metrics.totalSprints} Sprints | {metrics.totalTasks} Tasks | {metrics.newTasks} from Strategic Audit
          </p>
        </div>
      </footer>

      {/* Version Changelog Widget — bottom-right */}
      <VersionChangelog />
    </div>
  );
}
