import { AIInsightsPanel } from "@/components/AIInsightsPanel";
import { GitHubSyncPanel } from "@/components/GitHubSyncPanel";
import { ObjectivesGapAnalysis } from "@/components/ObjectivesGapAnalysis";
import { ProjectEvolution } from "@/components/ProjectEvolution";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Activity, ArrowLeft, Brain, Github, Rocket, Target } from "lucide-react";
import { Link } from "wouter";

export default function Insights() {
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
            <Separator orientation="vertical" className="h-6" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center shadow-[0_0_15px_var(--primary)]">
                <Activity className="w-5 h-5 text-white" />
              </div>
              <span className="font-display font-bold text-xl tracking-tight">
                SONA <span className="text-primary">TRACKER</span>
              </span>
              <Badge variant="outline" className="ml-2 font-mono text-[10px] border-purple-500/30 text-purple-400">
                v4.2 AI Command Center
              </Badge>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 container py-8 space-y-8">
        <Tabs defaultValue="ai-insights" className="w-full">
          <TabsList className="glass-panel w-full md:w-auto">
            <TabsTrigger value="ai-insights" className="gap-1.5">
              <Brain className="w-4 h-4" />
              AI Insights
            </TabsTrigger>
            <TabsTrigger value="evolution" className="gap-1.5">
              <Rocket className="w-4 h-4" />
              Evolution
            </TabsTrigger>
            <TabsTrigger value="objectives" className="gap-1.5">
              <Target className="w-4 h-4" />
              Objectives & Gaps
            </TabsTrigger>
            <TabsTrigger value="github-sync" className="gap-1.5">
              <Github className="w-4 h-4" />
              GitHub Sync
            </TabsTrigger>
          </TabsList>

          <TabsContent value="ai-insights" className="mt-6">
            <AIInsightsPanel />
          </TabsContent>

          <TabsContent value="evolution" className="mt-6">
            <ProjectEvolution />
          </TabsContent>

          <TabsContent value="objectives" className="mt-6">
            <ObjectivesGapAnalysis />
          </TabsContent>

          <TabsContent value="github-sync" className="mt-6">
            <GitHubSyncPanel />
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 py-6 mt-8 bg-black/20">
        <div className="container text-center text-sm text-muted-foreground">
          <p>SONA Collective &copy; 2026. Powered by Manus AI (AEGIS-1).</p>
        </div>
      </footer>
    </div>
  );
}
