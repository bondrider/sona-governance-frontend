import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { useAsyncJob } from "@/hooks/useAsyncJob";
import {
  AlertTriangle, ArrowRight, Brain, CheckCircle2, Edit2,
  Loader2, Plus, RefreshCw, Target, Trash2, TrendingUp, X, Crosshair
} from "lucide-react";
import { useState, useCallback } from "react";

interface Objective {
  id: string;
  title: string;
  description: string;
  category: string;
  priority?: string;
  alignedSprints?: string[];
  completionEstimate?: number;
  gaps?: Gap[];
  isUserDefined?: boolean;
}

interface Gap {
  description: string;
  severity: string;
  suggestedSprint: string;
  suggestedTask: string;
}

interface GapAnalysisData {
  inferredObjectives: Objective[];
  overallAlignment: number;
  misalignedSprints: { sprintId: string; reason: string; suggestedRealignment: string }[];
  missingObjectives: { title: string; rationale: string; suggestedCategory: string }[];
  generatedAt: string;
}

const categoryConfig: Record<string, { color: string; bgColor: string }> = {
  technical: { color: 'text-cyan-400', bgColor: 'bg-cyan-500/10' },
  product: { color: 'text-purple-400', bgColor: 'bg-purple-500/10' },
  governance: { color: 'text-amber-400', bgColor: 'bg-amber-500/10' },
  innovation: { color: 'text-emerald-400', bgColor: 'bg-emerald-500/10' },
  quality: { color: 'text-blue-400', bgColor: 'bg-blue-500/10' },
};

const severityConfig: Record<string, { color: string; bgColor: string }> = {
  critical: { color: 'text-red-400', bgColor: 'bg-red-500/10' },
  high: { color: 'text-orange-400', bgColor: 'bg-orange-500/10' },
  medium: { color: 'text-amber-400', bgColor: 'bg-amber-500/10' },
  low: { color: 'text-slate-400', bgColor: 'bg-slate-500/10' },
};

function AlignmentGauge({ score }: { score: number }) {
  const color = score >= 75 ? 'text-green-400' : score >= 50 ? 'text-amber-400' : score >= 25 ? 'text-orange-400' : 'text-red-400';
  return (
    <div className="text-center">
      <div className="relative w-28 h-28 mx-auto">
        <svg viewBox="0 0 40 40" className="w-full h-full -rotate-90">
          <circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="3" className="text-muted/30" />
          <circle
            cx="20" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="3"
            strokeDasharray={`${score * 1.005} ${100.5 - score * 1.005}`}
            strokeLinecap="round"
            className={color}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={cn("text-2xl font-mono font-bold", color)}>{score}%</span>
          <span className="text-[10px] text-muted-foreground uppercase">Alignment</span>
        </div>
      </div>
    </div>
  );
}

function ObjectiveCard({ objective, onEdit, onDelete }: {
  objective: Objective;
  onEdit: (obj: Objective) => void;
  onDelete: (id: string) => void;
}) {
  const cat = categoryConfig[objective.category] || categoryConfig.technical;
  const [expanded, setExpanded] = useState(false);

  return (
    <Card className="glass-card">
      <CardContent className="pt-5">
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className={cn("text-[10px]", cat.color, cat.bgColor)}>
              {objective.category}
            </Badge>
            {objective.priority && (
              <Badge variant="outline" className={cn("text-[10px]",
                objective.priority === 'critical' ? 'text-red-400 bg-red-500/10' :
                objective.priority === 'high' ? 'text-orange-400 bg-orange-500/10' :
                objective.priority === 'medium' ? 'text-amber-400 bg-amber-500/10' :
                'text-slate-400 bg-slate-500/10'
              )}>
                {objective.priority}
              </Badge>
            )}
            {objective.isUserDefined && (
              <Badge variant="outline" className="text-[10px] text-primary bg-primary/10">
                User-defined
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-muted-foreground hover:text-primary" onClick={() => onEdit(objective)}>
              <Edit2 className="w-3.5 h-3.5" />
            </Button>
            {objective.isUserDefined && (
              <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive" onClick={() => onDelete(objective.id)}>
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        </div>

        <h4 className="font-bold text-sm mb-1">{objective.title}</h4>
        <p className="text-xs text-muted-foreground mb-3">{objective.description}</p>

        {/* Completion Estimate */}
        {objective.completionEstimate !== undefined && (
          <div className="mb-3">
            <div className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>Completion</span>
              <span>{objective.completionEstimate}%</span>
            </div>
            <Progress value={objective.completionEstimate} className="h-1.5" />
          </div>
        )}

        {/* Aligned Sprints */}
        {objective.alignedSprints && objective.alignedSprints.length > 0 && (
          <div className="flex items-center gap-1 flex-wrap mb-2">
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider">Sprints:</span>
            {objective.alignedSprints.map(s => (
              <Badge key={s} variant="outline" className="text-[10px] h-4 px-1.5 border-white/10">
                {s}
              </Badge>
            ))}
          </div>
        )}

        {/* Gaps */}
        {objective.gaps && objective.gaps.length > 0 && (
          <div>
            <Button
              variant="ghost"
              size="sm"
              className="text-xs text-muted-foreground hover:text-foreground p-0 h-auto"
              onClick={() => setExpanded(!expanded)}
            >
              <AlertTriangle className="w-3 h-3 mr-1 text-amber-400" />
              {objective.gaps.length} gap{objective.gaps.length > 1 ? 's' : ''} identified
              <ArrowRight className={cn("w-3 h-3 ml-1 transition-transform", expanded && "rotate-90")} />
            </Button>
            {expanded && (
              <div className="mt-2 space-y-2">
                {objective.gaps.map((gap, i) => {
                  const sev = severityConfig[gap.severity] || severityConfig.medium;
                  return (
                    <div key={i} className="glass-panel rounded-lg p-3 text-xs">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="outline" className={cn("text-[9px]", sev.color, sev.bgColor)}>
                          {gap.severity}
                        </Badge>
                        <span className="text-muted-foreground">{gap.suggestedSprint}</span>
                      </div>
                      <p className="text-muted-foreground">{gap.description}</p>
                      <p className="text-foreground mt-1 flex items-center gap-1">
                        <Crosshair className="w-3 h-3 text-primary" />
                        {gap.suggestedTask}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function AddObjectiveDialog({ onAdd }: { onAdd: (obj: Objective) => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('technical');
  const [priority, setPriority] = useState('medium');

  const handleSubmit = () => {
    if (!title.trim()) return;
    onAdd({
      id: `USR-${Date.now()}`,
      title: title.trim(),
      description: description.trim(),
      category,
      priority,
      isUserDefined: true,
      alignedSprints: [],
      completionEstimate: 0,
      gaps: [],
    });
    setTitle('');
    setDescription('');
    setCategory('technical');
    setPriority('medium');
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="border-white/10 hover:bg-white/5">
          <Plus className="w-4 h-4 mr-1.5" />
          Add Objective
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] bg-background border-white/10">
        <DialogHeader>
          <DialogTitle className="font-display">Add Custom Objective</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Define a new strategic objective. The AI will incorporate it in the next gap analysis.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 mt-2">
          <div>
            <label className="text-xs text-muted-foreground uppercase tracking-wider mb-1 block">Title</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Achieve 99.9% uptime for agent orchestration"
              className="bg-muted/30 border-white/10"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground uppercase tracking-wider mb-1 block">Description</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the objective in detail..."
              className="bg-muted/30 border-white/10 min-h-[80px]"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-muted-foreground uppercase tracking-wider mb-1 block">Category</label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="bg-muted/30 border-white/10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="technical">Technical</SelectItem>
                  <SelectItem value="product">Product</SelectItem>
                  <SelectItem value="governance">Governance</SelectItem>
                  <SelectItem value="innovation">Innovation</SelectItem>
                  <SelectItem value="quality">Quality</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground uppercase tracking-wider mb-1 block">Priority</label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger className="bg-muted/30 border-white/10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="critical">Critical</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button onClick={handleSubmit} className="w-full" disabled={!title.trim()}>
            <Plus className="w-4 h-4 mr-2" />
            Add Objective
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ObjectivesGapAnalysis() {
  const [data, setData] = useState<GapAnalysisData | null>(null);
  const [userObjectives, setUserObjectives] = useState<Objective[]>([]);
  const [editingObj, setEditingObj] = useState<Objective | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editCategory, setEditCategory] = useState('technical');

  const mutation = trpc.aiInsights.inferObjectives.useMutation();
  const asyncJob = useAsyncJob<GapAnalysisData>();

  // When async job completes, set the data
  const prevData = asyncJob.data;
  if (prevData && prevData !== data) {
    setData(prevData);
  }

  const handleAnalyze = useCallback(() => {
    const existingObjectives = userObjectives.map(o => ({
      id: o.id,
      title: o.title,
      description: o.description,
      category: o.category,
    }));
    asyncJob.submit(async () => {
      const result = await mutation.mutateAsync({ existingObjectives: existingObjectives.length > 0 ? existingObjectives : undefined });
      return result as { jobId: string };
    });
  }, [userObjectives, mutation, asyncJob]);

  const handleAddObjective = (obj: Objective) => {
    setUserObjectives(prev => [...prev, obj]);
  };

  const handleDeleteObjective = (id: string) => {
    setUserObjectives(prev => prev.filter(o => o.id !== id));
  };

  const handleEditStart = (obj: Objective) => {
    setEditingObj(obj);
    setEditTitle(obj.title);
    setEditDesc(obj.description);
    setEditCategory(obj.category);
  };

  const handleEditSave = () => {
    if (!editingObj) return;
    if (editingObj.isUserDefined) {
      setUserObjectives(prev => prev.map(o =>
        o.id === editingObj.id ? { ...o, title: editTitle, description: editDesc, category: editCategory } : o
      ));
    }
    setEditingObj(null);
  };

  // Merge AI-inferred + user objectives
  const allObjectives = [
    ...(data?.inferredObjectives || []),
    ...userObjectives,
  ];

  if (!data && !mutation.isPending && userObjectives.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-4">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary/20 to-purple-600/20 flex items-center justify-center">
          <Target className="w-8 h-8 text-primary" />
        </div>
        <h3 className="text-xl font-display font-bold">Objectives & Gap Analysis</h3>
        <p className="text-sm text-muted-foreground max-w-md text-center">
          AEGIS-1 will infer strategic objectives from the SSOT roadmap, identify gaps between objectives and sprints,
          and suggest realignment actions. You can also add your own objectives.
        </p>
        <div className="flex gap-3 mt-2">
          <Button onClick={handleAnalyze}>
            <Brain className="w-4 h-4 mr-2" />
            Infer Objectives
          </Button>
          <AddObjectiveDialog onAdd={handleAddObjective} />
        </div>
      </div>
    );
  }

  if (asyncJob.isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3">
        <Loader2 className="w-10 h-10 text-purple-400 animate-spin" />
        <p className="text-sm text-muted-foreground">AEGIS-1 is inferring objectives and analyzing gaps...</p>
        <p className="text-xs text-muted-foreground/60">
          {asyncJob.progress || `Cross-referencing ${userObjectives.length > 0 ? `${userObjectives.length} user objectives with ` : ''}the SSOT roadmap sprints and tasks`}
        </p>
        {asyncJob.jobId && (
          <p className="text-[10px] text-muted-foreground/30 font-mono">Job: {asyncJob.jobId}</p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Bar: Alignment Score + Actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-6">
          {data && <AlignmentGauge score={data.overallAlignment} />}
          <div>
            <h3 className="text-lg font-display font-bold">Strategic Alignment</h3>
            <p className="text-sm text-muted-foreground">
              {allObjectives.length} objectives identified ({userObjectives.length} user-defined)
            </p>
            {data && (
              <p className="text-xs text-muted-foreground/60 mt-1">
                Generated: {new Date(data.generatedAt).toLocaleString()}
              </p>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <AddObjectiveDialog onAdd={handleAddObjective} />
          <Button
            variant="outline"
            size="sm"
            className="border-white/10 hover:bg-white/5"
            onClick={handleAnalyze}
            disabled={asyncJob.isLoading}
          >
            <RefreshCw className="w-4 h-4 mr-1.5" />
            Re-analyze
          </Button>
        </div>
      </div>

      {/* Objectives Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {allObjectives.map(obj => (
          <ObjectiveCard
            key={obj.id}
            objective={obj}
            onEdit={handleEditStart}
            onDelete={handleDeleteObjective}
          />
        ))}
      </div>

      {/* Misaligned Sprints */}
      {data && data.misalignedSprints.length > 0 && (
        <Card className="glass-card border-l-4 border-amber-500/50">
          <CardHeader>
            <CardTitle className="text-lg font-display flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
              Misaligned Sprints
              <Badge variant="outline" className="text-xs text-amber-400 bg-amber-500/10 ml-2">
                {data.misalignedSprints.length}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.misalignedSprints.map((ms, i) => (
                <div key={i} className="glass-panel rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline" className="text-xs font-mono">{ms.sprintId}</Badge>
                    <span className="text-sm text-muted-foreground">{ms.reason}</span>
                  </div>
                  <div className="flex items-start gap-2 text-sm">
                    <TrendingUp className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                    <span className="text-foreground">{ms.suggestedRealignment}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Missing Objectives */}
      {data && data.missingObjectives.length > 0 && (
        <Card className="glass-card border-l-4 border-purple-500/50">
          <CardHeader>
            <CardTitle className="text-lg font-display flex items-center gap-2">
              <Crosshair className="w-5 h-5 text-purple-400" />
              Suggested Missing Objectives
              <Badge variant="outline" className="text-xs text-purple-400 bg-purple-500/10 ml-2">
                {data.missingObjectives.length}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.missingObjectives.map((mo, i) => (
                <div key={i} className="glass-panel rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-bold text-sm">{mo.title}</h4>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs text-primary hover:text-primary h-7"
                      onClick={() => handleAddObjective({
                        id: `USR-${Date.now()}-${i}`,
                        title: mo.title,
                        description: mo.rationale,
                        category: mo.suggestedCategory,
                        isUserDefined: true,
                        alignedSprints: [],
                        completionEstimate: 0,
                        gaps: [],
                      })}
                    >
                      <Plus className="w-3 h-3 mr-1" />
                      Adopt
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">{mo.rationale}</p>
                  <Badge variant="outline" className="text-[10px] mt-2">
                    {mo.suggestedCategory}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Edit Dialog */}
      <Dialog open={!!editingObj} onOpenChange={(open) => !open && setEditingObj(null)}>
        <DialogContent className="sm:max-w-[500px] bg-background border-white/10">
          <DialogHeader>
            <DialogTitle className="font-display">Edit Objective</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Modify this objective. Changes will be reflected in the next gap analysis.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div>
              <label className="text-xs text-muted-foreground uppercase tracking-wider mb-1 block">Title</label>
              <Input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="bg-muted/30 border-white/10"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground uppercase tracking-wider mb-1 block">Description</label>
              <Textarea
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="bg-muted/30 border-white/10 min-h-[80px]"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground uppercase tracking-wider mb-1 block">Category</label>
              <Select value={editCategory} onValueChange={setEditCategory}>
                <SelectTrigger className="bg-muted/30 border-white/10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="technical">Technical</SelectItem>
                  <SelectItem value="product">Product</SelectItem>
                  <SelectItem value="governance">Governance</SelectItem>
                  <SelectItem value="innovation">Innovation</SelectItem>
                  <SelectItem value="quality">Quality</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleEditSave} className="flex-1" disabled={!editTitle.trim()}>
                <CheckCircle2 className="w-4 h-4 mr-2" />
                Save Changes
              </Button>
              <Button variant="outline" onClick={() => setEditingObj(null)} className="border-white/10">
                <X className="w-4 h-4 mr-2" />
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
