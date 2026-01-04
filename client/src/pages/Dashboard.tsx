import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, ArrowRight, FileText, CheckCircle2, PlusCircle } from "lucide-react";

export default function Dashboard() {
  return (
    <div className="p-8 space-y-8 bg-background min-h-screen text-foreground">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div className="space-y-2">
          <h1 className="text-4xl font-bold tracking-tight font-space-grotesk uppercase">My Workspace</h1>
          <p className="text-muted-foreground font-mono">
            Welcome back, <span className="font-bold text-foreground">Demo Admin</span>. Here is your daily briefing.
          </p>
        </div>
        <Button className="bg-black text-white hover:bg-black/90 font-mono uppercase tracking-wider">
          <Plus className="mr-2 h-4 w-4" /> New Stream
        </Button>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] rounded-lg">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-muted-foreground uppercase tracking-wider font-mono">Active Streams</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-5xl font-bold font-space-grotesk">3</div>
          </CardContent>
        </Card>
        <Card className="border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] rounded-lg">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-muted-foreground uppercase tracking-wider font-mono">Pending Reviews</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-5xl font-bold font-space-grotesk text-orange-500">1</div>
          </CardContent>
        </Card>
        <Card className="border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] rounded-lg">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-muted-foreground uppercase tracking-wider font-mono">Total MRR</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-5xl font-bold font-space-grotesk text-green-500">$150k</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Activity */}
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-xl font-bold font-space-grotesk flex items-center gap-2">
            <span className="text-foreground">⚡</span> RECENT ACTIVITY
          </h2>
          <div className="space-y-4">
            <Card className="border border-border hover:bg-accent/5 transition-colors">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="h-10 w-10 rounded-full border border-border flex items-center justify-center bg-background">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold">Uploaded Evidence</h3>
                  <p className="text-sm text-muted-foreground">on Project Alpha</p>
                </div>
                <span className="text-sm text-muted-foreground font-mono">2 hours ago</span>
              </CardContent>
            </Card>
            <Card className="border border-border hover:bg-accent/5 transition-colors">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="h-10 w-10 rounded-full border border-border flex items-center justify-center bg-background">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold">Gate Approved</h3>
                  <p className="text-sm text-muted-foreground">on Project Gamma</p>
                </div>
                <span className="text-sm text-muted-foreground font-mono">Yesterday</span>
              </CardContent>
            </Card>
            <Card className="border border-border hover:bg-accent/5 transition-colors">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="h-10 w-10 rounded-full border border-border flex items-center justify-center bg-background">
                  <PlusCircle className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold">Stream Created</h3>
                  <p className="text-sm text-muted-foreground">on Project Beta</p>
                </div>
                <span className="text-sm text-muted-foreground font-mono">2 days ago</span>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Quick Access */}
        <div className="space-y-6">
          <h2 className="text-xl font-bold font-space-grotesk flex items-center gap-2">
            <span className="text-foreground">⌘</span> QUICK ACCESS
          </h2>
          <div className="space-y-4">
            <Button variant="outline" className="w-full justify-between h-14 text-lg font-medium border-2 border-black hover:bg-accent/5">
              Main Dashboard <ArrowRight className="h-5 w-5" />
            </Button>
            <Button variant="outline" className="w-full justify-between h-14 text-lg font-medium border-2 border-black hover:bg-accent/5">
              Portfolio View <ArrowRight className="h-5 w-5" />
            </Button>
            <Button variant="outline" className="w-full justify-between h-14 text-lg font-medium border-2 border-black hover:bg-accent/5">
              My Profile <ArrowRight className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
