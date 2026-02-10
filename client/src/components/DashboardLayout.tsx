import { Link, useLocation } from "wouter";
import { Activity, Brain, Shield, Zap, LayoutDashboard, Database, Settings, Terminal, Users } from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [location] = useLocation();

  const navItems = [
    { icon: LayoutDashboard, label: "Overview", path: "/" },
    { icon: Users, label: "Agent Collective", path: "/agents" },
    { icon: Brain, label: "Nexus AI", path: "/nexus" },
    { icon: Zap, label: "Evolution", path: "/evolution" },
    { icon: Shield, label: "Ethics", path: "/ethics" },
    { icon: Activity, label: "Metrics", path: "/metrics" },
    { icon: Terminal, label: "Logs", path: "/logs" },
  ];

  return (
    <div className="min-h-screen flex bg-background text-foreground font-mono">
      {/* Sidebar */}
      <aside className="w-64 border-r border-primary/20 bg-sidebar flex flex-col fixed h-full z-10">
        <div className="p-6 border-b border-primary/20">
          <h1 className="text-2xl font-sans font-bold text-primary tracking-tighter flex items-center gap-2">
            <div className="w-3 h-3 bg-primary animate-pulse" />
            SONA<span className="text-foreground">OS</span>
          </h1>
          <p className="text-xs text-muted-foreground mt-1">Collective Intelligence</p>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {navItems.map((item) => {
            const isActive = location === item.path;
            return (
              <Link key={item.path} href={item.path}>
                <div
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 text-sm transition-all duration-200 border-l-2 cursor-pointer group",
                    isActive
                      ? "border-primary bg-primary/10 text-primary font-bold"
                      : "border-transparent text-muted-foreground hover:text-foreground hover:bg-primary/5"
                  )}
                >
                  <item.icon className={cn("w-4 h-4", isActive && "animate-pulse")} />
                  {item.label}
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-primary/20">
          <div className="bg-card p-3 border border-primary/20 text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">STATUS</span>
              <span className="text-primary font-bold">ONLINE</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">UPTIME</span>
              <span>14d 02h 11m</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">VERSION</span>
              <span>v2.4.0</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-64 p-8 overflow-y-auto">
        <div className="max-w-7xl mx-auto space-y-8">
          {children}
        </div>
      </main>
    </div>
  );
}
