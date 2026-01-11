import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GitBranch, Dna, ArrowRight, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface EvolutionaryLineageProps {
  className?: string;
}

export default function EvolutionaryLineage({ className }: EvolutionaryLineageProps) {
  const [generations, setGenerations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await api.getEvolutionData();
        setGenerations(data);
      } catch (error) {
        console.error("Failed to fetch evolution data", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    
    // Poll for updates every 5 seconds
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <Card className={cn("cyber-card animate-pulse", className)}>
        <CardHeader className="border-b border-primary/10 pb-4">
          <CardTitle className="flex items-center gap-2 text-lg text-secondary">
            <Dna className="w-5 h-5" />
            LOADING LINEAGE...
          </CardTitle>
        </CardHeader>
        <CardContent className="h-40" />
      </Card>
    );
  }

  return (
    <Card className={cn("cyber-card", className)}>
      <CardHeader className="border-b border-primary/10 pb-4">
        <CardTitle className="flex items-center gap-2 text-lg text-secondary">
          <Dna className="w-5 h-5" />
          EVOLUTIONARY LINEAGE
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-6">
        <div className="relative">
          {/* Connecting Line */}
          <div className="absolute top-8 left-0 right-0 h-0.5 bg-primary/20 -z-10" />

          <div className="flex justify-between items-start overflow-x-auto pb-4 gap-8">
            {generations.map((gen, index) => (
              <div key={gen.id} className="flex flex-col items-center min-w-[120px] group">
                {/* Node */}
                <div className={cn(
                  "w-16 h-16 rounded-full border-2 flex items-center justify-center bg-background relative transition-all duration-300",
                  gen.status === "ACTIVE" ? "border-primary shadow-[0_0_15px_var(--primary)] scale-110" :
                  gen.status === "CANDIDATE" ? "border-secondary border-dashed animate-pulse" :
                  "border-muted-foreground/30 opacity-70"
                )}>
                  <GitBranch className={cn(
                    "w-6 h-6",
                    gen.status === "ACTIVE" ? "text-primary" :
                    gen.status === "CANDIDATE" ? "text-secondary" :
                    "text-muted-foreground"
                  )} />
                  
                  {/* Generation Badge */}
                  <div className="absolute -top-2 -right-2 bg-background border border-primary/30 text-[10px] px-1.5 py-0.5 rounded-full font-mono">
                    GEN {gen.id}
                  </div>
                </div>

                {/* Details */}
                <div className="mt-4 text-center space-y-1">
                  <div className="text-xs font-bold font-mono">
                    FITNESS: <span className={cn(
                      gen.fitness > 0.9 ? "text-accent" : "text-primary"
                    )}>{(gen.fitness * 100).toFixed(0)}%</span>
                  </div>
                  <div className="text-[10px] text-muted-foreground flex items-center justify-center gap-1">
                    <Zap className="w-3 h-3" /> {gen.mutations} MUTATIONS
                  </div>
                  <div className={cn(
                    "text-[10px] px-2 py-0.5 rounded-full border inline-block mt-1",
                    gen.status === "ACTIVE" ? "border-primary/50 text-primary bg-primary/10" :
                    gen.status === "CANDIDATE" ? "border-secondary/50 text-secondary bg-secondary/10" :
                    "border-muted/50 text-muted-foreground"
                  )}>
                    {gen.status}
                  </div>
                </div>

                {/* Arrow to next */}
                {index < generations.length - 1 && (
                  <div className="absolute top-8 -right-4 text-primary/20">
                    <ArrowRight className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Mutation Details (Active Gen) */}
        <div className="mt-6 p-4 bg-primary/5 border border-primary/10 rounded-sm">
          <h4 className="text-xs font-bold text-primary mb-2 flex items-center gap-2">
            <Zap className="w-3 h-3" /> ACTIVE MUTATIONS (GEN 3)
          </h4>
          <ul className="space-y-2 text-xs font-mono text-muted-foreground">
            <li className="flex items-start gap-2">
              <span className="text-accent">+</span>
              <span>Increased prompt temperature for Creative Cell (0.7 -&gt; 0.85)</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-accent">+</span>
              <span>Added "Cybernetic" keyword constraint to Visual Artist</span>
            </li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
