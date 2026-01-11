import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Shield, Lock, AlertTriangle, CheckCircle, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";

interface AuditLogProps {
  className?: string;
}

interface LogEntry {
  id: string;
  timestamp: string;
  user: string;
  role: string;
  action: string;
  target: string;
  status: 'SUCCESS' | 'DENIED' | 'PENDING';
}

export default function AuditLog({ className }: AuditLogProps) {
  // Mock audit data
  const logs: LogEntry[] = [
    { id: 'log_1', timestamp: '10:42:15', user: 'admin_01', role: 'ADMIN', action: 'START_CELL', target: 'CREATIVE', status: 'SUCCESS' },
    { id: 'log_2', timestamp: '10:41:30', user: 'operator_03', role: 'OPERATOR', action: 'PAUSE_SYSTEM', target: 'ALL', status: 'DENIED' },
    { id: 'log_3', timestamp: '10:40:12', user: 'admin_01', role: 'ADMIN', action: 'UPDATE_CONFIG', target: 'EVOLUTION', status: 'SUCCESS' },
    { id: 'log_4', timestamp: '10:38:55', user: 'viewer_05', role: 'VIEWER', action: 'EXECUTE_CMD', target: 'CORE', status: 'DENIED' },
    { id: 'log_5', timestamp: '10:35:20', user: 'system', role: 'SYSTEM', action: 'AUTO_SCALE', target: 'TECHNICAL', status: 'SUCCESS' },
  ];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'SUCCESS': return <CheckCircle className="w-3 h-3 text-green-500" />;
      case 'DENIED': return <Lock className="w-3 h-3 text-red-500" />;
      case 'PENDING': return <Clock className="w-3 h-3 text-yellow-500" />;
      default: return <AlertTriangle className="w-3 h-3 text-gray-500" />;
    }
  };

  return (
    <Card className={cn("cyber-card", className)}>
      <CardHeader className="border-b border-primary/10 pb-4">
        <CardTitle className="flex items-center gap-2 text-lg text-accent">
          <Shield className="w-5 h-5" />
          SECURITY AUDIT LOG
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="grid grid-cols-12 gap-2 p-3 text-[10px] font-mono text-muted-foreground border-b border-primary/10 bg-primary/5">
          <div className="col-span-2">TIMESTAMP</div>
          <div className="col-span-2">USER</div>
          <div className="col-span-2">ROLE</div>
          <div className="col-span-3">ACTION</div>
          <div className="col-span-2">TARGET</div>
          <div className="col-span-1 text-right">STATUS</div>
        </div>
        <ScrollArea className="h-[200px]">
          <div className="divide-y divide-primary/5">
            {logs.map((log) => (
              <div key={log.id} className="grid grid-cols-12 gap-2 p-3 text-xs font-mono hover:bg-primary/5 transition-colors">
                <div className="col-span-2 text-muted-foreground">{log.timestamp}</div>
                <div className="col-span-2 text-primary">{log.user}</div>
                <div className="col-span-2 text-xs opacity-70">{log.role}</div>
                <div className="col-span-3 font-bold">{log.action}</div>
                <div className="col-span-2 text-secondary">{log.target}</div>
                <div className="col-span-1 flex justify-end items-center gap-1">
                  {getStatusIcon(log.status)}
                  <span className={cn(
                    "text-[10px]",
                    log.status === 'SUCCESS' ? 'text-green-500' : 
                    log.status === 'DENIED' ? 'text-red-500' : 'text-yellow-500'
                  )}>{log.status}</span>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
