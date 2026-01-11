import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { History, Rewind, FastForward, Play, Pause, GitFork, Sparkles, Activity, AlertTriangle, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine } from "recharts";

interface TimeTravelDebuggerProps {
  className?: string;
}

export default function TimeTravelDebugger({ className }: TimeTravelDebuggerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(100); // 0-100 percentage
  const [simulationResult, setSimulationResult] = useState<any>(null);
  const [stabilityThreshold, setStabilityThreshold] = useState(90);
  const [riskTriggered, setRiskTriggered] = useState(false);

  const togglePlay = () => setIsPlaying(!isPlaying);

  const runSimulation = () => {
    setSimulationResult(null);
    setRiskTriggered(false);
    
    setTimeout(() => {
      // Mock simulation logic
      const predictedStability = 88; // Simulated result
      const isRisk = predictedStability < stabilityThreshold;
      
      setRiskTriggered(isRisk);
      setSimulationResult({
        velocity: "+15%",
        stability: "-5%", // Resulting in 88% (assuming base was ~93%)
        risk: isRisk ? "CRITICAL" : "ELEVATED",
        confidence: "87%",
        rawStability: predictedStability
      });
    }, 1500);
  };

  return (
    <Card className={cn("cyber-card", className)}>
      <CardHeader className="border-b border-primary/10 pb-4">
        <CardTitle className="flex items-center gap-2 text-lg text-accent">
          <History className="w-5 h-5" />
          TIME-TRAVEL DEBUGGER
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-6 space-y-6">
        {/* Timeline Visualization */}
        <div className="h-32 bg-background border border-primary/20 relative overflow-hidden group">
          {/* Grid lines */}
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(0,255,255,0.05)_1px,transparent_1px)] bg-[size:20px_100%]" />
          
          {/* Event Markers (Mock Data) */}
          <div className="absolute top-1/2 left-[20%] w-2 h-2 bg-primary rounded-full transform -translate-y-1/2 shadow-[0_0_10px_var(--primary)]" />
          <div className="absolute top-1/2 left-[45%] w-2 h-2 bg-destructive rounded-full transform -translate-y-1/2 shadow-[0_0_10px_var(--destructive)]" />
          <div className="absolute top-1/2 left-[80%] w-2 h-2 bg-secondary rounded-full transform -translate-y-1/2 shadow-[0_0_10px_var(--secondary)]" />
          
          {/* Playhead */}
          <div 
            className="absolute top-0 bottom-0 w-0.5 bg-accent z-10 transition-all duration-100"
            style={{ left: `${currentTime}%` }}
          >
            <div className="absolute top-0 -translate-x-1/2 bg-accent text-accent-foreground text-[10px] px-1 font-mono">
              T-{100 - currentTime}s
            </div>
          </div>

          {/* State Preview Overlay */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-background/80 backdrop-blur-sm">
            <div className="text-xs font-mono text-center">
              <p className="text-primary">SNAPSHOT #4921</p>
              <p className="text-muted-foreground">Status: PROCESSING</p>
              <p className="text-muted-foreground">Tasks: 14/20</p>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="space-y-4">
          <Slider 
            value={[currentTime]} 
            max={100} 
            step={1} 
            onValueChange={(val) => setCurrentTime(val[0])}
            className="cursor-pointer"
          />
          
          <div className="flex justify-center gap-4">
            <Button variant="ghost" size="icon" className="hover:text-primary">
              <Rewind className="w-5 h-5" />
            </Button>
            <Button 
              variant="outline" 
              size="icon" 
              className={cn("border-primary/50 hover:bg-primary/20", isPlaying && "bg-primary/20 text-primary")}
              onClick={togglePlay}
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            </Button>
            <Button variant="ghost" size="icon" className="hover:text-primary">
              <FastForward className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* State Diff View */}
        <div className="p-3 bg-background/50 border border-primary/10 font-mono text-xs space-y-1">
          <div className="flex justify-between text-muted-foreground border-b border-primary/10 pb-1 mb-2">
            <span>PROPERTY</span>
            <span>VALUE</span>
          </div>
          <div className="flex justify-between">
            <span className="text-primary">agent.status</span>
            <span>"RUNNING"</span>
          </div>
          <div className="flex justify-between">
            <span className="text-primary">memory.usage</span>
            <span className="text-yellow-500">452MB</span>
          </div>
          <div className="flex justify-between">
            <span className="text-primary">current_task</span>
            <span className="truncate max-w-[150px]">"Analyze market trends..."</span>
          </div>
        </div>

        {/* What-If Simulation Trigger */}
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="secondary" className="w-full mt-4 gap-2 font-mono text-xs">
              <GitFork className="w-4 h-4" />
              RUN "WHAT-IF" SIMULATION
            </Button>
          </DialogTrigger>
          <DialogContent className="cyber-card border-primary/20">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-accent">
                <Sparkles className="w-5 h-5" />
                SIMULATION PARAMETERS
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label className="text-xs font-mono text-muted-foreground">BASE SNAPSHOT</Label>
                <div className="p-2 bg-background/50 border border-primary/10 text-xs font-mono text-primary">
                  SNAPSHOT #4921 (T-{100 - currentTime}s)
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-mono text-muted-foreground">PARAMETER: CREATIVITY TEMP</Label>
                <div className="flex items-center gap-4">
                  <Slider defaultValue={[0.8]} max={1} step={0.1} className="flex-1" />
                  <span className="font-mono text-xs w-8">0.8</span>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-primary/10">
                <Label className="text-xs font-mono text-muted-foreground flex items-center gap-2">
                  <ShieldAlert className="w-3 h-3" />
                  RISK TRIGGER: MIN STABILITY (%)
                </Label>
                <div className="flex items-center gap-4">
                  <Slider 
                    value={[stabilityThreshold]} 
                    onValueChange={(v) => setStabilityThreshold(v[0])} 
                    max={100} 
                    step={1} 
                    className="flex-1" 
                  />
                  <span className="font-mono text-xs w-8 text-accent">{stabilityThreshold}%</span>
                </div>
              </div>
              
              {simulationResult ? (
                <div className="mt-4 p-4 bg-primary/5 border border-primary/20 rounded space-y-2 animate-in fade-in zoom-in duration-300">
                  <div className="text-xs font-bold text-accent mb-2 flex justify-between items-center">
                    <span>PREDICTED OUTCOME</span>
                    {riskTriggered && (
                      <span className="flex items-center gap-1 text-destructive animate-pulse">
                        <AlertTriangle className="w-3 h-3" />
                        THRESHOLD BREACHED
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs font-mono mb-4">
                    <div className="text-muted-foreground">VELOCITY:</div>
                    <div className="text-green-400">{simulationResult.velocity}</div>
                    <div className="text-muted-foreground">STABILITY:</div>
                    <div className={cn(riskTriggered ? "text-destructive font-bold" : "text-red-400")}>
                      {simulationResult.stability} ({simulationResult.rawStability}%)
                    </div>
                    <div className="text-muted-foreground">RISK:</div>
                    <div className={cn(riskTriggered ? "text-destructive" : "text-yellow-500")}>
                      {simulationResult.risk}
                    </div>
                    <div className="text-muted-foreground">CONFIDENCE:</div>
                    <div className="text-primary">{simulationResult.confidence}</div>
                  </div>
                  
                  {/* Trajectory Chart */}
                  <div className="h-32 w-full mt-4 border border-primary/10 bg-background/50 rounded p-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={[
                        { time: 'T0', base: 100, sim: 100 },
                        { time: 'T1', base: 102, sim: 105 },
                        { time: 'T2', base: 101, sim: 112 },
                        { time: 'T3', base: 103, sim: 118 },
                        { time: 'T4', base: 102, sim: 125 },
                        { time: 'T5', base: 104, sim: 115 },
                      ]}>
                        <XAxis dataKey="time" hide />
                        <YAxis hide domain={['dataMin - 10', 'dataMax + 10']} />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#000', border: '1px solid #333', fontSize: '10px' }}
                          itemStyle={{ padding: 0 }}
                        />
                        <Line type="monotone" dataKey="base" stroke="#666" strokeWidth={1} dot={false} strokeDasharray="3 3" />
                        <Line type="monotone" dataKey="sim" stroke="#a855f7" strokeWidth={2} dot={{ r: 2, fill: '#a855f7' }} />
                      </LineChart>
                    </ResponsiveContainer>
                    <div className="flex justify-center gap-4 mt-1 text-[10px] font-mono">
                      <div className="flex items-center gap-1"><div className="w-2 h-0.5 bg-gray-500"></div> BASELINE</div>
                      <div className="flex items-center gap-1"><div className="w-2 h-0.5 bg-purple-500"></div> SIMULATED</div>
                    </div>
                  </div>
                </div>
              ) : (
                <Button onClick={runSimulation} className="w-full mt-4 gap-2">
                  <Activity className="w-4 h-4" />
                  EXECUTE SIMULATION
                </Button>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
