import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ShieldCheck, GitMerge, FileCode, Users, CheckSquare } from "lucide-react";

export function AntiDriftPanel() {
  const principles = [
    {
      icon: ShieldCheck,
      title: "Single Source of Truth",
      desc: "Roadmap v3.0 is the only valid plan. All others are deprecated."
    },
    {
      icon: FileCode,
      title: "Code-First Planning",
      desc: "Sprints start with deep code analysis, not greenfield dreams."
    },
    {
      icon: Users,
      title: "Agent-Centric Arch",
      desc: "Features implemented via SONA Collective agents only."
    },
    {
      icon: GitMerge,
      title: "Definition of Ready",
      desc: "Dependencies must be merged to main before starting."
    },
    {
      icon: CheckSquare,
      title: "Definition of Done",
      desc: "Code + Docs + Roadmap Update = Sprint Complete."
    }
  ];

  return (
    <Card className="glass-panel border-l-4 border-l-primary h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg font-display uppercase tracking-wider text-primary">
          <ShieldCheck className="w-5 h-5" />
          Anti-Drift Methodology
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {principles.map((p, i) => (
          <div key={i} className="flex gap-3 items-start group">
            <div className="mt-1 p-1.5 rounded bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
              <p.icon className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-foreground">{p.title}</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {p.desc}
              </p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
