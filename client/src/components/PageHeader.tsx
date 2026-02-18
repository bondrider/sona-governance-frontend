/**
 * PageHeader — Lightweight sub-header for inner pages.
 * 
 * The main header (hamburger, WS, notifications, user) is in AppLayout.
 * This component provides:
 * - "← Dashboard" back button
 * - Page title with icon and optional badge
 * 
 * Usage:
 *   <PageHeader title="CONTEXT KEEPER" badge="Anti-Drift" badgeColor="amber" />
 */

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Activity, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import type { LucideIcon } from "lucide-react";

interface PageHeaderProps {
  title: string;
  titleAccent?: string;
  badge?: string;
  badgeColor?: string;
  icon?: LucideIcon;
  backHref?: string;
  backLabel?: string;
}

export function PageHeader({
  title,
  titleAccent = "primary",
  badge,
  badgeColor = "primary",
  icon: Icon = Activity,
  backHref = "/",
  backLabel = "Dashboard",
}: PageHeaderProps) {
  return (
    <div className="w-full border-b border-white/5 bg-background/60 backdrop-blur-sm">
      <div className="container flex h-12 items-center gap-3">
        <Link href={backHref}>
          <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary text-xs">
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
            {backLabel}
          </Button>
        </Link>
        <Separator orientation="vertical" className="h-5" />
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center">
            <Icon className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="font-display font-bold text-sm tracking-tight">
            QUANTUM <span className={`text-${titleAccent}`}>{title}</span>
          </span>
          {badge && (
            <Badge variant="outline" className={`ml-1 font-mono text-[10px] border-${badgeColor}-500/30 text-${badgeColor}-400`}>
              {badge}
            </Badge>
          )}
        </div>
      </div>
    </div>
  );
}
