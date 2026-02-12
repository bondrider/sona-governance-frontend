import { Sprint } from "@/lib/sprints";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface RoadmapTimelineProps {
  sprints: Sprint[];
}

export function RoadmapTimeline({ sprints }: RoadmapTimelineProps) {
  return (
    <div className="w-full overflow-x-auto pb-6">
      <div className="min-w-[800px] relative pt-8 px-4">
        {/* Timeline Axis */}
        <div className="absolute top-1/2 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
        
        <div className="flex justify-between relative z-10">
          {sprints.map((sprint, index) => {
            const isActive = sprint.status === 'active';
            const isCompleted = sprint.status === 'completed';
            
            return (
              <motion.div 
                key={sprint.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="flex flex-col items-center group cursor-pointer"
              >
                {/* Node */}
                <div className={cn(
                  "w-4 h-4 rounded-full border-2 transition-all duration-300 relative",
                  isActive ? "bg-background border-primary scale-125 shadow-[0_0_15px_var(--primary)]" : 
                  isCompleted ? "bg-primary border-primary" : "bg-background border-muted-foreground/30 group-hover:border-primary/50"
                )}>
                  {isActive && (
                    <div className="absolute inset-0 rounded-full bg-primary animate-ping opacity-20" />
                  )}
                </div>

                {/* Label */}
                <div className="mt-4 text-center">
                  <div className={cn(
                    "font-mono text-xs mb-1 transition-colors",
                    isActive ? "text-primary font-bold" : "text-muted-foreground"
                  )}>
                    {sprint.id}
                  </div>
                  <div className={cn(
                    "text-xs font-medium max-w-[80px] leading-tight transition-colors",
                    isActive ? "text-foreground" : "text-muted-foreground group-hover:text-foreground"
                  )}>
                    {sprint.name}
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
