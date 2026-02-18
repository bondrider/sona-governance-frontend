/**
 * AppLayout — Persistent layout wrapper for ALL pages.
 * 
 * Provides:
 * - Sticky header with QUANTUM TRACKER branding, hamburger menu, WS indicator, NotificationBell, UserMenu
 * - Fallback banner when data is served from static sprints.ts (DB empty)
 * - Consistent footer across all pages
 * - Version badge (dynamic from shared/version.ts)
 * 
 * Sprint: ST4 (Collaboration & Notifications) — persistent header requirement
 */

import { useAuth } from "@/_core/hooks/useAuth";
import { UserMenu } from "@/components/UserMenu";
import { NotificationBell } from "@/components/NotificationBell";
import { WsStatusIndicator } from "@/components/WsStatusIndicator";
import { VersionChangelog } from "@/components/VersionChangelog";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSprintData } from "@/hooks/useSprintData";
import { trpc } from "@/lib/trpc";
import {
  Activity, LayoutDashboard, Brain, ListTodo, Package, FileText, Terminal,
  Cpu, Scale, Shield, Rocket, Github, Zap, Menu, X, LogIn, LogOut, AlertTriangle,
  Gauge, Database, Network
} from "lucide-react";
import { getLoginUrl } from "@/const";
import { useState } from "react";
import { Link, useLocation } from "wouter";
import { TRACKER_VERSION } from "@shared/version";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, color: "hover:text-primary" },
  { href: "/insights", label: "Insights", icon: Brain, color: "hover:text-purple-400" },
  { href: "/bucket-list", label: "Bucket List", icon: ListTodo, color: "hover:text-cyan-400" },
  { href: "/versions", label: "Versions", icon: Package, color: "hover:text-green-400" },
  { href: "/documents", label: "Docs", icon: FileText, color: "hover:text-blue-400" },
  { href: "/tech-stack", label: "Tech Stack", icon: Cpu, color: "hover:text-orange-400" },
  { href: "/context", label: "Prompts", icon: Terminal, color: "hover:text-amber-400" },
  { href: "/prompts/history", label: "History", icon: Terminal, color: "hover:text-teal-400" },
  { href: "/rebalancing", label: "Rebalance", icon: Scale, color: "hover:text-orange-400" },
  { href: "/architecture", label: "Architecture", icon: Shield, color: "hover:text-red-400" },
  { href: "/reports", label: "Reports", icon: FileText, color: "hover:text-amber-400" },
  { href: "/deployments", label: "Deploys", icon: Rocket, color: "hover:text-emerald-400" },
  { href: "/github", label: "Repository", icon: Github, color: "hover:text-foreground" },
  { href: "/agents", label: "Agents", icon: Activity, color: "hover:text-green-400" },
  { href: "/activity", label: "Activity", icon: Zap, color: "hover:text-purple-400" },
  { href: "/errors", label: "Error Log", icon: AlertTriangle, color: "hover:text-red-400" },
  { href: "/gap-analysis", label: "Gap Analysis", icon: Gauge, color: "hover:text-cyan-400" },
  { href: "/critical-path", label: "Critical Path", icon: Network, color: "hover:text-red-400" },
];

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [location] = useLocation();
  const { isFallback } = useSprintData();

  const seedMutation = trpc.seed.sprints.useMutation({
    onSuccess: () => {
      window.location.reload();
    },
  });

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground selection:bg-primary/20">
      {/* Sticky Header */}
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-xl">
        <div className="container flex h-14 sm:h-16 items-center justify-between">
          {/* Left side: Hamburger + QUANTUM TRACKER branding */}
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-primary mr-1"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
            <Link href="/">
              <div className="flex items-center gap-2 cursor-pointer">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center shadow-[0_0_15px_var(--primary)]">
                  <Activity className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                </div>
                <span className="font-display font-bold text-lg sm:text-xl tracking-tight">
                  QUANTUM <span className="text-primary">TRACKER</span>
                </span>
                <Badge variant="outline" className="hidden sm:inline-flex ml-2 font-mono text-[10px] border-primary/30 text-primary">
{TRACKER_VERSION}</Badge>
              </div>
            </Link>
          </div>

          {/* Right side: WS Status + Notification + User */}
          <div className="flex items-center gap-1">
            <TooltipProvider delayDuration={300}>
              <WsStatusIndicator />
            </TooltipProvider>
            <NotificationBell />
            <UserMenu />
          </div>
        </div>

        {/* Menu Drawer — hamburger-driven */}
        {mobileMenuOpen && (
          <div className="border-t border-white/5 bg-background/95 backdrop-blur-xl max-h-[70vh] overflow-y-auto">
            <div className="container py-3 space-y-1">
              {NAV_ITEMS.map(item => {
                const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
                return (
                  <Link key={item.href} href={item.href}>
                    <Button
                      variant="ghost"
                      className={`w-full justify-start text-sm h-11 ${isActive ? 'text-primary bg-primary/10' : `text-muted-foreground ${item.color}`}`}
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <item.icon className="w-4 h-4 mr-3" />
                      {item.label}
                    </Button>
                  </Link>
                );
              })}
              <div className="border-t border-white/10 pt-2 mt-2">
                {isAuthenticated ? (
                  <Button
                    variant="ghost"
                    className="w-full justify-start text-muted-foreground hover:text-destructive text-sm h-11"
                    onClick={() => { logout(); setMobileMenuOpen(false); }}
                  >
                    <LogOut className="w-4 h-4 mr-3" />
                    {user?.name || 'Logout'}
                  </Button>
                ) : (
                  <Button variant="default" className="w-full h-11" asChild>
                    <a href={getLoginUrl()}>
                      <LogIn className="w-4 h-4 mr-3" />
                      Login
                    </a>
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Fallback Banner — visible when DB is empty and static data is used */}
      {isFallback && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-2">
          <div className="container flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-amber-400 text-sm">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span className="font-medium">Fallback Mode</span>
              <span className="text-amber-400/70 hidden sm:inline">— Showing static data. Database tables are empty.</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="border-amber-500/40 text-amber-400 hover:bg-amber-500/20 text-xs h-7 shrink-0"
              onClick={() => seedMutation.mutate()}
              disabled={seedMutation.isPending}
            >
              <Database className="w-3 h-3 mr-1" />
              {seedMutation.isPending ? 'Seeding...' : 'Seed Database'}
            </Button>
          </div>
        </div>
      )}

      {/* Page Content */}
      <main className="flex-1">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 py-6 mt-8 bg-black/20">
        <div className="container text-center text-sm text-muted-foreground">
          <p>Quantum Tracker &copy; 2026. Product-Agnostic Governance Engine.</p>
          <p className="mt-1 font-mono text-xs opacity-50">System Status: ONLINE | Drift Levels: 0%</p>
        </div>
      </footer>

      {/* Version Changelog Widget */}
      <VersionChangelog />
    </div>
  );
}
