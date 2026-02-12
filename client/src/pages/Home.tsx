import { useAuth } from "@/_core/hooks/useAuth";
import { AntiDriftPanel } from "@/components/AntiDriftPanel";
import { DriftAlertSystem } from "@/components/DriftAlertSystem";
import { RoadmapTimeline } from "@/components/RoadmapTimeline";
import { SprintCard } from "@/components/SprintCard";
import { SprintProgressRadial } from "@/components/SprintProgressRadial";
import { VelocityChart } from "@/components/VelocityChart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { sprints } from "@/lib/sprints";
import { Activity, Github, LayoutDashboard, LogIn, LogOut } from "lucide-react";
import { getLoginUrl } from "@/const";

export default function Home() {
  const { user, isAuthenticated, logout } = useAuth();

  const activeSprint = sprints.find(s => s.status === 'active');
  const plannedSprints = sprints.filter(s => s.status === 'planned');
  const totalTasks = sprints.reduce((acc, s) => acc + s.tasks.length, 0);
  const completedTasks = sprints.reduce((acc, s) => acc + s.tasks.filter(t => t.status === 'completed').length, 0);
  const overallProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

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
              v3.0
            </Badge>
          </div>
          
          <nav className="flex items-center gap-4">
            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary">
              <LayoutDashboard className="w-4 h-4 mr-2" />
              Dashboard
            </Button>
            <Button variant="outline" size="sm" className="border-white/10 hover:bg-white/5" asChild>
              <a href="https://github.com/bondrider/sonamusic" target="_blank" rel="noopener noreferrer">
                <Github className="w-4 h-4 mr-2" />
                Repository
              </a>
            </Button>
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
              Live tracking of the 12 consolidated sprints to restore architectural integrity to the SONA Collective.
            </p>
          </div>
          
          {/* Stats / Quick Metrics */}
          <div className="grid grid-cols-3 gap-4 w-full md:w-auto">
            <div className="glass-panel p-4 rounded-lg text-center min-w-[120px]">
              <div className="text-3xl font-mono font-bold text-primary">12</div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Sprints</div>
            </div>
            <div className="glass-panel p-4 rounded-lg text-center min-w-[120px]">
              <div className="text-3xl font-mono font-bold text-purple-400">8</div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Drifts Fixed</div>
            </div>
            <div className="glass-panel p-4 rounded-lg text-center min-w-[120px]">
              <div className="text-3xl font-mono font-bold text-green-400">{overallProgress}%</div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Overall</div>
            </div>
          </div>
        </div>

        {/* Timeline */}
        <section className="glass-panel rounded-xl p-1">
          <RoadmapTimeline sprints={sprints} />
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
            <div className="space-y-4">
              <h2 className="text-xl font-display font-bold flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                Current Focus
              </h2>
              {activeSprint && <SprintCard sprint={activeSprint} isActive={true} />}
            </div>
            
            {/* Drift Alert System */}
            <DriftAlertSystem />
            
            <AntiDriftPanel />
          </div>

          {/* Right Column: Future Sprints Grid */}
          <div className="lg:col-span-8 space-y-4">
            <h2 className="text-xl font-display font-bold text-muted-foreground">
              Upcoming Sprints
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {plannedSprints.map(sprint => (
                <SprintCard key={sprint.id} sprint={sprint} />
              ))}
            </div>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 py-8 mt-12 bg-black/20">
        <div className="container text-center text-sm text-muted-foreground">
          <p>SONA Collective &copy; 2026. Powered by Manus AI (AEGIS-1).</p>
          <p className="mt-2 font-mono text-xs opacity-50">System Status: ONLINE | Drift Levels: 0%</p>
        </div>
      </footer>
    </div>
  );
}
