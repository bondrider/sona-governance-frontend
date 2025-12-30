import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight, Database, Network } from "lucide-react";

export default function GovernanceSummary() {
  return (
    <div className="container mx-auto p-8 space-y-8">
      <div className="flex flex-col space-y-4">
        <h1 className="text-4xl font-bold tracking-tight">Governance Architecture</h1>
        <p className="text-xl text-muted-foreground">
          Strategic overview of the SONA ecosystem, mapping digital assets and system design across 6 business streams.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* P1 Inventory Card */}
        <Card className="overflow-hidden border-2 border-primary/20 hover:border-primary/50 transition-all">
          <div className="aspect-video relative">
            <img 
              src="/images/p1_identity.png" 
              alt="Digital Asset Inventory" 
              className="object-cover w-full h-full"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-background/90 to-transparent flex items-end p-6">
              <div className="flex items-center gap-2 text-primary font-bold">
                <Database className="w-6 h-6" />
                <span>P1: Inventory & SSOT</span>
              </div>
            </div>
          </div>
          <CardHeader>
            <CardTitle>Digital Asset Inventory</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">
              The Single Source of Truth (SSOT) mapping all codebases, artifacts, and governance statuses for Core, Karaoke, Marketplace, DJ, Playlist, and Wellness streams.
            </p>
            <div className="flex flex-col gap-2">
              <div className="flex justify-between text-sm">
                <span className="font-medium">Scope:</span>
                <span>6 Streams</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="font-medium">Status:</span>
                <span className="text-green-500">Verified (v2.0)</span>
              </div>
            </div>
            <Button className="w-full" asChild>
              <a 
                href="https://github.com/bondrider/sonamusic/blob/main/docs/governance/artifacts/P1_Inventory.md" 
                target="_blank" 
                rel="noopener noreferrer"
              >
                View Artifact <ArrowRight className="ml-2 w-4 h-4" />
              </a>
            </Button>
          </CardContent>
        </Card>

        {/* P3 Architecture Card */}
        <Card className="overflow-hidden border-2 border-primary/20 hover:border-primary/50 transition-all">
          <div className="aspect-video relative">
            <img 
              src="/images/p3_identity.png" 
              alt="System Architecture" 
              className="object-cover w-full h-full"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-background/90 to-transparent flex items-end p-6">
              <div className="flex items-center gap-2 text-primary font-bold">
                <Network className="w-6 h-6" />
                <span>P3: High-Level Design</span>
              </div>
            </div>
          </div>
          <CardHeader>
            <CardTitle>Hub-and-Spoke Architecture</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">
              Technical blueprint defining the SONA Core (VORA) as the central identity hub, integrating specialized satellite streams via modular APIs and shared data pipelines.
            </p>
            <div className="flex flex-col gap-2">
              <div className="flex justify-between text-sm">
                <span className="font-medium">Model:</span>
                <span>Hub-and-Spoke</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="font-medium">Core Stack:</span>
                <span>FastAPI + PostgreSQL</span>
              </div>
            </div>
            <Button className="w-full" asChild>
              <a 
                href="https://github.com/bondrider/sonamusic/blob/main/docs/governance/artifacts/P3_High_Level_Design.md" 
                target="_blank" 
                rel="noopener noreferrer"
              >
                View Blueprint <ArrowRight className="ml-2 w-4 h-4" />
              </a>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
