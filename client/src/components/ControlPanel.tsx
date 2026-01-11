import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Play, Pause, Square, RotateCw, ShieldAlert, Activity } from "lucide-react";
import { cn } from "@/lib/utils";

interface ControlPanelProps {
  className?: string;
}

export default function ControlPanel({ className }: ControlPanelProps) {
  const [selectedCell, setSelectedCell] = useState<string>("ALL");
  const [commandStatus, setCommandStatus] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<string>("ADMIN"); // Mock user role

  const cells = ["ALL", "CORE", "CREATIVE", "VISUAL", "MARKET", "USER", "TECHNICAL"];

  const handleCommand = (command: string) => {
    if (userRole !== "ADMIN" && userRole !== "OPERATOR") {
      setCommandStatus("ACCESS DENIED: Insufficient Permissions");
      setTimeout(() => setCommandStatus(null), 3000);
      return;
    }
    setCommandStatus(`Sending ${command} to ${selectedCell}...`);
    // In a real implementation, this would call an API endpoint
    setTimeout(() => {
      setCommandStatus(`Command ${command} sent to ${selectedCell}`);
      setTimeout(() => setCommandStatus(null), 3000);
    }, 800);
  };

  return (
    <Card className={cn("cyber-card", className)}>
      <CardHeader className="border-b border-primary/10 pb-4">
        <CardTitle className="flex items-center gap-2 text-lg text-secondary">
          <ShieldAlert className="w-5 h-5" />
          COMMAND CENTER
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-6 space-y-6">
        {/* Target Selection */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-muted-foreground tracking-wider">TARGET SYSTEM</label>
          <div className="flex flex-wrap gap-2">
            {cells.map((cell) => (
              <button
                key={cell}
                onClick={() => setSelectedCell(cell)}
                className={cn(
                  "px-3 py-1 text-xs font-mono border transition-all",
                  selectedCell === cell
                    ? "bg-secondary/20 border-secondary text-secondary font-bold shadow-[0_0_10px_rgba(168,85,247,0.3)]"
                    : "bg-background border-primary/20 text-muted-foreground hover:border-primary/50 hover:text-foreground"
                )}
              >
                {cell}
              </button>
            ))}
          </div>
        </div>

        {/* Command Actions */}
        <div className="grid grid-cols-2 gap-4">
          <Button 
            variant="outline" 
            className="border-primary/50 hover:bg-primary/10 hover:text-primary text-primary font-mono"
            onClick={() => handleCommand("START")}
          >
            <Play className="w-4 h-4 mr-2" /> START
          </Button>
          <Button 
            variant="outline" 
            className="border-yellow-500/50 hover:bg-yellow-500/10 hover:text-yellow-500 text-yellow-500 font-mono"
            onClick={() => handleCommand("PAUSE")}
          >
            <Pause className="w-4 h-4 mr-2" /> PAUSE
          </Button>
          <Button 
            variant="outline" 
            className="border-destructive/50 hover:bg-destructive/10 hover:text-destructive text-destructive font-mono"
            onClick={() => handleCommand("STOP")}
          >
            <Square className="w-4 h-4 mr-2 fill-current" /> STOP
          </Button>
          <Button 
            variant="outline" 
            className="border-secondary/50 hover:bg-secondary/10 hover:text-secondary text-secondary font-mono"
            onClick={() => handleCommand("RESTART")}
          >
            <RotateCw className="w-4 h-4 mr-2" /> RESTART
          </Button>
        </div>

        {/* Status Feedback */}
        <div className="h-8 flex items-center justify-center border border-primary/10 bg-background/50 text-xs font-mono text-muted-foreground relative">
          {commandStatus ? (
            <span className={cn(
              "flex items-center gap-2 animate-pulse",
              commandStatus.includes("DENIED") ? "text-destructive" : "text-primary"
            )}>
              {commandStatus.includes("DENIED") ? <ShieldAlert className="w-3 h-3" /> : <Activity className="w-3 h-3" />} 
              {commandStatus}
            </span>
          ) : (
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              READY FOR COMMAND
            </div>
          )}
          
          {/* Role Indicator (Mock) */}
          <div className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] border border-primary/20 px-1 rounded text-primary/50 cursor-pointer hover:text-primary hover:border-primary" onClick={() => setUserRole(userRole === "ADMIN" ? "VIEWER" : "ADMIN")}>
            ROLE: {userRole}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
