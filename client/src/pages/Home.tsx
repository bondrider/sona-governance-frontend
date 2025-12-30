import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, Plus, ArrowRight, LayoutDashboard, FileText } from "lucide-react";
import { Link } from "wouter";

export default function Home() {
  const { user, hasRole } = useAuth();

  return (
    <div className="container mx-auto p-8 space-y-8">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-4xl font-black uppercase tracking-tighter">
            My Workspace
          </h1>
          <p className="text-muted-foreground font-mono mt-2">
            Welcome back, <span className="font-bold text-black">{user?.name || 'Guest'}</span>. Here is your daily briefing.
          </p>
        </div>
        <div className="flex gap-2">
          {hasRole(['admin', 'builder']) && (
            <Link href="/dashboard">
              <Button className="btn-brutal bg-black text-white hover:bg-zinc-800">
                <Plus className="mr-2 h-4 w-4" /> NEW STREAM
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-mono text-muted-foreground uppercase">Active Streams</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black">3</div>
          </CardContent>
        </Card>
        <Card className="border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-mono text-muted-foreground uppercase">Pending Reviews</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black text-orange-600">1</div>
          </CardContent>
        </Card>
        <Card className="border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-mono text-muted-foreground uppercase">Total MRR</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black text-green-600">$150k</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Activity */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-xl font-bold uppercase flex items-center gap-2">
            <Activity className="h-5 w-5" /> Recent Activity
          </h2>
          <div className="space-y-2">
            {[
              { action: 'Uploaded Evidence', target: 'Project Alpha', time: '2 hours ago', icon: FileText },
              { action: 'Gate Approved', target: 'Project Gamma', time: 'Yesterday', icon: CheckCircle },
              { action: 'Stream Created', target: 'Project Beta', time: '2 days ago', icon: Plus },
            ].map((item, i) => (
              <div key={i} className="flex items-center justify-between p-4 bg-white border border-black hover:bg-zinc-50 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="bg-zinc-100 p-2 rounded-full border border-black">
                    <item.icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-bold text-sm">{item.action}</p>
                    <p className="text-xs text-muted-foreground">on {item.target}</p>
                  </div>
                </div>
                <span className="text-xs font-mono text-muted-foreground">{item.time}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Links */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold uppercase flex items-center gap-2">
            <LayoutDashboard className="h-5 w-5" /> Quick Access
          </h2>
          <div className="grid gap-2">
            <Link href="/dashboard">
              <Button variant="outline" className="w-full justify-between border-2 border-black h-12 hover:bg-zinc-100">
                Main Dashboard <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/portfolio">
              <Button variant="outline" className="w-full justify-between border-2 border-black h-12 hover:bg-zinc-100">
                Portfolio View <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/profile">
              <Button variant="outline" className="w-full justify-between border-2 border-black h-12 hover:bg-zinc-100">
                My Profile <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function CheckCircle({ className }: { className?: string }) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}
