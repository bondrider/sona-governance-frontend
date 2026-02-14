import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GitHubSyncPanel } from "@/components/GitHubSyncPanel";
import { Activity, ArrowLeft } from "lucide-react";
import { Link } from "wouter";

export default function GitHub() {
  return (
    <>
      {/* Header */}
      <PageHeader title="GITHUB" />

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
    </>
  );
}
