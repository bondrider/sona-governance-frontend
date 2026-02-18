import { AntiDriftPanel } from "@/components/AntiDriftPanel";
import { DriftAlertSystem } from "@/components/DriftAlertSystem";
import { RoadmapTimeline } from "@/components/RoadmapTimeline";
import { SprintCard } from "@/components/SprintCard";
import { SprintFilters } from "@/components/SprintFilters";
import { SprintProgressRadial } from "@/components/SprintProgressRadial";
import { VelocityChart } from "@/components/VelocityChart";
import { DashboardKPI } from "@/components/DashboardKPI";
import { PromptMetrics } from "@/components/PromptMetrics";
import { DynamicHeroText } from "@/components/DynamicHeroText";
import { ExportRoadmapDialog } from "@/components/ExportRoadmapDialog";
import { Badge } from "@/components/ui/badge";
import { useSprintData, type Sprint } from "@/hooks/useSprintData";
import { trpc } from "@/lib/trpc";
import {
  Zap, Rocket, Layers, Music, Gauge
} from "lucide-react";
import { useState, useCallback, useMemo } from "react";

export default function Home() {
  const [filteredSprints, setFilteredSprints] = useState<Sprint[] | null>(null);

  const { sprints, isLoading, getTotalMetrics } = useSprintData();
  const { data: versionData } = trpc.productVersions.getAll.useQuery(undefined, { staleTime: 60_000, refetchInterval: 120_000 });

  const activeSprints = sprints.filter(s => s.status === 'active');
  const metrics = getTotalMetrics();
  const musicMetrics = getTotalMetrics('sonamusic');
  const trackerMetrics = getTotalMetrics('quantum-tracker');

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
    <div className="container py-4 sm:py-6 lg:py-8 space-y-4 sm:space-y-6 lg:space-y-8">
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
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-cyan-400">SONAMUSIC</span>
              {versionData?.sonaMusic && (
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400/80 border border-cyan-500/20">
                  {versionData.sonaMusic.version}
                </span>
              )}
            </div>
            <div className="text-xs text-muted-foreground truncate">{musicMetrics.totalSprints} sprints · {musicMetrics.totalTasks} tasks · {musicMetrics.overallProgress}%</div>
            {versionData?.sonaMusic && (
              <div className="text-[10px] text-muted-foreground/60 font-mono mt-0.5 truncate">
                {versionData.sonaMusic.commitHash && <span>#{versionData.sonaMusic.commitHash}</span>}
                {versionData.sonaMusic.date && <span> · {new Date(versionData.sonaMusic.date).toLocaleString('pt-PT', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>}
                {versionData.sonaMusic.deployStatus && <span> · <span className={versionData.sonaMusic.deployStatus === 'SUCCESS' ? 'text-green-400' : 'text-amber-400'}>{versionData.sonaMusic.deployStatus}</span></span>}
              </div>
            )}
          </div>
        </div>
        <div className="glass-panel p-3 rounded-lg flex items-center gap-3 border border-amber-500/20">
          <div className="w-10 h-10 rounded-lg bg-amber-500/15 flex items-center justify-center shrink-0">
            <Gauge className="w-5 h-5 text-amber-400" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-amber-400">Quantum Tracker</span>
              {versionData?.quantumTracker && (
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400/80 border border-amber-500/20">
                  {versionData.quantumTracker.version}
                </span>
              )}
            </div>
            <div className="text-xs text-muted-foreground truncate">{trackerMetrics.totalSprints} sprints · {trackerMetrics.totalTasks} tasks · {trackerMetrics.overallProgress}%</div>
            {versionData?.quantumTracker && (
              <div className="text-[10px] text-muted-foreground/60 font-mono mt-0.5 truncate">
                {versionData.quantumTracker.commitHash && <span>#{versionData.quantumTracker.commitHash}</span>}
                {versionData.quantumTracker.date && <span> · {new Date(versionData.quantumTracker.date).toLocaleString('pt-PT', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>}
              </div>
            )}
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
            {metrics.horizonBreakdown.evolution} sprints — Innovation
          </div>
        </div>
      </div>

      {/* Filters + Export */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex-1 min-w-0">
          <SprintFilters sprints={sprints} onFilterChange={handleFilterChange} />
        </div>
        <ExportRoadmapDialog />
      </div>

      {/* Timeline */}
      <section className="glass-panel rounded-xl p-1">
        <RoadmapTimeline sprints={displaySprints} />
      </section>

      {/* Analytics Section — Sprint Overview, Velocity & Drift */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        <SprintProgressRadial />
        <VelocityChart />
        <DriftAlertSystem />
      </div>

      {/* Anti-Drift Methodology */}
      <AntiDriftPanel />

      {/* ═══ Sprint Cards — Full Width Responsive Grid ═══ */}

      {/* Current Focus — Active Sprints */}
      {activeSprints.length > 0 && (
        <div className="space-y-3 sm:space-y-4">
          <h2 className="text-lg sm:text-xl font-display font-bold flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            Current Focus
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
            {activeSprints.map(sprint => (
              <SprintCard key={sprint.id} sprint={sprint} isActive={true} />
            ))}
          </div>
        </div>
      )}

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
  );
}
