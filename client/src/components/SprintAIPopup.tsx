import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import type { Sprint } from "@/hooks/useSprintData";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import {
  Brain, Loader2, RefreshCw, Shield, AlertTriangle,
  CheckCircle2, Lightbulb, Microscope, TrendingUp,
  Edit3, Send, ListPlus, ClipboardList, Check, X, Pencil
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface SprintAIPopupProps {
  sprint: Sprint;
}

interface SprintAnalysis {
  healthScore: number;
  riskLevel: string;
  summary: string;
  strengths: string[];
  concerns: string[];
  recommendation: string;
  scientificInsight: string;
}

interface EditableItem {
  index: number;
  type: 'strength' | 'concern' | 'recommendation' | 'insight';
  originalText: string;
  editedText: string;
  isEditing: boolean;
  isSubmitted: boolean;
  submittedTo?: string;
}

const riskConfig: Record<string, { color: string; bgColor: string; icon: typeof Shield }> = {
  low: { color: 'text-green-400', bgColor: 'bg-green-500/10', icon: Shield },
  medium: { color: 'text-amber-400', bgColor: 'bg-amber-500/10', icon: AlertTriangle },
  high: { color: 'text-orange-400', bgColor: 'bg-orange-500/10', icon: AlertTriangle },
  critical: { color: 'text-red-400', bgColor: 'bg-red-500/10', icon: AlertTriangle },
};

function HealthScoreRing({ score }: { score: number }) {
  const color = score >= 75 ? 'text-green-400' : score >= 50 ? 'text-amber-400' : score >= 25 ? 'text-orange-400' : 'text-red-400';
  return (
    <div className="relative w-20 h-20">
      <svg viewBox="0 0 40 40" className="w-full h-full -rotate-90">
        <circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="3" className="text-muted/30" />
        <circle
          cx="20" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="3"
          strokeDasharray={`${score * 1.005} ${100.5 - score * 1.005}`}
          strokeLinecap="round"
          className={color}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className={cn("text-lg font-mono font-bold", color)}>{score}</span>
      </div>
    </div>
  );
}

function EditableInsightItem({ 
  text, type, sprintId, onSubmitted 
}: { 
  text: string; 
  type: string; 
  sprintId: string;
  onSubmitted: (target: string) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState(text);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submittedTo, setSubmittedTo] = useState('');
  const [showActions, setShowActions] = useState(false);

  const createBucketItem = trpc.bucketList.create.useMutation({
    onSuccess: () => {
      setIsSubmitted(true);
      setSubmittedTo('Bucket List');
      setShowActions(false);
      onSubmitted('Bucket List');
      toast.success('Submitted to Bucket List', { description: editedText.slice(0, 60) + '...' });
    },
    onError: () => toast.error('Failed to submit to Bucket List'),
  });

  const handleSubmitToBucket = () => {
    const id = `ai-${sprintId}-${type}-${Date.now()}`;
    createBucketItem.mutate({
      externalId: id,
      title: `[${sprintId}] ${editedText.slice(0, 100)}`,
      description: `AI-generated ${type} for sprint ${sprintId}: ${editedText}`,
      source: 'ai-insight',
      sourceName: 'AEGIS-1',
      category: type === 'concern' ? 'technical' : type === 'recommendation' ? 'product' : 'general',
      priority: type === 'concern' ? 'high' : 'medium',
      tags: [sprintId, type, 'ai-generated'],
    });
  };

  const handleSubmitToSSOT = () => {
    // Copy to clipboard as a formatted task for manual SSOT integration
    const taskText = `[${sprintId}] ${editedText}`;
    navigator.clipboard.writeText(taskText).then(() => {
      setIsSubmitted(true);
      setSubmittedTo('SSOT (copied)');
      setShowActions(false);
      onSubmitted('SSOT');
      toast.success('Copied to clipboard for SSOT integration', { description: 'Paste this into the relevant sprint task list' });
    });
  };

  if (isSubmitted) {
    return (
      <div className="flex items-start gap-2 opacity-70">
        <Check className="w-3.5 h-3.5 text-green-400 mt-0.5 shrink-0" />
        <div className="flex-1">
          <span className="text-sm text-muted-foreground line-through">{editedText}</span>
          <Badge variant="outline" className="ml-2 text-[9px] h-4 text-green-400 bg-green-500/10">
            Submitted to {submittedTo}
          </Badge>
        </div>
      </div>
    );
  }

  return (
    <div className="group relative">
      <div className="flex items-start gap-2">
        {type === 'strength' ? (
          <TrendingUp className="w-3.5 h-3.5 text-green-400/60 mt-0.5 shrink-0" />
        ) : type === 'concern' ? (
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400/60 mt-0.5 shrink-0" />
        ) : (
          <Lightbulb className="w-3.5 h-3.5 text-primary/60 mt-0.5 shrink-0" />
        )}
        
        <div className="flex-1">
          {isEditing ? (
            <div className="space-y-2">
              <textarea
                value={editedText}
                onChange={(e) => setEditedText(e.target.value)}
                className="w-full text-sm bg-muted/30 border border-white/10 rounded p-2 text-foreground resize-none min-h-[60px] focus:outline-none focus:border-primary/50"
                autoFocus
              />
              <div className="flex items-center gap-1.5">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 text-xs text-green-400 hover:bg-green-500/10"
                  onClick={() => setIsEditing(false)}
                >
                  <Check className="w-3 h-3 mr-1" />
                  Done
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 text-xs text-muted-foreground"
                  onClick={() => { setEditedText(text); setIsEditing(false); }}
                >
                  <X className="w-3 h-3 mr-1" />
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-1">
              <span className="text-sm text-muted-foreground flex-1">{editedText}</span>
              {editedText !== text && (
                <Badge variant="outline" className="text-[8px] h-3.5 border-blue-500/30 text-blue-400 shrink-0">edited</Badge>
              )}
            </div>
          )}
        </div>

        {/* Action buttons — visible on hover */}
        {!isEditing && (
          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0 text-muted-foreground hover:text-blue-400"
              onClick={() => setIsEditing(true)}
              title="Edit suggestion"
            >
              <Pencil className="w-3 h-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0 text-muted-foreground hover:text-purple-400"
              onClick={() => setShowActions(!showActions)}
              title="Submit to SSOT or Bucket List"
            >
              <Send className="w-3 h-3" />
            </Button>
          </div>
        )}
      </div>

      {/* Submission actions dropdown */}
      {showActions && !isEditing && (
        <div className="ml-6 mt-2 flex items-center gap-1.5 animate-in slide-in-from-top-1">
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs border-purple-500/30 text-purple-400 hover:bg-purple-500/10"
            onClick={handleSubmitToBucket}
            disabled={createBucketItem.isPending}
          >
            {createBucketItem.isPending ? (
              <Loader2 className="w-3 h-3 mr-1 animate-spin" />
            ) : (
              <ListPlus className="w-3 h-3 mr-1" />
            )}
            Bucket List
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs border-primary/30 text-primary hover:bg-primary/10"
            onClick={handleSubmitToSSOT}
          >
            <ClipboardList className="w-3 h-3 mr-1" />
            Copy for SSOT
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0 text-muted-foreground"
            onClick={() => setShowActions(false)}
          >
            <X className="w-3 h-3" />
          </Button>
        </div>
      )}
    </div>
  );
}

export function SprintAIPopup({ sprint }: SprintAIPopupProps) {
  const [analysis, setAnalysis] = useState<SprintAnalysis | null>(null);
  const [open, setOpen] = useState(false);
  const [submittedCount, setSubmittedCount] = useState(0);

  const analyzeMutation = trpc.aiInsights.analyzeSprint.useMutation({
    onSuccess: (data) => {
      setAnalysis(data as SprintAnalysis);
      setSubmittedCount(0);
    },
  });

  const handleAnalyze = () => {
    const completedCount = sprint.tasks.filter(t => t.status === 'completed').length;
    const blockedCount = sprint.tasks.filter(t => t.status === 'blocked').length;
    analyzeMutation.mutate({
      sprintId: sprint.id,
      sprintName: sprint.name,
      sprintFocus: sprint.focus,
      sprintProgress: sprint.progress,
      sprintHorizon: sprint.horizon,
      taskCount: sprint.tasks.length,
      completedCount,
      blockedCount,
    });
  };

  const handleOpen = (isOpen: boolean) => {
    setOpen(isOpen);
    if (isOpen && !analysis && !analyzeMutation.isPending) {
      handleAnalyze();
    }
  };

  const handleItemSubmitted = (target: string) => {
    setSubmittedCount(prev => prev + 1);
  };

  const risk = analysis ? riskConfig[analysis.riskLevel] || riskConfig.medium : riskConfig.medium;
  const RiskIcon = risk.icon;

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 w-7 p-0 text-muted-foreground hover:text-purple-400 hover:bg-purple-500/10"
          onClick={(e) => e.stopPropagation()}
        >
          <Brain className="w-4 h-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[650px] bg-background border-white/10 max-h-[85vh]" onClick={(e) => e.stopPropagation()}>
        <DialogHeader>
          <DialogTitle className="font-display flex items-center gap-2">
            <Brain className="w-5 h-5 text-purple-400" />
            AI Analysis — {sprint.id}
            {submittedCount > 0 && (
              <Badge variant="outline" className="text-[10px] text-green-400 bg-green-500/10">
                {submittedCount} submitted
              </Badge>
            )}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground flex items-center gap-2">
            {sprint.name}
            <span className="text-[10px] text-purple-400/60">— hover items to edit or submit</span>
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[65vh]">
          {analyzeMutation.isPending ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
              <p className="text-sm text-muted-foreground">AEGIS-1 is analyzing {sprint.id}...</p>
              <p className="text-xs text-muted-foreground/60">Applying neuroscience, CAS, and cybernetics frameworks</p>
            </div>
          ) : analysis ? (
            <div className="space-y-5 pr-4">
              {/* Health Score & Risk */}
              <div className="flex items-center gap-6">
                <HealthScoreRing score={analysis.healthScore} />
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={cn("text-xs", risk.color, risk.bgColor)}>
                      <RiskIcon className="w-3 h-3 mr-1" />
                      {analysis.riskLevel.toUpperCase()} RISK
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{analysis.summary}</p>
                </div>
              </div>

              <Separator className="border-white/5" />

              {/* Editable Strengths */}
              <div>
                <h4 className="text-sm font-bold text-green-400 flex items-center gap-1.5 mb-2">
                  <CheckCircle2 className="w-4 h-4" />
                  Strengths
                  <span className="text-[10px] text-muted-foreground font-normal ml-1">(hover to edit/submit)</span>
                </h4>
                <ul className="space-y-2">
                  {analysis.strengths.map((s, i) => (
                    <li key={`s-${i}`}>
                      <EditableInsightItem
                        text={s}
                        type="strength"
                        sprintId={sprint.id}
                        onSubmitted={handleItemSubmitted}
                      />
                    </li>
                  ))}
                </ul>
              </div>

              {/* Editable Concerns */}
              <div>
                <h4 className="text-sm font-bold text-amber-400 flex items-center gap-1.5 mb-2">
                  <AlertTriangle className="w-4 h-4" />
                  Concerns
                  <span className="text-[10px] text-muted-foreground font-normal ml-1">(hover to edit/submit)</span>
                </h4>
                <ul className="space-y-2">
                  {analysis.concerns.map((c, i) => (
                    <li key={`c-${i}`}>
                      <EditableInsightItem
                        text={c}
                        type="concern"
                        sprintId={sprint.id}
                        onSubmitted={handleItemSubmitted}
                      />
                    </li>
                  ))}
                </ul>
              </div>

              <Separator className="border-white/5" />

              {/* Editable Recommendation */}
              <div className="glass-panel rounded-lg p-4">
                <h4 className="text-sm font-bold text-primary flex items-center gap-1.5 mb-2">
                  <Lightbulb className="w-4 h-4" />
                  Key Recommendation
                  <span className="text-[10px] text-muted-foreground font-normal ml-1">(hover to edit/submit)</span>
                </h4>
                <EditableInsightItem
                  text={analysis.recommendation}
                  type="recommendation"
                  sprintId={sprint.id}
                  onSubmitted={handleItemSubmitted}
                />
              </div>

              {/* Editable Scientific Insight */}
              <div className="glass-panel rounded-lg p-4 border-l-4 border-purple-500/50">
                <h4 className="text-sm font-bold text-purple-400 flex items-center gap-1.5 mb-2">
                  <Microscope className="w-4 h-4" />
                  Scientific Insight
                  <span className="text-[10px] text-muted-foreground font-normal ml-1">(hover to edit/submit)</span>
                </h4>
                <EditableInsightItem
                  text={analysis.scientificInsight}
                  type="insight"
                  sprintId={sprint.id}
                  onSubmitted={handleItemSubmitted}
                />
              </div>

              {/* Actions Footer */}
              <div className="flex items-center justify-between">
                <p className="text-[10px] text-muted-foreground">
                  <Edit3 className="w-3 h-3 inline mr-1" />
                  Hover any insight to edit and submit to Bucket List or SSOT
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:text-purple-400"
                  onClick={handleAnalyze}
                  disabled={analyzeMutation.isPending}
                >
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                  Re-analyze
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <Brain className="w-8 h-8 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">Click to analyze this sprint with AEGIS-1</p>
              <Button variant="outline" size="sm" onClick={handleAnalyze}>
                <Brain className="w-4 h-4 mr-2" />
                Analyze Sprint
              </Button>
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
