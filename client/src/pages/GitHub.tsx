import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GitHubSyncPanel } from "@/components/GitHubSyncPanel";
import { Activity, ArrowLeft } from "lucide-react";
import { Link } from "wouter";

export default function GitHub() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground selection:bg-primary/20">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/">
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Dashboard
              </Button>
            </Link>
            <div className="w-8 h-8 rounded bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center shadow-[0_0_15px_var(--primary)]">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <span className="font-display font-bold text-xl tracking-tight">
              SONA <span className="text-primary">GITHUB</span>
            </span>
            <Badge variant="outline" className="font-mono text-[10px] border-primary/30 text-primary">
              Live Activity
            </Badge>
          </div>
        </div>
      </header>

      <main className="flex-1 container py-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-6">
            <h1 className="text-3xl font-display font-bold tracking-tight">
              GitHub <span className="text-primary">Repository Activity</span>
            </h1>
            <p className="text-muted-foreground mt-2">
              Live integration with bondrider/sonamusic and bondrider/sona-governance-frontend.
              Commits are automatically mapped to sprints based on keyword analysis.
            </p>
          </div>
          <GitHubSyncPanel />
        </div>
      </main>

      <footer className="border-t border-white/5 py-6 bg-black/20">
        <div className="container text-center text-sm text-muted-foreground">
          <p>SONA Collective &copy; 2026. Powered by Manus AI (AEGIS-1).</p>
        </div>
      </footer>
    </div>
  );
}
