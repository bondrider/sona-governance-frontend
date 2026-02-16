import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

// ── Types ──────────────────────────────────────────────────
interface SprintNode {
  id: string;
  name: string;
  status: string;
  progress: number;
  taskCount: number;
  completedCount: number;
  dependencies: string[];
  horizon?: string;
}

interface CriticalPathData {
  path: string[];
  totalWeight: number;
  bottlenecks: { id: string; dependentCount: number }[];
  topologicalOrder: string[];
  hasCycle: boolean;
  cycleMembers: string[];
}

interface Props {
  nodes: SprintNode[];
  criticalPath: CriticalPathData;
  width?: number;
  height?: number;
}

// ── Color palette ──────────────────────────────────────────
const STATUS_COLORS: Record<string, { fill: string; stroke: string; text: string }> = {
  completed: { fill: "#065f46", stroke: "#10b981", text: "#6ee7b7" },
  active:    { fill: "#164e63", stroke: "#06b6d4", text: "#67e8f9" },
  planned:   { fill: "#1e293b", stroke: "#475569", text: "#94a3b8" },
  blocked:   { fill: "#7f1d1d", stroke: "#ef4444", text: "#fca5a5" },
};

const HORIZON_COLORS: Record<string, string> = {
  stabilization: "#f59e0b",
  evolution:     "#8b5cf6",
  innovation:    "#ec4899",
};

// ── Layout: Layered Sugiyama-inspired (left-to-right) ──────
function computeLayout(nodes: SprintNode[], topoOrder: string[], width: number, height: number) {
  const nodeMap = new Map(nodes.map(n => [n.id, n]));
  
  // Assign layers based on dependency depth
  const layers = new Map<string, number>();
  const maxDepth = (id: string, visited = new Set<string>()): number => {
    if (visited.has(id)) return 0;
    visited.add(id);
    if (layers.has(id)) return layers.get(id)!;
    const node = nodeMap.get(id);
    if (!node || node.dependencies.length === 0) {
      layers.set(id, 0);
      return 0;
    }
    const depth = 1 + Math.max(...node.dependencies.map(d => maxDepth(d, visited)));
    layers.set(id, depth);
    return depth;
  };
  
  nodes.forEach(n => maxDepth(n.id));
  
  // Group nodes by layer
  const layerGroups = new Map<number, string[]>();
  const maxLayer = Math.max(...Array.from(layers.values()), 0);
  
  for (const [id, layer] of Array.from(layers.entries())) {
    if (!layerGroups.has(layer)) layerGroups.set(layer, []);
    layerGroups.get(layer)!.push(id);
  }
  
  // Position nodes
  const padding = 80;
  const usableWidth = width - padding * 2;
  const usableHeight = height - padding * 2;
  const layerWidth = maxLayer > 0 ? usableWidth / maxLayer : usableWidth;
  
  const positions = new Map<string, { x: number; y: number }>();
  
  for (let layer = 0; layer <= maxLayer; layer++) {
    const group = layerGroups.get(layer) || [];
    const layerHeight = group.length > 0 ? usableHeight / group.length : usableHeight;
    
    group.forEach((id, idx) => {
      positions.set(id, {
        x: padding + layer * layerWidth,
        y: padding + idx * layerHeight + layerHeight / 2,
      });
    });
  }
  
  return positions;
}

// ── Edge path with curved arrows ───────────────────────────
function edgePath(x1: number, y1: number, x2: number, y2: number): string {
  const dx = x2 - x1;
  const cpOffset = Math.min(Math.abs(dx) * 0.4, 80);
  return `M ${x1} ${y1} C ${x1 + cpOffset} ${y1}, ${x2 - cpOffset} ${y2}, ${x2} ${y2}`;
}

// ── Component ──────────────────────────────────────────────
export function CriticalPathGraph({ nodes, criticalPath, width = 1200, height = 600 }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState({ width, height });

  // Responsive sizing
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver(entries => {
      for (const entry of entries) {
        setDimensions({
          width: Math.max(entry.contentRect.width, 600),
          height: Math.max(entry.contentRect.height, 400),
        });
      }
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // Compute positions
  const positions = useMemo(
    () => computeLayout(nodes, criticalPath.topologicalOrder, dimensions.width, dimensions.height),
    [nodes, criticalPath.topologicalOrder, dimensions.width, dimensions.height]
  );

  const criticalPathSet = useMemo(() => new Set(criticalPath.path), [criticalPath.path]);
  const bottleneckSet = useMemo(
    () => new Set(criticalPath.bottlenecks.map(b => b.id)),
    [criticalPath.bottlenecks]
  );

  // Critical path edges
  const criticalEdges = useMemo(() => {
    const edges = new Set<string>();
    for (let i = 0; i < criticalPath.path.length - 1; i++) {
      edges.add(`${criticalPath.path[i]}→${criticalPath.path[i + 1]}`);
    }
    return edges;
  }, [criticalPath.path]);

  // Build all edges
  const edges = useMemo(() => {
    const result: { from: string; to: string; isCritical: boolean }[] = [];
    for (const node of nodes) {
      for (const dep of node.dependencies) {
        const isCritical = criticalEdges.has(`${dep}→${node.id}`) || criticalEdges.has(`${node.id}→${dep}`);
        result.push({ from: dep, to: node.id, isCritical });
      }
    }
    return result;
  }, [nodes, criticalEdges]);

  // Pan handlers
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return;
    setDragging(true);
    setDragStart({ x: e.clientX - transform.x, y: e.clientY - transform.y });
  }, [transform]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!dragging) return;
    setTransform(t => ({ ...t, x: e.clientX - dragStart.x, y: e.clientY - dragStart.y }));
  }, [dragging, dragStart]);

  const handleMouseUp = useCallback(() => setDragging(false), []);

  // Zoom handler
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setTransform(t => ({
      ...t,
      scale: Math.min(Math.max(t.scale * delta, 0.3), 3),
    }));
  }, []);

  const nodeRadius = 28;

  return (
    <TooltipProvider>
      <div
        ref={containerRef}
        className="relative w-full bg-black/20 rounded-xl border border-white/5 overflow-hidden"
        style={{ height: `${height}px` }}
      >
        {/* Legend */}
        <div className="absolute top-3 left-3 z-10 flex gap-3 text-[10px] font-mono text-muted-foreground bg-background/80 backdrop-blur-sm rounded-lg px-3 py-2 border border-white/10">
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full bg-emerald-500/80 border border-emerald-400" /> Completed
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full bg-cyan-500/80 border border-cyan-400" /> Active
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full bg-slate-500/80 border border-slate-400" /> Planned
          </span>
          <span className="flex items-center gap-1">
            <span className="w-6 h-0.5 bg-red-500" /> Critical Path
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded border border-amber-400 bg-amber-500/20" /> Bottleneck
          </span>
        </div>

        {/* Zoom controls */}
        <div className="absolute top-3 right-3 z-10 flex flex-col gap-1">
          <button
            onClick={() => setTransform(t => ({ ...t, scale: Math.min(t.scale * 1.2, 3) }))}
            className="w-7 h-7 rounded bg-background/80 border border-white/10 text-foreground text-sm font-bold hover:bg-white/10 transition-colors"
          >+</button>
          <button
            onClick={() => setTransform(t => ({ ...t, scale: Math.max(t.scale * 0.8, 0.3) }))}
            className="w-7 h-7 rounded bg-background/80 border border-white/10 text-foreground text-sm font-bold hover:bg-white/10 transition-colors"
          >−</button>
          <button
            onClick={() => setTransform({ x: 0, y: 0, scale: 1 })}
            className="w-7 h-7 rounded bg-background/80 border border-white/10 text-foreground text-[10px] font-mono hover:bg-white/10 transition-colors"
          >⟲</button>
        </div>

        <svg
          ref={svgRef}
          width={dimensions.width}
          height={dimensions.height}
          className="cursor-grab active:cursor-grabbing"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
        >
          <defs>
            {/* Arrowhead marker */}
            <marker id="arrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#475569" />
            </marker>
            <marker id="arrow-critical" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#ef4444" />
            </marker>
            {/* Glow filter for critical path */}
            <filter id="glow-red">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="glow-cyan">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <g transform={`translate(${transform.x}, ${transform.y}) scale(${transform.scale})`}>
            {/* Edges */}
            {edges.map(({ from, to, isCritical }) => {
              const p1 = positions.get(from);
              const p2 = positions.get(to);
              if (!p1 || !p2) return null;
              
              const isHighlighted = hoveredNode === from || hoveredNode === to;
              
              return (
                <g key={`${from}-${to}`}>
                  <path
                    d={edgePath(p1.x + nodeRadius, p1.y, p2.x - nodeRadius, p2.y)}
                    fill="none"
                    stroke={isCritical ? "#ef4444" : isHighlighted ? "#06b6d4" : "#334155"}
                    strokeWidth={isCritical ? 3 : isHighlighted ? 2 : 1.5}
                    strokeDasharray={isCritical ? undefined : "6 3"}
                    markerEnd={isCritical ? "url(#arrow-critical)" : "url(#arrow)"}
                    filter={isCritical ? "url(#glow-red)" : undefined}
                    opacity={hoveredNode && !isHighlighted ? 0.2 : 1}
                    className="transition-opacity duration-200"
                  />
                </g>
              );
            })}

            {/* Nodes */}
            {nodes.map(node => {
              const pos = positions.get(node.id);
              if (!pos) return null;
              
              const colors = STATUS_COLORS[node.status] || STATUS_COLORS.planned;
              const isCritical = criticalPathSet.has(node.id);
              const isBottleneck = bottleneckSet.has(node.id);
              const isHovered = hoveredNode === node.id;
              const horizonColor = node.horizon ? HORIZON_COLORS[node.horizon] : undefined;
              const r = isBottleneck ? nodeRadius + 6 : nodeRadius;
              const dimmed = hoveredNode !== null && !isHovered && 
                !nodes.find(n => n.id === hoveredNode)?.dependencies.includes(node.id) &&
                !node.dependencies.includes(hoveredNode!);

              return (
                <Tooltip key={node.id}>
                  <TooltipTrigger asChild>
                    <g
                      onMouseEnter={() => setHoveredNode(node.id)}
                      onMouseLeave={() => setHoveredNode(null)}
                      className="cursor-pointer"
                      opacity={dimmed ? 0.25 : 1}
                      style={{ transition: "opacity 0.2s" }}
                    >
                      {/* Bottleneck warning ring */}
                      {isBottleneck && (
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r={r + 5}
                          fill="none"
                          stroke="#f59e0b"
                          strokeWidth={2}
                          strokeDasharray="4 2"
                          opacity={0.6}
                        />
                      )}
                      
                      {/* Critical path glow */}
                      {isCritical && (
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r={r + 3}
                          fill="none"
                          stroke="#ef4444"
                          strokeWidth={2}
                          filter="url(#glow-red)"
                          opacity={0.5}
                        />
                      )}
                      
                      {/* Progress arc background */}
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={r}
                        fill={colors.fill}
                        stroke={isHovered ? "#ffffff" : colors.stroke}
                        strokeWidth={isHovered ? 2.5 : 2}
                      />
                      
                      {/* Progress arc */}
                      {node.progress > 0 && node.progress < 100 && (
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r={r - 2}
                          fill="none"
                          stroke={colors.text}
                          strokeWidth={3}
                          strokeDasharray={`${(node.progress / 100) * 2 * Math.PI * (r - 2)} ${2 * Math.PI * (r - 2)}`}
                          strokeDashoffset={2 * Math.PI * (r - 2) * 0.25}
                          opacity={0.4}
                        />
                      )}
                      
                      {/* Horizon indicator dot */}
                      {horizonColor && (
                        <circle
                          cx={pos.x + r - 4}
                          cy={pos.y - r + 4}
                          r={4}
                          fill={horizonColor}
                          stroke={colors.fill}
                          strokeWidth={1.5}
                        />
                      )}
                      
                      {/* Sprint ID label */}
                      <text
                        x={pos.x}
                        y={pos.y - 3}
                        textAnchor="middle"
                        fill={colors.text}
                        fontSize={isBottleneck ? 11 : 10}
                        fontWeight="bold"
                        fontFamily="monospace"
                      >
                        {node.id}
                      </text>
                      
                      {/* Progress label */}
                      <text
                        x={pos.x}
                        y={pos.y + 10}
                        textAnchor="middle"
                        fill={colors.text}
                        fontSize={8}
                        fontFamily="monospace"
                        opacity={0.7}
                      >
                        {node.progress}%
                      </text>
                    </g>
                  </TooltipTrigger>
                  <TooltipContent
                    side="top"
                    className="bg-slate-900 border-2 border-slate-600 text-slate-100 shadow-xl max-w-xs"
                  >
                    <div className="space-y-1">
                      <div className="font-bold text-sm">{node.id}: {node.name}</div>
                      <div className="text-xs text-slate-300">
                        Status: <span className="font-mono" style={{ color: colors.text }}>{node.status}</span>
                      </div>
                      <div className="text-xs text-slate-300">
                        Progress: {node.completedCount}/{node.taskCount} tasks ({node.progress}%)
                      </div>
                      {node.horizon && (
                        <div className="text-xs text-slate-300">
                          Horizon: <span style={{ color: HORIZON_COLORS[node.horizon] }}>{node.horizon}</span>
                        </div>
                      )}
                      {node.dependencies.length > 0 && (
                        <div className="text-xs text-slate-400">
                          Depends on: {node.dependencies.join(", ")}
                        </div>
                      )}
                      {isCritical && (
                        <div className="text-xs text-red-400 font-semibold">⚠ On Critical Path</div>
                      )}
                      {isBottleneck && (
                        <div className="text-xs text-amber-400 font-semibold">
                          🔥 Bottleneck ({criticalPath.bottlenecks.find(b => b.id === node.id)?.dependentCount} dependents)
                        </div>
                      )}
                    </div>
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </g>
        </svg>
      </div>
    </TooltipProvider>
  );
}
