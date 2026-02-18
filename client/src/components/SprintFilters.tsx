import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { SprintHorizon, Sprint, ProductLine } from "@/hooks/useSprintData";
import { cn } from "@/lib/utils";
import { Filter, Layers, Rocket, X, Zap, Music, Gauge, Search } from "lucide-react";
import { useState, useMemo, useCallback } from "react";

type FilterState = {
  productLine: ProductLine | 'all';
  horizon: SprintHorizon | 'all';
  priority: Sprint['priority'] | 'all';
  source: 'all' | 'original' | 'audit';
  status: Sprint['status'] | 'all';
  search: string;
};

interface SprintFiltersProps {
  sprints: Sprint[];
  onFilterChange: (filtered: Sprint[]) => void;
}

const productLineOptions: { value: ProductLine | 'all'; label: string; icon: typeof Music; color: string; activeColor: string }[] = [
  { value: 'all', label: 'All Products', icon: Filter, color: 'text-foreground', activeColor: 'bg-primary/20 border-primary/40 text-primary' },
  { value: 'sonamusic', label: 'Product: SONAMUSIC', icon: Music, color: 'text-cyan-400', activeColor: 'bg-cyan-500/20 border-cyan-500/40 text-cyan-400' },
  { value: 'quantum-tracker', label: 'Governance: Quantum Tracker', icon: Gauge, color: 'text-amber-400', activeColor: 'bg-amber-500/20 border-amber-500/40 text-amber-400' },
];

const horizonOptions: { value: SprintHorizon | 'all'; label: string; icon: typeof Zap; color: string }[] = [
  { value: 'all', label: 'All Horizons', icon: Filter, color: 'text-foreground' },
  { value: 'stabilization', label: 'Stabilization', icon: Zap, color: 'text-red-400' },
  { value: 'consolidation', label: 'Consolidation', icon: Layers, color: 'text-amber-400' },
  { value: 'evolution', label: 'Evolution', icon: Rocket, color: 'text-emerald-400' },
];

const priorityOptions: { value: Sprint['priority'] | 'all'; label: string; color: string }[] = [
  { value: 'all', label: 'All', color: 'text-foreground' },
  { value: 'critical', label: 'Critical', color: 'text-red-400' },
  { value: 'high', label: 'High', color: 'text-orange-400' },
  { value: 'medium', label: 'Medium', color: 'text-yellow-400' },
  { value: 'low', label: 'Low', color: 'text-slate-400' },
];

const sourceOptions: { value: 'all' | 'original' | 'audit'; label: string; color: string }[] = [
  { value: 'all', label: 'All Sources', color: 'text-foreground' },
  { value: 'original', label: 'Original', color: 'text-foreground' },
  { value: 'audit', label: 'Strategic Audit', color: 'text-cyan-400' },
];

const statusOptions: { value: Sprint['status'] | 'all'; label: string; color: string }[] = [
  { value: 'all', label: 'All', color: 'text-foreground' },
  { value: 'active', label: 'Active', color: 'text-primary' },
  { value: 'planned', label: 'Planned', color: 'text-muted-foreground' },
  { value: 'completed', label: 'Completed', color: 'text-green-400' },
];

export function SprintFilters({ sprints, onFilterChange }: SprintFiltersProps) {
  const [filters, setFilters] = useState<FilterState>({
    productLine: 'all',
    horizon: 'all',
    priority: 'all',
    source: 'all',
    status: 'all',
    search: '',
  });

  const isFiltered = filters.productLine !== 'all' || filters.horizon !== 'all' || filters.priority !== 'all' || filters.source !== 'all' || filters.status !== 'all' || filters.search.length > 0;

  const applyFilters = useCallback((newFilters: FilterState) => {
    let result = [...sprints];

    if (newFilters.productLine !== 'all') {
      result = result.filter(s => s.productLine === newFilters.productLine);
    }
    if (newFilters.horizon !== 'all') {
      result = result.filter(s => s.horizon === newFilters.horizon);
    }
    if (newFilters.priority !== 'all') {
      result = result.filter(s => s.priority === newFilters.priority);
    }
    if (newFilters.source !== 'all') {
      if (newFilters.source === 'audit') {
        result = result.filter(s => s.tasks.some(t => t.source));
      } else {
        result = result.filter(s => s.tasks.some(t => !t.source));
      }
    }
    if (newFilters.status !== 'all') {
      result = result.filter(s => s.status === newFilters.status);
    }

    if (newFilters.search.length > 0) {
      const q = newFilters.search.toLowerCase();
      result = result.filter(s =>
        s.id.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.focus.toLowerCase().includes(q) ||
        s.tasks.some(t => t.id.toLowerCase().includes(q) || t.title.toLowerCase().includes(q))
      );
    }

    onFilterChange(result);
  }, [sprints, onFilterChange]);

  const updateFilter = useCallback(<K extends keyof FilterState>(key: K, value: FilterState[K]) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    applyFilters(newFilters);
  }, [filters, applyFilters]);

  const clearFilters = useCallback(() => {
    const defaultFilters: FilterState = { productLine: 'all', horizon: 'all', priority: 'all', source: 'all', status: 'all', search: '' };
    setFilters(defaultFilters);
    applyFilters(defaultFilters);
  }, [applyFilters]);

  return (
    <div className="glass-panel rounded-xl p-4 space-y-3">
      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search sprints, tasks, IDs..."
          value={filters.search}
          onChange={(e) => updateFilter('search', e.target.value)}
          className="w-full pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all"
        />
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-display font-bold uppercase tracking-wider text-muted-foreground">
          <Filter className="w-4 h-4" />
          Filters
        </div>
        {isFiltered && (
          <Button variant="ghost" size="sm" className="text-xs text-muted-foreground hover:text-destructive h-7" onClick={clearFilters}>
            <X className="w-3 h-3 mr-1" />
            Clear
          </Button>
        )}
      </div>

      {/* Product Line Toggle - Prominent */}
      <div className="flex items-center gap-2 pb-3 border-b border-white/5">
        <label className="text-[10px] text-muted-foreground uppercase tracking-wider font-mono mr-2">Product</label>
        {productLineOptions.map(opt => {
          const Icon = opt.icon;
          return (
            <button
              key={opt.value}
              onClick={() => updateFilter('productLine', opt.value)}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all border",
                filters.productLine === opt.value
                  ? opt.activeColor
                  : "border-white/10 text-muted-foreground hover:border-white/20 hover:text-foreground"
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              {opt.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {/* Horizon Filter */}
        <div className="space-y-1.5">
          <label className="text-[10px] text-muted-foreground uppercase tracking-wider font-mono">Horizon</label>
          <div className="flex flex-wrap gap-1">
            {horizonOptions.map(opt => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.value}
                  onClick={() => updateFilter('horizon', opt.value)}
                  className={cn(
                    "inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-all border",
                    filters.horizon === opt.value
                      ? "bg-primary/20 border-primary/40 text-primary"
                      : "border-white/10 text-muted-foreground hover:border-white/20 hover:text-foreground"
                  )}
                >
                  <Icon className="w-3 h-3" />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Priority Filter */}
        <div className="space-y-1.5">
          <label className="text-[10px] text-muted-foreground uppercase tracking-wider font-mono">Priority</label>
          <div className="flex flex-wrap gap-1">
            {priorityOptions.map(opt => (
              <button
                key={opt.value}
                onClick={() => updateFilter('priority', opt.value)}
                className={cn(
                  "px-2 py-1 rounded text-[11px] font-medium transition-all border",
                  filters.priority === opt.value
                    ? "bg-primary/20 border-primary/40 text-primary"
                    : "border-white/10 text-muted-foreground hover:border-white/20 hover:text-foreground"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Source Filter */}
        <div className="space-y-1.5">
          <label className="text-[10px] text-muted-foreground uppercase tracking-wider font-mono">Source</label>
          <div className="flex flex-wrap gap-1">
            {sourceOptions.map(opt => (
              <button
                key={opt.value}
                onClick={() => updateFilter('source', opt.value)}
                className={cn(
                  "px-2 py-1 rounded text-[11px] font-medium transition-all border",
                  filters.source === opt.value
                    ? "bg-primary/20 border-primary/40 text-primary"
                    : "border-white/10 text-muted-foreground hover:border-white/20 hover:text-foreground"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Status Filter */}
        <div className="space-y-1.5">
          <label className="text-[10px] text-muted-foreground uppercase tracking-wider font-mono">Status</label>
          <div className="flex flex-wrap gap-1">
            {statusOptions.map(opt => (
              <button
                key={opt.value}
                onClick={() => updateFilter('status', opt.value)}
                className={cn(
                  "px-2 py-1 rounded text-[11px] font-medium transition-all border",
                  filters.status === opt.value
                    ? "bg-primary/20 border-primary/40 text-primary"
                    : "border-white/10 text-muted-foreground hover:border-white/20 hover:text-foreground"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isFiltered && (
        <div className="text-xs text-muted-foreground pt-1 border-t border-white/5">
          Showing filtered results. Some sprints may be hidden.
        </div>
      )}
    </div>
  );
}
