import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, Cpu, Database, Network, Users, Zap } from "lucide-react";
import ControlPanel from "@/components/ControlPanel";
import TimeTravelDebugger from "@/components/TimeTravelDebugger";
import EvolutionaryLineage from "@/components/EvolutionaryLineage";
import AuditLog from "@/components/AuditLog";

export default function Home() {
  return (
    <DashboardLayout>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-3xl font-bold text-foreground">SYSTEM OVERVIEW</h2>
          <p className="text-muted-foreground mt-1">Real-time monitoring of the SONA Collective</p>
        </div>
        <div className="flex gap-4">
          <div className="flex items-center gap-2 px-4 py-2 bg-primary/10 border border-primary/30 text-primary text-sm">
            <div className="w-2 h-2 bg-primary rounded-full animate-pulse" />
            SYSTEM HEALTHY
          </div>
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <MetricCard 
          title="ACTIVE AGENTS" 
          value="30" 
          subtext="All systems nominal" 
          icon={Users} 
          color="text-primary" 
        />
        <MetricCard 
          title="TASK VELOCITY" 
          value="1,240" 
          subtext="Tasks / Hour" 
          icon={Zap} 
          color="text-secondary" 
        />
        <MetricCard 
          title="TOKEN USAGE" 
          value="45.2M" 
          subtext="Total processed" 
          icon={Database} 
          color="text-accent" 
        />
        <MetricCard 
          title="AVG LATENCY" 
          value="124ms" 
          subtext="Response time" 
          icon={Activity} 
          color="text-foreground" 
        />
      </div>

      {/* Main Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Control Panel & Time Travel (New Column) */}
        <div className="space-y-6 lg:col-span-1 order-1 lg:order-1">
          <ControlPanel />
          <TimeTravelDebugger />
        </div>

        {/* Center Column */}
        <div className="space-y-6 lg:col-span-2 order-2 lg:order-2">
          {/* Evolutionary Lineage */}
          <div className="overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
            <div className="min-w-[600px] sm:min-w-0">
              <EvolutionaryLineage />
            </div>
          </div>

          {/* Audit Log */}
          <AuditLog />

          {/* System Status */}
          <Card className="cyber-card">
          <CardHeader className="border-b border-primary/10 pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Network className="w-5 h-5 text-primary" />
              INTELLIGENCE CELLS STATUS
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <StatusRow label="CORE CELL" status="OPERATIONAL" load={45} />
            <StatusRow label="CREATIVE CELL" status="OPERATIONAL" load={78} />
            <StatusRow label="VISUAL CELL" status="PROCESSING" load={92} />
            <StatusRow label="MARKET CELL" status="IDLE" load={12} />
            <StatusRow label="USER CELL" status="OPERATIONAL" load={34} />
            <StatusRow label="TECHNICAL CELL" status="MAINTENANCE" load={0} isWarning />
          </CardContent>
        </Card>

        {/* Recent Alerts */}
        <Card className="cyber-card">
          <CardHeader className="border-b border-primary/10 pb-4">
            <CardTitle className="flex items-center gap-2 text-lg text-accent">
              <Activity className="w-5 h-5" />
              RECENT ALERTS
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            <AlertItem 
              time="10:42:15" 
              level="WARN" 
              message="High latency detected in Visual Cell" 
            />
            <AlertItem 
              time="10:38:00" 
              level="INFO" 
              message="Evolution cycle #452 completed" 
              color="text-primary"
            />
            <AlertItem 
              time="10:15:22" 
              level="CRIT" 
              message="API Rate limit approaching (90%)" 
              color="text-destructive"
            />
            <AlertItem 
              time="09:55:10" 
              level="INFO" 
              message="New agent gene mutation accepted" 
              color="text-secondary"
            />
          </CardContent>
        </Card>

        {/* Resource Usage */}
        <Card className="cyber-card">
          <CardHeader className="border-b border-primary/10 pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Cpu className="w-5 h-5 text-secondary" />
              RESOURCE CONSUMPTION
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="h-64 w-full bg-primary/5 border border-primary/10 flex items-center justify-center text-muted-foreground">
              [ REAL-TIME METRICS CHART PLACEHOLDER ]
            </div>
          </CardContent>
        </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}

function MetricCard({ title, value, subtext, icon: Icon, color }: any) {
  return (
    <Card className="cyber-card hover:bg-primary/5 transition-colors">
      <CardContent className="p-6">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-xs font-bold text-muted-foreground tracking-wider">{title}</p>
            <h3 className={`text-3xl font-bold mt-2 ${color}`}>{value}</h3>
            <p className="text-xs text-muted-foreground mt-1">{subtext}</p>
          </div>
          <div className={`p-2 bg-background border border-primary/20 ${color}`}>
            <Icon className="w-5 h-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function StatusRow({ label, status, load, isWarning }: any) {
  return (
    <div className="p-4 border border-primary/10 bg-background/50 flex justify-between items-center">
      <div>
        <p className="font-bold text-sm">{label}</p>
        <div className="flex items-center gap-2 mt-1">
          <div className={`w-2 h-2 rounded-full ${isWarning ? 'bg-accent animate-pulse' : 'bg-primary'}`} />
          <span className="text-xs text-muted-foreground">{status}</span>
        </div>
      </div>
      <div className="text-right">
        <p className="text-xs text-muted-foreground">LOAD</p>
        <p className={`font-mono font-bold ${load > 80 ? 'text-accent' : 'text-primary'}`}>{load}%</p>
      </div>
    </div>
  );
}

function AlertItem({ time, level, message, color = "text-accent" }: any) {
  return (
    <div className="flex gap-3 items-start text-sm border-b border-primary/5 pb-2 last:border-0">
      <span className="font-mono text-muted-foreground text-xs mt-0.5">{time}</span>
      <div>
        <span className={`font-bold text-xs px-1.5 py-0.5 border border-current ${color} mr-2`}>{level}</span>
        <span className="text-foreground/80">{message}</span>
      </div>
    </div>
  );
}
