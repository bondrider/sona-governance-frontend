import { AdminSidebar } from "@/components/AdminSidebar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search, FileText, ShieldCheck, UserPlus, Trash2, Settings } from "lucide-react";
import { useState } from "react";

export default function AuditLog() {
  const [searchTerm, setSearchTerm] = useState("");

  // Mock audit data
  const logs = [
    { id: 1, user: "Admin User", action: "Approved Gate 2", target: "Stream #101", time: "2 mins ago", type: "approval" },
    { id: 2, user: "Builder Bob", action: "Uploaded P&L", target: "Stream #102", time: "15 mins ago", type: "upload" },
    { id: 3, user: "Admin User", action: "Changed Settings", target: "Global Config", time: "1 hour ago", type: "settings" },
    { id: 4, user: "Gatekeeper Jill", action: "Rejected Gate 1", target: "Stream #103", time: "3 hours ago", type: "rejection" },
    { id: 5, user: "Builder Bob", action: "Created Stream", target: "Stream #104", time: "5 hours ago", type: "create" },
    { id: 6, user: "Admin User", action: "Added User", target: "Sarah Smith", time: "1 day ago", type: "user" },
  ];

  const filteredLogs = logs.filter(log => 
    log.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.target.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getIcon = (type: string) => {
    switch (type) {
      case 'approval': return <ShieldCheck className="h-4 w-4 text-green-600" />;
      case 'rejection': return <Trash2 className="h-4 w-4 text-red-600" />;
      case 'upload': return <FileText className="h-4 w-4 text-blue-600" />;
      case 'settings': return <Settings className="h-4 w-4 text-orange-600" />;
      case 'user': return <UserPlus className="h-4 w-4 text-purple-600" />;
      default: return <FileText className="h-4 w-4" />;
    }
  };

  return (
    <div className="flex h-screen bg-background">
      <AdminSidebar />
      <main className="flex-1 overflow-y-auto p-8">
        <div className="max-w-6xl mx-auto space-y-8">
          
          {/* Header */}
          <div>
            <h1 className="text-3xl font-black uppercase mb-2">Global Audit Log</h1>
            <p className="text-muted-foreground font-mono">Track every action taken within the system for compliance.</p>
          </div>

          <Card className="border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
            <CardHeader className="bg-secondary/50 border-b-2 border-black flex flex-row items-center justify-between">
              <div>
                <CardTitle className="uppercase">System Activity</CardTitle>
                <CardDescription>Showing {filteredLogs.length} events</CardDescription>
              </div>
              <div className="relative w-64">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Search logs..." 
                  className="pl-8 border-black bg-white"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b-2 border-black hover:bg-transparent">
                    <TableHead className="font-bold uppercase text-black">User</TableHead>
                    <TableHead className="font-bold uppercase text-black">Action</TableHead>
                    <TableHead className="font-bold uppercase text-black">Target</TableHead>
                    <TableHead className="font-bold uppercase text-black text-right">Timestamp</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.map((log) => (
                    <TableRow key={log.id} className="border-b border-zinc-200 hover:bg-zinc-50">
                      <TableCell className="font-medium">{log.user}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getIcon(log.type)}
                          {log.action}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono text-xs bg-white">
                          {log.target}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs text-muted-foreground">
                        {log.time}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

        </div>
      </main>
    </div>
  );
}
