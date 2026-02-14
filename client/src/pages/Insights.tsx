import { PageHeader } from "@/components/PageHeader";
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
    <>
      {/* Header */}
      <PageHeader title="AI COMMAND CENTER" />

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
    </>
  );
}
