import type { Sprint } from "@/hooks/useSprintData";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface RoadmapTimelineProps {
  sprints: Sprint[];
}

const horizonNodeColors = {
  stabilization: {
    active: "border-red-400 shadow-[0_0_12px_rgba(239,68,68,0.5)]",
    completed: "bg-red-500 border-red-500",
    planned: "border-red-500/40 group-hover:border-red-400/60",
  },
  consolidation: {
    active: "border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.5)]",
    completed: "bg-amber-500 border-amber-500",
    planned: "border-amber-500/40 group-hover:border-amber-400/60",
  },
  evolution: {
    active: "border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.5)]",
    completed: "bg-emerald-500 border-emerald-500",
    planned: "border-emerald-500/40 group-hover:border-emerald-400/60",
  },
};

const horizonTextColors = {
  stabilization: "text-red-400",
  consolidation: "text-amber-400",
  evolution: "text-emerald-400",
};

export function RoadmapTimeline({ sprints }: RoadmapTimelineProps) {
  return (
    <div className="w-full overflow-x-auto pb-6">
      <div className="min-w-[1100px] relative pt-8 px-4">
        {/* Timeline Axis with gradient segments */}
        <div className="absolute top-1/2 left-0 w-full h-0.5">
          <div className="w-full h-full bg-gradient-to-r from-red-500/30 via-amber-500/30 to-emerald-500/30" />
        </div>

        {/* Horizon Labels */}
        <div className="absolute top-0 left-0 w-full flex">
          <div className="flex-[3] text-center">
            <span className="text-[10px] uppercase tracking-widest text-red-400/60 font-mono">Stabilization</span>
          </div>
          <div className="flex-[5] text-center">
            <span className="text-[10px] uppercase tracking-widest text-amber-400/60 font-mono">Consolidation</span>
          </div>
          <div className="flex-[8] text-center">
            <span className="text-[10px] uppercase tracking-widest text-emerald-400/60 font-mono">Evolution</span>
          </div>
        </div>
        
        <div className="flex justify-between relative z-10">
          {sprints.map((sprint, index) => {
            const isActive = sprint.status === 'active';
            const isCompleted = sprint.status === 'completed';
            const colors = horizonNodeColors[sprint.horizon];
            const textColor = horizonTextColors[sprint.horizon];
            
            return (
              <motion.div 
                key={sprint.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.06 }}
                className="flex flex-col items-center group cursor-pointer"
              >
                {/* Node */}
                <div className={cn(
                  "w-3.5 h-3.5 rounded-full border-2 transition-all duration-300 relative bg-background",
                  isActive ? cn(colors.active, "scale-150") : 
                  isCompleted ? colors.completed : colors.planned
                )}>
                  {isActive && (
                    <div className="absolute inset-0 rounded-full bg-primary animate-ping opacity-20" />
                  )}
                </div>

                {/* Label */}
                <div className="mt-3 text-center">
                  <div className={cn(
                    "font-mono text-[10px] mb-0.5 transition-colors",
                    isActive ? cn(textColor, "font-bold") : "text-muted-foreground"
                  )}>
                    {sprint.id}
                  </div>
                  <div className={cn(
                    "text-[10px] font-medium max-w-[65px] leading-tight transition-colors",
                    isActive ? "text-foreground" : "text-muted-foreground/60 group-hover:text-foreground"
                  )}>
                    {sprint.name}
                  </div>
                  {/* Task count */}
                  <div className="text-[9px] text-muted-foreground/40 font-mono mt-0.5">
                    {sprint.tasks.length}t
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
