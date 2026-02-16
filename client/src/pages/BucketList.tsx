import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Activity, ArrowLeft, Plus, Bot, User, Brain, ThumbsUp, ArrowUpRight, Trash2, Filter, Loader2, Sparkles,
  Wand2, MessageSquarePlus, CheckCircle2, XCircle, Edit3, RefreshCw, ChevronDown, ChevronUp,
  Target, Zap, Shield, AlertTriangle, TrendingUp, Copy, Check, Rocket, Crown, FileText, Layers, Vote, GitBranch
} from "lucide-react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useState, useMemo } from "react";
import { toast } from "sonner";
import { useSprintData } from "@/hooks/useSprintData";

const SOURCE_ICONS: Record<string, typeof Bot> = { agent: Bot, human: User, 'ai-insight': Brain, 'github-issue': ArrowUpRight, 'ai-moscow': Wand2 };
const STATUS_COLORS: Record<string, string> = { pending: 'text-yellow-400 border-yellow-500/30', triaged: 'text-blue-400 border-blue-500/30', accepted: 'text-green-400 border-green-500/30', rejected: 'text-red-400 border-red-500/30', promoted: 'text-purple-400 border-purple-500/30', deferred: 'text-gray-400 border-gray-500/30', 'pending-approval': 'text-amber-400 border-amber-500/30' };
const PRIORITY_COLORS: Record<string, string> = { critical: 'text-red-400', high: 'text-orange-400', medium: 'text-yellow-400', low: 'text-gray-400' };
const CATEGORY_COLORS: Record<string, string> = { technical: 'border-cyan-500/30 text-cyan-400', product: 'border-purple-500/30 text-purple-400', governance: 'border-amber-500/30 text-amber-400', ux: 'border-pink-500/30 text-pink-400', performance: 'border-green-500/30 text-green-400', general: 'border-gray-500/30 text-gray-400' };
const MOSCOW_COLORS: Record<string, { bg: string; text: string; border: string; icon: typeof Zap }> = {
  'must-have': { bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/30', icon: Zap },
  'should-have': { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/30', icon: Target },
  'nice-to-have': { bg: 'bg-green-500/10', text: 'text-green-400', border: 'border-green-500/30', icon: Sparkles },
};

interface MoSCoWSuggestion {
  title: string;
  description: string;
  category: string;
  targetSprint: string;
  rationale: string;
  alignmentScore: number;
  effort: string;
  impact: string;
}

interface PromptSuggestion extends MoSCoWSuggestion {
  moscowPriority: string;
  driftRisk: string;
}

export default function BucketList() {
  const { sprints } = useSprintData();
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showMoSCoW, setShowMoSCoW] = useState(false);
  const [showPromptAnalyzer, setShowPromptAnalyzer] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newSource, setNewSource] = useState('human');
  const [newSourceName, setNewSourceName] = useState('');
  const [triagingId, setTriagingId] = useState<string | null>(null);
  const [refiningId, setRefiningId] = useState<string | null>(null);
  const [focusArea, setFocusArea] = useState('');
  const [userPrompt, setUserPrompt] = useState('');
  const [moscowResults, setMoscowResults] = useState<any>(null);
  const [promptResults, setPromptResults] = useState<any>(null);
  const [expandedMoscow, setExpandedMoscow] = useState<string | null>(null);
  const [approvedItems, setApprovedItems] = useState<Set<string>>(new Set());
  const [rejectedItems, setRejectedItems] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [promotingItem, setPromotingItem] = useState<any>(null);
  const [promoteSprintId, setPromoteSprintId] = useState('');
  const [exportingRfcId, setExportingRfcId] = useState<string | null>(null);
  const [showL2MSC, setShowL2MSC] = useState(false);
  const [l2mscResults, setL2mscResults] = useState<any>(null);
  const [l2mscSprintId, setL2mscSprintId] = useState('');
  const [l2mscFocusArea, setL2mscFocusArea] = useState('');
  const [l2mscExpandedStep, setL2mscExpandedStep] = useState<string | null>('step3');
  const [l2mscExpandedMoscow, setL2mscExpandedMoscow] = useState<string | null>(null);

  const utils = trpc.useUtils();
  const { data: items = [], isLoading } = trpc.bucketList.list.useQuery({ status: statusFilter });
  const createMut = trpc.bucketList.create.useMutation({
    onSuccess: () => { utils.bucketList.list.invalidate(); setShowAddForm(false); setNewTitle(''); setNewDesc(''); toast.success('Suggestion added'); }
  });
  const updateMut = trpc.bucketList.update.useMutation({ onSuccess: () => { utils.bucketList.list.invalidate(); toast.success('Updated'); } });
  const voteMut = trpc.bucketList.vote.useMutation({ onSuccess: () => utils.bucketList.list.invalidate() });
  const deleteMut = trpc.bucketList.delete.useMutation({ onSuccess: () => { utils.bucketList.list.invalidate(); toast.success('Rejected'); } });
  const triageMut = trpc.bucketList.aiTriage.useMutation({
    onSuccess: (data, variables) => {
      const item = items.find(i => i.title === variables.title);
      if (item) {
        updateMut.mutate({ externalId: item.externalId, status: 'triaged', priority: data.priority, category: data.category, targetSprintId: data.suggestedSprint || undefined, aiTriageResult: data });
      }
      setTriagingId(null);
      toast.success('AI triage complete');
    },
    onError: () => setTriagingId(null),
  });

  // AI MoSCoW Generator
  const moscowMut = trpc.aiBucketList.generateMoSCoW.useMutation({
    onSuccess: (data) => { setMoscowResults(data); toast.success('MoSCoW analysis complete!'); },
    onError: () => toast.error('AI generation failed'),
  });

  // Self-Evolving Prompt Feedback Loop (Resolution Path A)
  const feedbackMut = trpc.aiBucketList.submitFeedback.useMutation({
    onSuccess: (data) => {
      if (data.evolutionTriggered && data.newVersion) {
        toast.success(`Prompt evolved to V${data.newVersion}! Self-improving engine activated.`, { duration: 5000 });
      }
    },
  });

  // L2M-SC Pipeline (Least-to-Most + Self-Consistency)
  const l2mscMut = trpc.aiBucketList.generateL2MSC.useMutation({
    onSuccess: (data) => { setL2mscResults(data); setL2mscExpandedStep('step3'); toast.success('L2M-SC analysis complete! 3-step decomposition with Self-Consistency voting.'); },
    onError: () => toast.error('L2M-SC pipeline failed'),
  });
  // Custom Prompt Analyzer
  const promptMut = trpc.aiBucketList.analyzePrompt.useMutation({
    onSuccess: (data) => { setPromptResults(data); toast.success('Prompt analysis complete!'); },
    onError: () => toast.error('Prompt analysis failed'),
  });

  // AI Refinement
  const refineMut = trpc.aiBucketList.refineEntry.useMutation({
    onSuccess: (data, variables) => {
      const item = items.find(i => i.title === variables.title);
      if (item) {
        updateMut.mutate({
          externalId: item.externalId,
          title: data.refinedTitle,
          description: data.refinedDescription,
          category: data.category,
          priority: data.priority,
          targetSprintId: data.targetSprint || undefined,
          tags: data.tags,
          aiTriageResult: { ...data, type: 'refinement' },
        });
      }
      setRefiningId(null);
      toast.success('Entry refined and aligned with roadmap!');
    },
    onError: () => { setRefiningId(null); toast.error('Refinement failed'); },
  });

  const handleAdd = () => {
    if (!newTitle.trim()) return;
    const id = `BL-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    createMut.mutate({ externalId: id, title: newTitle, description: newDesc || undefined, source: newSource, sourceName: newSourceName || undefined });
  };

  const handleTriage = (item: typeof items[0]) => {
    setTriagingId(item.externalId);
    triageMut.mutate({ title: item.title, description: item.description || '' });
  };

  const handleRefine = (item: typeof items[0]) => {
    setRefiningId(item.externalId);
    refineMut.mutate({ title: item.title, description: item.description || '' });
  };

  const handleApproveMoSCoW = (suggestion: MoSCoWSuggestion, moscowPriority: string) => {
    const id = `BL-AI-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const key = `${moscowPriority}-${suggestion.title}`;
    createMut.mutate({
      externalId: id,
      title: suggestion.title,
      description: suggestion.description,
      source: 'ai-moscow',
      sourceName: 'AEGIS-1 MoSCoW',
      category: suggestion.category,
      priority: suggestion.impact === 'critical' ? 'critical' : suggestion.impact === 'high' ? 'high' : 'medium',
      tags: [moscowPriority, suggestion.effort, `alignment:${suggestion.alignmentScore}`],
    });
    // Send "accepted" feedback to the Self-Evolving Prompt Engine
    if (moscowResults?.promptVersionId) {
      feedbackMut.mutate({
        templateId: 'moscow-generator',
        promptVersionId: moscowResults.promptVersionId,
        suggestionId: key,
        outcome: 'accepted',
        originalTitle: suggestion.title,
        moscowPriority,
      });
    }
    setApprovedItems(prev => { const next = new Set(Array.from(prev)); next.add(key); return next; });
    toast.success(`"${suggestion.title}" approved and added to Bucket List`);
  };

  const handleRejectMoSCoW = (suggestion: MoSCoWSuggestion, moscowPriority: string) => {
    const key = `${moscowPriority}-${suggestion.title}`;
    // Send "rejected" feedback to the Self-Evolving Prompt Engine
    if (moscowResults?.promptVersionId) {
      feedbackMut.mutate({
        templateId: 'moscow-generator',
        promptVersionId: moscowResults.promptVersionId,
        suggestionId: key,
        outcome: 'rejected',
        originalTitle: suggestion.title,
        moscowPriority,
      });
    }
    setRejectedItems(prev => { const next = new Set(Array.from(prev)); next.add(key); return next; });
    toast.info(`"${suggestion.title}" rejected — feedback recorded for prompt evolution`);
  };

  const handleModifyMoSCoW = (suggestion: MoSCoWSuggestion, moscowPriority: string) => {
    const key = `${moscowPriority}-${suggestion.title}`;
    // Send "modified" feedback before opening edit form
    if (moscowResults?.promptVersionId) {
      feedbackMut.mutate({
        templateId: 'moscow-generator',
        promptVersionId: moscowResults.promptVersionId,
        suggestionId: key,
        outcome: 'modified',
        originalTitle: suggestion.title,
        moscowPriority,
      });
    }
    setNewTitle(suggestion.title);
    setNewDesc(suggestion.description);
    setShowAddForm(true);
    setShowMoSCoW(false);
  };

  const handleApprovePromptSuggestion = (suggestion: PromptSuggestion) => {
    const id = `BL-PA-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    createMut.mutate({
      externalId: id,
      title: suggestion.title,
      description: suggestion.description,
      source: 'ai-insight',
      sourceName: 'AEGIS-1 Prompt Analyzer',
      category: suggestion.category,
      priority: suggestion.impact === 'critical' ? 'critical' : suggestion.impact === 'high' ? 'high' : 'medium',
      tags: [suggestion.moscowPriority, suggestion.effort, `drift-risk:${suggestion.driftRisk}`, `alignment:${suggestion.alignmentScore}`],
    });
    toast.success(`"${suggestion.title}" approved and added to Bucket List`);
  };

  // Promotion workflow
  const { data: versionsList = [] } = trpc.versions.list.useQuery();
  const promoteMut = trpc.promotion.promoteToObjective.useMutation({
    onSuccess: (data) => {
      utils.bucketList.list.invalidate();
      setPromotingItem(null);
      setPromoteSprintId('');
      toast.success(`Promoted to Objective! ID: ${data.objectiveId.slice(0, 16)}...`, { description: 'Item is now tracked in Objectives & Gap Analysis' });
    },
    onError: () => toast.error('Promotion failed'),
  });

  const handlePromote = (item: typeof items[0]) => {
    setPromotingItem(item);
    setPromoteSprintId(item.targetSprintId || '');
  };

  // Export to RFC workflow
  const rfcFromItemMut = trpc.rfcGeneration.fromItem.useMutation({
    onSuccess: (data) => {
      setExportingRfcId(null);
      toast.success(`RFC generated: ${data.title}`, { description: 'Saved to Documents library' });
    },
    onError: () => { setExportingRfcId(null); toast.error('RFC generation failed'); },
  });

  const handleExportToRfc = (item: typeof items[0]) => {
    setExportingRfcId(item.externalId);
    rfcFromItemMut.mutate({
      sourceType: 'bucket-list',
      title: item.title,
      description: item.description || item.title,
      priority: item.priority || undefined,
      category: item.category || undefined,
      targetSprint: item.targetSprintId || undefined,
      sourceId: item.externalId,
    });
  };

  const confirmPromotion = () => {
    if (!promotingItem) return;
    const latestVersion = versionsList.length > 0 ? versionsList[0] : null;
    promoteMut.mutate({
      bucketExternalId: promotingItem.externalId,
      title: promotingItem.title,
      description: promotingItem.description || undefined,
      category: promotingItem.category || 'general',
      priority: promotingItem.priority || 'medium',
      targetSprintId: promoteSprintId || undefined,
      versionId: latestVersion?.id,
      alignedSprints: promoteSprintId ? [promoteSprintId] : undefined,
    });
  };

  const statuses = ['pending', 'triaged', 'accepted', 'rejected', 'promoted', 'deferred'];

  const totalMoscow = moscowResults ? (moscowResults.mustHave?.length || 0) + (moscowResults.shouldHave?.length || 0) + (moscowResults.niceToHave?.length || 0) : 0;

  return (
    <>
      <PageHeader title="BUCKET LIST" badge="MoSCoW" badgeColor="purple" />

      <main className="flex-1 container py-8 space-y-6">
        {/* ═══════════════════════════════════════════════════════ */}
        {/* ACTION BAR — AI MoSCoW, Prompt→Items, Add Suggestion  */}
        {/* ═══════════════════════════════════════════════════════ */}
        <div className="flex items-center gap-3 flex-wrap">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={showMoSCoW ? 'default' : 'outline'}
                size="sm"
                onClick={() => { setShowMoSCoW(!showMoSCoW); setShowPromptAnalyzer(false); setShowAddForm(false); }}
                className={showMoSCoW ? 'bg-red-600 hover:bg-red-500 text-white' : 'border-red-500/30 text-red-400 hover:bg-red-500/10'}
              >
                <Wand2 className="w-4 h-4 mr-2" />
                AI MoSCoW
              </Button>
            </TooltipTrigger>
            <TooltipContent>AEGIS-1 analisa o roadmap SSoT e gera sugestões categorizadas por prioridade MoSCoW (Must Have / Should Have / Nice to Have)</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={showPromptAnalyzer ? 'default' : 'outline'}
                size="sm"
                onClick={() => { setShowPromptAnalyzer(!showPromptAnalyzer); setShowMoSCoW(false); setShowAddForm(false); }}
                className={showPromptAnalyzer ? 'bg-purple-600 hover:bg-purple-500 text-white' : 'border-purple-500/30 text-purple-400 hover:bg-purple-500/10'}
              >
                <MessageSquarePlus className="w-4 h-4 mr-2" />
                Prompt → Items
              </Button>
            </TooltipTrigger>
            <TooltipContent>Descreve o que precisas em linguagem natural e o AEGIS-1 gera sugestões alinhadas com o roadmap, com análise de drift e prioridade MoSCoW</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={showAddForm ? 'default' : 'outline'}
                size="sm"
                onClick={() => { setShowAddForm(!showAddForm); setShowMoSCoW(false); setShowPromptAnalyzer(false); }}
                className={showAddForm ? '' : 'border-primary/30 text-primary hover:bg-primary/10'}
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Suggestion
              </Button>
            </TooltipTrigger>
            <TooltipContent>Adicionar manualmente uma sugestão ao bucket list. Podes depois usar o AI Refine para alinhar com o roadmap.</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={showL2MSC ? 'default' : 'outline'}
                size="sm"
                onClick={() => { setShowL2MSC(!showL2MSC); setShowMoSCoW(false); setShowPromptAnalyzer(false); setShowAddForm(false); }}
                className={showL2MSC ? 'bg-cyan-600 hover:bg-cyan-500 text-white' : 'border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10'}
              >
                <Layers className="w-4 h-4 mr-2" />
                L2M-SC
              </Button>
            </TooltipTrigger>
            <TooltipContent>Least-to-Most Decomposition + Self-Consistency Voting: 3-step analysis chain (State → Gaps → MoSCoW) with 3 parallel LLM calls and majority voting</TooltipContent>
          </Tooltip>
        </div>

        {/* ═══════════════════════════════════════════════════════ */}
        {/* L2M-SC PIPELINE PANEL (ST1-T46 + ST1-T47)             */}
        {/* ═══════════════════════════════════════════════════════ */}
        {showL2MSC && (
          <div className="glass-panel rounded-xl p-6 space-y-4 border border-cyan-500/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-cyan-400" />
                <h3 className="text-lg font-bold text-cyan-400">Least-to-Most + Self-Consistency</h3>
                <Badge variant="outline" className="text-[10px] border-cyan-500/30 text-cyan-400">L2M-SC</Badge>
                <Badge variant="outline" className="text-[10px] border-purple-500/30 text-purple-400">ICLR 2023</Badge>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setShowL2MSC(false)}><XCircle className="w-4 h-4" /></Button>
            </div>
            <p className="text-sm text-muted-foreground">
              3-step decomposition chain: <strong className="text-cyan-400">Step 1</strong> extracts sprint state, <strong className="text-amber-400">Step 2</strong> identifies gaps, <strong className="text-green-400">Step 3</strong> generates MoSCoW suggestions with Self-Consistency voting (3 parallel LLM calls, majority merge).
            </p>
            <div className="flex items-center gap-3">
              <select value={l2mscSprintId} onChange={e => setL2mscSprintId(e.target.value)} className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground">
                <option value="">Select Sprint...</option>
                {sprints.map(s => <option key={s.id} value={s.id}>{s.id}: {s.name}</option>)}
              </select>
              <select value={l2mscFocusArea} onChange={e => setL2mscFocusArea(e.target.value)} className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground">
                <option value="">All Areas</option>
                <option value="architecture">Architecture</option>
                <option value="ux">UX / Interface</option>
                <option value="performance">Performance</option>
                <option value="governance">Governance</option>
                <option value="technical">Technical Debt</option>
              </select>
              <Button
                onClick={() => l2mscMut.mutate({ sprintId: l2mscSprintId, focusArea: l2mscFocusArea || undefined })}
                disabled={l2mscMut.isPending || !l2mscSprintId}
                className="bg-gradient-to-r from-cyan-600 to-purple-600 hover:from-cyan-500 hover:to-purple-500"
              >
                {l2mscMut.isPending ? <><Loader2 className="w-4 h-4 animate-spin mr-2" />Running L2M-SC Pipeline...</> : <><Layers className="w-4 h-4 mr-2" />Run L2M-SC Analysis</>}
              </Button>
            </div>

            {/* L2M-SC Results */}
            {l2mscResults && (
              <div className="space-y-4 mt-4">
                {/* Metadata Bar */}
                <div className="bg-white/5 rounded-lg p-3 text-xs text-muted-foreground">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-cyan-400 font-bold">L2M-SC Pipeline Complete</span>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[9px] border-cyan-500/30 text-cyan-400 font-mono">
                        {l2mscResults.metadata?.executionTimeMs ? `${(l2mscResults.metadata.executionTimeMs / 1000).toFixed(1)}s` : 'N/A'}
                      </Badge>
                      {l2mscResults.metadata?.promptVersion > 0 && (
                        <Badge variant="outline" className="text-[9px] border-purple-500/30 text-purple-400 font-mono">
                          <Brain className="w-3 h-3 mr-1" />Prompt V{l2mscResults.metadata.promptVersion}
                        </Badge>
                      )}
                      <Badge variant="outline" className="text-[9px] border-green-500/30 text-green-400">
                        <Vote className="w-3 h-3 mr-1" />Self-Consistency
                      </Badge>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[10px]">
                    <div className="bg-cyan-500/10 rounded p-2">
                      <span className="text-cyan-400 font-bold">Step 1:</span> {l2mscResults.step3?.decompositionChain?.step1Summary || 'State extracted'}
                    </div>
                    <div className="bg-amber-500/10 rounded p-2">
                      <span className="text-amber-400 font-bold">Step 2:</span> {l2mscResults.step3?.decompositionChain?.step2Summary || 'Gaps analyzed'}
                    </div>
                    <div className="bg-green-500/10 rounded p-2">
                      <span className="text-green-400 font-bold">Step 3:</span> {l2mscResults.step3?.decompositionChain?.step3Summary || 'Suggestions generated'}
                    </div>
                  </div>
                </div>

                {/* Step 1: State */}
                <div className={`rounded-xl border border-cyan-500/30 overflow-hidden`}>
                  <button
                    onClick={() => setL2mscExpandedStep(l2mscExpandedStep === 'step1' ? null : 'step1')}
                    className="w-full flex items-center justify-between p-4 bg-cyan-500/10 hover:opacity-90 transition-opacity"
                  >
                    <div className="flex items-center gap-2">
                      <Activity className="w-5 h-5 text-cyan-400" />
                      <span className="font-bold text-cyan-400">Step 1: Sprint State</span>
                      {l2mscResults.step1?.currentState && (
                        <Badge variant="outline" className="text-[10px] border-cyan-500/30 text-cyan-400">
                          Health: {l2mscResults.step1.currentState.healthScore}% | {l2mscResults.step1.currentState.velocityTrend}
                        </Badge>
                      )}
                    </div>
                    {l2mscExpandedStep === 'step1' ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                  </button>
                  {l2mscExpandedStep === 'step1' && l2mscResults.step1?.currentState && (
                    <div className="p-4 space-y-3">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="bg-white/5 rounded-lg p-3 text-center">
                          <div className="text-2xl font-mono font-bold text-cyan-400">{l2mscResults.step1.currentState.healthScore}%</div>
                          <div className="text-[10px] text-muted-foreground uppercase">Health Score</div>
                        </div>
                        <div className="bg-white/5 rounded-lg p-3 text-center">
                          <div className="text-lg font-mono font-bold text-foreground">{l2mscResults.step1.currentState.phase}</div>
                          <div className="text-[10px] text-muted-foreground uppercase">Phase</div>
                        </div>
                        <div className="bg-white/5 rounded-lg p-3 text-center">
                          <div className={`text-lg font-mono font-bold ${l2mscResults.step1.currentState.riskLevel === 'critical' ? 'text-red-400' : l2mscResults.step1.currentState.riskLevel === 'high' ? 'text-orange-400' : l2mscResults.step1.currentState.riskLevel === 'medium' ? 'text-yellow-400' : 'text-green-400'}`}>{l2mscResults.step1.currentState.riskLevel}</div>
                          <div className="text-[10px] text-muted-foreground uppercase">Risk Level</div>
                        </div>
                        <div className="bg-white/5 rounded-lg p-3 text-center">
                          <div className="text-lg font-mono font-bold text-foreground">{l2mscResults.step1.currentState.velocityTrend}</div>
                          <div className="text-[10px] text-muted-foreground uppercase">Velocity</div>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">{l2mscResults.step1.contextSummary}</p>
                      <p className="text-xs text-muted-foreground/70">Completion estimate: {l2mscResults.step1.currentState.completionEstimate}</p>
                    </div>
                  )}
                </div>

                {/* Step 2: Gaps */}
                <div className={`rounded-xl border border-amber-500/30 overflow-hidden`}>
                  <button
                    onClick={() => setL2mscExpandedStep(l2mscExpandedStep === 'step2' ? null : 'step2')}
                    className="w-full flex items-center justify-between p-4 bg-amber-500/10 hover:opacity-90 transition-opacity"
                  >
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-amber-400" />
                      <span className="font-bold text-amber-400">Step 2: Gap Analysis</span>
                      {l2mscResults.step2 && (
                        <Badge variant="outline" className="text-[10px] border-amber-500/30 text-amber-400">
                          {l2mscResults.step2.gaps?.length || 0} gaps | Drift: {l2mscResults.step2.overallDriftScore}%
                        </Badge>
                      )}
                    </div>
                    {l2mscExpandedStep === 'step2' ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                  </button>
                  {l2mscExpandedStep === 'step2' && l2mscResults.step2?.gaps && (
                    <div className="p-4 space-y-3">
                      {l2mscResults.step2.gaps.map((gap: any, i: number) => (
                        <div key={i} className="p-3 rounded-lg border border-white/10 bg-white/5 space-y-1">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className={`text-[10px] ${gap.severity === 'critical' ? 'border-red-500/30 text-red-400' : gap.severity === 'high' ? 'border-orange-500/30 text-orange-400' : gap.severity === 'medium' ? 'border-yellow-500/30 text-yellow-400' : 'border-gray-500/30 text-gray-400'}`}>{gap.severity}</Badge>
                            <Badge variant="outline" className={`text-[10px] ${CATEGORY_COLORS[gap.category] || CATEGORY_COLORS.general}`}>{gap.category}</Badge>
                            <span className="text-sm font-bold text-foreground">{gap.title}</span>
                          </div>
                          <p className="text-xs text-muted-foreground">{gap.description}</p>
                          <div className="flex items-center gap-2 text-[10px] text-muted-foreground/70">
                            <span>Sprints: {gap.affectedSprints?.join(', ')}</span>
                            <span>| Drift: {gap.driftRisk}</span>
                            <span>| Root: {gap.rootCause}</span>
                          </div>
                        </div>
                      ))}
                      <p className="text-xs text-muted-foreground/70 italic">{l2mscResults.step2.analysisChain}</p>
                    </div>
                  )}
                </div>

                {/* Step 3: MoSCoW with Self-Consistency Voting */}
                <div className={`rounded-xl border border-green-500/30 overflow-hidden`}>
                  <button
                    onClick={() => setL2mscExpandedStep(l2mscExpandedStep === 'step3' ? null : 'step3')}
                    className="w-full flex items-center justify-between p-4 bg-green-500/10 hover:opacity-90 transition-opacity"
                  >
                    <div className="flex items-center gap-2">
                      <Vote className="w-5 h-5 text-green-400" />
                      <span className="font-bold text-green-400">Step 3: MoSCoW + Self-Consistency</span>
                      {l2mscResults.step3?.votingMetadata && (
                        <div className="flex items-center gap-1">
                          <Badge variant="outline" className="text-[10px] border-green-500/30 text-green-400">
                            {l2mscResults.step3.votingMetadata.unanimousCount} unanimous
                          </Badge>
                          <Badge variant="outline" className="text-[10px] border-amber-500/30 text-amber-400">
                            {l2mscResults.step3.votingMetadata.majorityCount} majority
                          </Badge>
                          <Badge variant="outline" className="text-[10px] border-gray-500/30 text-gray-400">
                            {l2mscResults.step3.votingMetadata.minorityCount} minority
                          </Badge>
                        </div>
                      )}
                    </div>
                    {l2mscExpandedStep === 'step3' ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                  </button>
                  {l2mscExpandedStep === 'step3' && (
                    <div className="p-4 space-y-3">
                      {/* Voting metadata */}
                      <div className="bg-white/5 rounded-lg p-3 text-xs flex items-center gap-4">
                        <span className="text-muted-foreground">Total candidates: <strong className="text-foreground">{l2mscResults.step3.votingMetadata?.totalCandidates || 0}</strong></span>
                        <span className="text-muted-foreground">Temperatures: <strong className="text-foreground">{l2mscResults.step3.votingMetadata?.temperatures?.join(', ') || '0.3, 0.7, 1.0'}</strong></span>
                      </div>

                      {/* MoSCoW Categories with confidence badges */}
                      {(['mustHave', 'shouldHave', 'niceToHave'] as const).map(cat => {
                        const suggestions = l2mscResults.step3?.[cat] || [];
                        const moscowKey = cat === 'mustHave' ? 'must-have' : cat === 'shouldHave' ? 'should-have' : 'nice-to-have';
                        const moscowStyle = MOSCOW_COLORS[moscowKey];
                        const label = cat === 'mustHave' ? 'MUST HAVE' : cat === 'shouldHave' ? 'SHOULD HAVE' : 'NICE TO HAVE';
                        const MoscowIcon = moscowStyle.icon;
                        const isExpanded = l2mscExpandedMoscow === cat;
                        return (
                          <div key={cat} className={`rounded-xl border ${moscowStyle.border} overflow-hidden`}>
                            <button
                              onClick={() => setL2mscExpandedMoscow(isExpanded ? null : cat)}
                              className={`w-full flex items-center justify-between p-3 ${moscowStyle.bg} hover:opacity-90 transition-opacity`}
                            >
                              <div className="flex items-center gap-2">
                                <MoscowIcon className={`w-4 h-4 ${moscowStyle.text}`} />
                                <span className={`font-bold text-sm ${moscowStyle.text}`}>{label}</span>
                                <Badge variant="outline" className={`text-[10px] ${moscowStyle.border} ${moscowStyle.text}`}>{suggestions.length}</Badge>
                              </div>
                              {isExpanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                            </button>
                            {isExpanded && (
                              <div className="p-3 space-y-2">
                                {suggestions.map((s: any, i: number) => (
                                  <div key={i} className="p-3 rounded-lg border border-white/10 bg-white/5 space-y-2">
                                    <div className="flex items-start justify-between gap-3">
                                      <div className="flex-1">
                                        <div className="flex items-center gap-2">
                                          <h4 className="font-bold text-sm text-foreground">{s.title}</h4>
                                          {/* Self-Consistency confidence badge */}
                                          <Badge variant="outline" className={`text-[9px] font-mono ${
                                            s.consensusLevel === '3/3' ? 'border-green-500/50 text-green-400 bg-green-500/10' :
                                            s.consensusLevel === '2/3' ? 'border-amber-500/50 text-amber-400 bg-amber-500/10' :
                                            'border-gray-500/50 text-gray-400 bg-gray-500/10'
                                          }`}>
                                            <Vote className="w-3 h-3 mr-1" />{s.consensusLevel} ({Math.round((s.confidence || 0) * 100)}%)
                                          </Badge>
                                        </div>
                                        <p className="text-xs text-muted-foreground mt-1">{s.description}</p>
                                      </div>
                                      <div className="flex gap-1 shrink-0">
                                        <Button variant="ghost" size="sm" onClick={() => handleApproveMoSCoW(s, moscowKey)} className="text-green-400 hover:bg-green-500/10">
                                          <CheckCircle2 className="w-4 h-4" />
                                        </Button>
                                        <Button variant="ghost" size="sm" onClick={() => handleRejectMoSCoW(s, moscowKey)} className="text-red-400 hover:bg-red-500/10">
                                          <XCircle className="w-4 h-4" />
                                        </Button>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-3 flex-wrap text-xs">
                                      <Badge variant="outline" className={`text-[10px] ${CATEGORY_COLORS[s.category] || CATEGORY_COLORS.general}`}>{s.category}</Badge>
                                      <span className="text-primary">→ {s.targetSprint}</span>
                                      <span className="text-muted-foreground">Effort: {s.effort}</span>
                                      <span className={PRIORITY_COLORS[s.impact] || 'text-gray-400'}>Impact: {s.impact}</span>
                                      <span className="text-cyan-400">Alignment: {s.alignmentScore}%</span>
                                    </div>
                                    {s.scientificBasis && <p className="text-[10px] text-muted-foreground/70 italic">Basis: {s.scientificBasis}</p>}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════ */}
        {/* AI MoSCoW GENERATOR PANEL                             */}
        {/* ═══════════════════════════════════════════════════════ */}
        {showMoSCoW && (
          <div className="glass-panel rounded-xl p-6 space-y-4 border border-red-500/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wand2 className="w-5 h-5 text-red-400" />
                <h3 className="text-lg font-bold text-red-400">AI MoSCoW Generator</h3>
                <Badge variant="outline" className="text-[10px] border-red-500/30 text-red-400">GENIUS MODE</Badge>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setShowMoSCoW(false)}><XCircle className="w-4 h-4" /></Button>
            </div>
            <p className="text-sm text-muted-foreground">
              AEGIS-1 analisa o roadmap SSoT completo e gera sugestões categorizadas por prioridade MoSCoW.
              Cada sugestão vem com score de alinhamento, esforço estimado, e referência ao sprint alvo.
            </p>
            <div className="flex items-center gap-3">
              <select value={focusArea} onChange={e => setFocusArea(e.target.value)} className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground">
                <option value="">All Areas</option>
                <option value="architecture">Architecture</option>
                <option value="ux">UX / Interface</option>
                <option value="performance">Performance</option>
                <option value="governance">Governance</option>
                <option value="technical">Technical Debt</option>
              </select>
              <Button onClick={() => moscowMut.mutate({ focusArea: focusArea || undefined })} disabled={moscowMut.isPending} className="bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500">
                {moscowMut.isPending ? <><Loader2 className="w-4 h-4 animate-spin mr-2" />Analyzing Roadmap...</> : <><Wand2 className="w-4 h-4 mr-2" />Generate MoSCoW Suggestions</>}
              </Button>
            </div>

            {/* MoSCoW Results */}
            {moscowResults && (
              <div className="space-y-4 mt-4">
                <div className="bg-white/5 rounded-lg p-3 text-xs text-muted-foreground">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-primary font-bold">Analysis: </span>
                    <div className="flex items-center gap-2">
                      {moscowResults.promptVersion && (
                        <Badge variant="outline" className="text-[9px] border-purple-500/30 text-purple-400 font-mono">
                          <Brain className="w-3 h-3 mr-1" />Prompt V{moscowResults.promptVersion}
                        </Badge>
                      )}
                      <Badge variant="outline" className="text-[9px] border-cyan-500/30 text-cyan-400">
                        Self-Evolving Engine
                      </Badge>
                    </div>
                  </div>
                  {moscowResults.analysisContext}
                </div>
                {moscowResults.roadmapGaps?.length > 0 && (
                  <div className="flex gap-2 flex-wrap">
                    {moscowResults.roadmapGaps.map((gap: string, i: number) => (
                      <Badge key={i} variant="outline" className="text-[10px] border-amber-500/30 text-amber-400">{gap}</Badge>
                    ))}
                  </div>
                )}

                {/* MoSCoW Categories */}
                {(['mustHave', 'shouldHave', 'niceToHave'] as const).map(cat => {
                  const items = moscowResults[cat] as MoSCoWSuggestion[] || [];
                  const moscowKey = cat === 'mustHave' ? 'must-have' : cat === 'shouldHave' ? 'should-have' : 'nice-to-have';
                  const moscowStyle = MOSCOW_COLORS[moscowKey];
                  const label = cat === 'mustHave' ? 'MUST HAVE' : cat === 'shouldHave' ? 'SHOULD HAVE' : 'NICE TO HAVE';
                  const MoscowIcon = moscowStyle.icon;
                  const isExpanded = expandedMoscow === cat;

                  return (
                    <div key={cat} className={`rounded-xl border ${moscowStyle.border} overflow-hidden`}>
                      <button
                        onClick={() => setExpandedMoscow(isExpanded ? null : cat)}
                        className={`w-full flex items-center justify-between p-4 ${moscowStyle.bg} hover:opacity-90 transition-opacity`}
                      >
                        <div className="flex items-center gap-2">
                          <MoscowIcon className={`w-5 h-5 ${moscowStyle.text}`} />
                          <span className={`font-bold ${moscowStyle.text}`}>{label}</span>
                          <Badge variant="outline" className={`text-[10px] ${moscowStyle.border} ${moscowStyle.text}`}>{items.length}</Badge>
                        </div>
                        {isExpanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                      </button>
                      {isExpanded && (
                        <div className="p-4 space-y-3">
                          {items.map((suggestion, i) => {
                            const key = `${moscowKey}-${suggestion.title}`;
                            const isApproved = approvedItems.has(key);
                            const isRejected = rejectedItems.has(key);
                            return (
                              <div key={i} className={`p-4 rounded-lg border ${isApproved ? 'border-green-500/30 bg-green-500/5' : isRejected ? 'border-red-500/30 bg-red-500/5 opacity-60' : 'border-white/10 bg-white/5'} space-y-2`}>
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex-1">
                                    <h4 className={`font-bold text-sm ${isRejected ? 'text-muted-foreground line-through' : 'text-foreground'}`}>{suggestion.title}</h4>
                                    <p className="text-xs text-muted-foreground mt-1">{suggestion.description}</p>
                                  </div>
                                  {isApproved ? (
                                    <Badge variant="outline" className="text-[10px] border-green-500/30 text-green-400 shrink-0"><CheckCircle2 className="w-3 h-3 mr-1" />Accepted</Badge>
                                  ) : isRejected ? (
                                    <Badge variant="outline" className="text-[10px] border-red-500/30 text-red-400 shrink-0"><XCircle className="w-3 h-3 mr-1" />Rejected</Badge>
                                  ) : (
                                    <div className="flex gap-1 shrink-0">
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <Button variant="ghost" size="sm" onClick={() => handleApproveMoSCoW(suggestion, moscowKey)} className="text-green-400 hover:bg-green-500/10">
                                            <CheckCircle2 className="w-4 h-4" />
                                          </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>Accept — adds to Bucket List + trains prompt engine</TooltipContent>
                                      </Tooltip>
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <Button variant="ghost" size="sm" onClick={() => handleModifyMoSCoW(suggestion, moscowKey)} className="text-blue-400 hover:bg-blue-500/10">
                                            <Edit3 className="w-4 h-4" />
                                          </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>Modify — edit before adding + trains prompt engine</TooltipContent>
                                      </Tooltip>
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <Button variant="ghost" size="sm" onClick={() => handleRejectMoSCoW(suggestion, moscowKey)} className="text-red-400 hover:bg-red-500/10">
                                            <XCircle className="w-4 h-4" />
                                          </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>Reject — trains prompt engine to avoid similar suggestions</TooltipContent>
                                      </Tooltip>
                                    </div>
                                  )}
                                </div>
                                <div className="flex items-center gap-3 flex-wrap text-xs">
                                  <Badge variant="outline" className={`text-[10px] ${CATEGORY_COLORS[suggestion.category] || CATEGORY_COLORS.general}`}>{suggestion.category}</Badge>
                                  <span className="text-primary">→ {suggestion.targetSprint}</span>
                                  <span className="text-muted-foreground">Effort: {suggestion.effort}</span>
                                  <span className={PRIORITY_COLORS[suggestion.impact] || 'text-gray-400'}>Impact: {suggestion.impact}</span>
                                  <span className="text-cyan-400">Alignment: {suggestion.alignmentScore}%</span>
                                </div>
                                <p className="text-xs text-muted-foreground/70 italic">{suggestion.rationale}</p>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Approve All button */}
                <div className="flex justify-end">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      (['mustHave', 'shouldHave', 'niceToHave'] as const).forEach(cat => {
                        const moscowKey = cat === 'mustHave' ? 'must-have' : cat === 'shouldHave' ? 'should-have' : 'nice-to-have';
                        (moscowResults[cat] as MoSCoWSuggestion[] || []).forEach(s => {
                          const key = `${moscowKey}-${s.title}`;
                          if (!approvedItems.has(key)) handleApproveMoSCoW(s, moscowKey);
                        });
                      });
                    }}
                    className="border-green-500/30 text-green-400 hover:bg-green-500/10"
                  >
                    <CheckCircle2 className="w-4 h-4 mr-2" />Approve All ({totalMoscow - approvedItems.size} remaining)
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════ */}
        {/* CUSTOM PROMPT ANALYZER PANEL                          */}
        {/* ═══════════════════════════════════════════════════════ */}
        {showPromptAnalyzer && (
          <div className="glass-panel rounded-xl p-6 space-y-4 border border-purple-500/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquarePlus className="w-5 h-5 text-purple-400" />
                <h3 className="text-lg font-bold text-purple-400">Prompt → Bucket List Items</h3>
                <Badge variant="outline" className="text-[10px] border-purple-500/30 text-purple-400">DEEP ANALYSIS</Badge>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setShowPromptAnalyzer(false)}><XCircle className="w-4 h-4" /></Button>
            </div>
            <p className="text-sm text-muted-foreground">
              Escreve o que queres adicionar ou mudar no projecto. A IA analisa o pedido contra o roadmap SSoT,
              identifica riscos de drift, e gera sugestões alinhadas com prioridade MoSCoW.
            </p>
            <textarea
              value={userPrompt}
              onChange={e => setUserPrompt(e.target.value)}
              rows={4}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50"
              placeholder="Ex: Quero adicionar um sistema de notificações push para quando uma task fica bloqueada mais de 48h, com integração no Slack e no email..."
            />
            <Button
              onClick={() => promptMut.mutate({ userPrompt })}
              disabled={promptMut.isPending || !userPrompt.trim()}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500"
            >
              {promptMut.isPending ? <><Loader2 className="w-4 h-4 animate-spin mr-2" />Deep Analysis...</> : <><Brain className="w-4 h-4 mr-2" />Analyze & Generate Suggestions</>}
            </Button>

            {/* Prompt Analysis Results */}
            {promptResults && (
              <div className="space-y-4 mt-4">
                {/* Interpretation */}
                <div className="bg-purple-500/5 border border-purple-500/20 rounded-lg p-4 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-purple-400"><Brain className="w-4 h-4" />AI Interpretation</div>
                  <p className="text-sm text-muted-foreground">{promptResults.interpretation}</p>
                </div>

                {/* Alignment Assessment */}
                <div className={`rounded-lg p-4 border ${
                  promptResults.alignmentAssessment?.verdict === 'ALIGNED' ? 'border-green-500/30 bg-green-500/5' :
                  promptResults.alignmentAssessment?.verdict === 'PARTIAL_DRIFT' ? 'border-amber-500/30 bg-amber-500/5' :
                  'border-red-500/30 bg-red-500/5'
                }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {promptResults.alignmentAssessment?.verdict === 'ALIGNED' ? <Shield className="w-5 h-5 text-green-400" /> :
                       promptResults.alignmentAssessment?.verdict === 'PARTIAL_DRIFT' ? <AlertTriangle className="w-5 h-5 text-amber-400" /> :
                       <AlertTriangle className="w-5 h-5 text-red-400" />}
                      <span className="font-bold text-sm">
                        {promptResults.alignmentAssessment?.verdict === 'ALIGNED' ? 'Aligned with Roadmap' :
                         promptResults.alignmentAssessment?.verdict === 'PARTIAL_DRIFT' ? 'Partial Drift Risk' : 'High Drift Risk'}
                      </span>
                    </div>
                    <Badge variant="outline" className={`text-[10px] ${
                      (promptResults.alignmentAssessment?.score ?? 0) >= 70 ? 'border-green-500/30 text-green-400' :
                      (promptResults.alignmentAssessment?.score ?? 0) >= 40 ? 'border-amber-500/30 text-amber-400' :
                      'border-red-500/30 text-red-400'
                    }`}>
                      Alignment: {promptResults.alignmentAssessment?.score ?? 0}%
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">{promptResults.alignmentAssessment?.explanation}</p>
                </div>

                {/* Drift Warnings */}
                {promptResults.driftWarnings?.length > 0 && (
                  <div className="bg-red-500/5 border border-red-500/20 rounded-lg p-3 space-y-1">
                    <div className="text-xs font-bold text-red-400 flex items-center gap-1"><AlertTriangle className="w-3 h-3" />Drift Warnings</div>
                    {promptResults.driftWarnings.map((w: string, i: number) => (
                      <p key={i} className="text-xs text-muted-foreground">• {w}</p>
                    ))}
                  </div>
                )}

                {/* Anti-Drift Guards */}
                {promptResults.antiDriftGuards?.length > 0 && (
                  <div className="bg-green-500/5 border border-green-500/20 rounded-lg p-3 space-y-1">
                    <div className="text-xs font-bold text-green-400 flex items-center gap-1"><Shield className="w-3 h-3" />Anti-Drift Guards</div>
                    {promptResults.antiDriftGuards.map((g: string, i: number) => (
                      <p key={i} className="text-xs text-muted-foreground">✓ {g}</p>
                    ))}
                  </div>
                )}

                {/* Generated Suggestions */}
                {promptResults.suggestions?.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-sm font-bold text-foreground">Generated Suggestions ({promptResults.suggestions.length})</h4>
                    {promptResults.suggestions.map((suggestion: PromptSuggestion, i: number) => {
                      const moscowStyle = MOSCOW_COLORS[suggestion.moscowPriority] || MOSCOW_COLORS['should-have'];
                      return (
                        <div key={i} className={`p-4 rounded-lg border ${moscowStyle.border} ${moscowStyle.bg} space-y-2`}>
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <h4 className="font-bold text-foreground text-sm">{suggestion.title}</h4>
                                <Badge variant="outline" className={`text-[10px] ${moscowStyle.border} ${moscowStyle.text}`}>
                                  {suggestion.moscowPriority.replace('-', ' ').toUpperCase()}
                                </Badge>
                              </div>
                              <p className="text-xs text-muted-foreground mt-1">{suggestion.description}</p>
                            </div>
                            <div className="flex gap-1 shrink-0">
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button variant="ghost" size="sm" onClick={() => handleApprovePromptSuggestion(suggestion)} className="text-green-400 hover:bg-green-500/10">
                                    <CheckCircle2 className="w-4 h-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Approve and add to Bucket List</TooltipContent>
                              </Tooltip>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button variant="ghost" size="sm" onClick={() => { setNewTitle(suggestion.title); setNewDesc(suggestion.description); setShowAddForm(true); setShowPromptAnalyzer(false); }} className="text-blue-400 hover:bg-blue-500/10">
                                    <Edit3 className="w-4 h-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Edit before adding</TooltipContent>
                              </Tooltip>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 flex-wrap text-xs">
                            <Badge variant="outline" className={`text-[10px] ${CATEGORY_COLORS[suggestion.category] || CATEGORY_COLORS.general}`}>{suggestion.category}</Badge>
                            <span className="text-primary">→ {suggestion.targetSprint}</span>
                            <span className="text-muted-foreground">Effort: {suggestion.effort}</span>
                            <span className={PRIORITY_COLORS[suggestion.impact] || 'text-gray-400'}>Impact: {suggestion.impact}</span>
                            <span className="text-cyan-400">Alignment: {suggestion.alignmentScore}%</span>
                            <span className={suggestion.driftRisk === 'none' ? 'text-green-400' : suggestion.driftRisk === 'low' ? 'text-yellow-400' : suggestion.driftRisk === 'medium' ? 'text-amber-400' : 'text-red-400'}>
                              Drift: {suggestion.driftRisk}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground/70 italic">{suggestion.rationale}</p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════ */}
        {/* MANUAL ADD FORM (with AI Refine button)               */}
        {/* ═══════════════════════════════════════════════════════ */}
        {showAddForm && (
          <div className="glass-panel rounded-xl p-6 space-y-4 border border-primary/20">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-primary">New Suggestion</h3>
              <Button variant="ghost" size="sm" onClick={() => setShowAddForm(false)}><XCircle className="w-4 h-4" /></Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground uppercase tracking-wider">Title *</label>
                <input value={newTitle} onChange={e => setNewTitle(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground" placeholder="Suggestion title..." />
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground uppercase tracking-wider">Source</label>
                <select value={newSource} onChange={e => setNewSource(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground">
                  <option value="human">Human</option>
                  <option value="agent">Agent</option>
                  <option value="ai-insight">AI Insight</option>
                  <option value="github-issue">GitHub Issue</option>
                </select>
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="text-xs text-muted-foreground uppercase tracking-wider">Description</label>
                <textarea value={newDesc} onChange={e => setNewDesc(e.target.value)} rows={3} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground" placeholder="Detailed description..." />
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground uppercase tracking-wider">Source Name</label>
                <input value={newSourceName} onChange={e => setNewSourceName(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground" placeholder="e.g. NexusAgent, João..." />
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleAdd} disabled={createMut.isPending || !newTitle.trim()} size="sm">{createMut.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />}Add</Button>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (!newTitle.trim()) { toast.error('Enter a title first'); return; }
                      refineMut.mutate({ title: newTitle, description: newDesc || undefined });
                    }}
                    disabled={refineMut.isPending || !newTitle.trim()}
                    className="border-purple-500/30 text-purple-400 hover:bg-purple-500/10"
                  >
                    {refineMut.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <RefreshCw className="w-4 h-4 mr-2" />}
                    Refine with AI
                  </Button>
                </TooltipTrigger>
                <TooltipContent>AI refines your entry to align with the roadmap and prevent drift. Updates title, description, and auto-fills category, priority, and target sprint.</TooltipContent>
              </Tooltip>
              <Button variant="outline" size="sm" onClick={() => setShowAddForm(false)}>Cancel</Button>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <Button variant={!statusFilter ? 'default' : 'outline'} size="sm" onClick={() => setStatusFilter(undefined)} className="text-xs">All</Button>
          {statuses.map(s => (
            <Button key={s} variant={statusFilter === s ? 'default' : 'outline'} size="sm" onClick={() => setStatusFilter(s)} className="text-xs capitalize">{s}</Button>
          ))}
        </div>

        {/* Items */}
        {isLoading ? (
          <div className="flex items-center justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : items.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground space-y-4">
            <Wand2 className="w-12 h-12 mx-auto opacity-50" />
            <p className="text-lg">No suggestions yet.</p>
            <p className="text-sm">Use <span className="text-red-400 font-bold">AI MoSCoW</span> to auto-generate prioritized suggestions, or <span className="text-purple-400 font-bold">Prompt → Items</span> to describe what you need.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map(item => {
              const SourceIcon = SOURCE_ICONS[item.source] || User;
              const triage = item.aiTriageResult as Record<string, any> | null;
              const tags = (item.tags as string[]) || [];
              const moscowTag = tags.find(t => t === 'must-have' || t === 'should-have' || t === 'nice-to-have');
              const moscowStyle = moscowTag ? MOSCOW_COLORS[moscowTag] : null;
              const alignmentTag = tags.find(t => t.startsWith('alignment:'));
              const alignmentScore = alignmentTag ? parseInt(alignmentTag.split(':')[1]) : null;

              return (
                <div key={item.id} className={`glass-panel rounded-xl p-5 space-y-3 hover:border-primary/20 transition-colors border ${moscowStyle ? moscowStyle.border : 'border-transparent'}`}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-foreground">{item.title}</h3>
                        <Badge variant="outline" className={`text-[10px] ${STATUS_COLORS[item.status || 'pending']}`}>{item.status}</Badge>
                        <Badge variant="outline" className={`text-[10px] ${PRIORITY_COLORS[item.priority || 'medium']}`}>{item.priority}</Badge>
                        {item.category && <Badge variant="outline" className={`text-[10px] ${CATEGORY_COLORS[item.category]}`}>{item.category}</Badge>}
                        {moscowTag && moscowStyle && (
                          <Badge variant="outline" className={`text-[10px] ${moscowStyle.border} ${moscowStyle.text}`}>
                            {moscowTag.replace('-', ' ').toUpperCase()}
                          </Badge>
                        )}
                        {alignmentScore !== null && (
                          <Badge variant="outline" className={`text-[10px] ${alignmentScore >= 70 ? 'border-green-500/30 text-green-400' : alignmentScore >= 40 ? 'border-amber-500/30 text-amber-400' : 'border-red-500/30 text-red-400'}`}>
                            {alignmentScore}% aligned
                          </Badge>
                        )}
                      </div>
                      {item.description && <p className="text-sm text-muted-foreground">{item.description}</p>}
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><SourceIcon className="w-3 h-3" />{item.sourceName || item.source}</span>
                        {item.targetSprintId && <span className="text-primary">→ {item.targetSprintId}</span>}
                        <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="sm" onClick={() => voteMut.mutate({ externalId: item.externalId })} className="text-muted-foreground hover:text-green-400">
                            <ThumbsUp className="w-4 h-4" /><span className="ml-1 text-xs">{item.votes}</span>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Upvote this suggestion</TooltipContent>
                      </Tooltip>
                      {item.status === 'pending' && (
                        <>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button variant="ghost" size="sm" onClick={() => handleTriage(item)} disabled={triagingId === item.externalId} className="text-muted-foreground hover:text-purple-400">
                                {triagingId === item.externalId ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>AI Triage: analyze priority, category, and target sprint</TooltipContent>
                          </Tooltip>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button variant="ghost" size="sm" onClick={() => handleRefine(item)} disabled={refiningId === item.externalId} className="text-muted-foreground hover:text-cyan-400">
                                {refiningId === item.externalId ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Refine with AI: align with roadmap and prevent drift</TooltipContent>
                          </Tooltip>
                        </>
                      )}
                      {item.status === 'triaged' && (
                        <>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button variant="ghost" size="sm" onClick={() => updateMut.mutate({ externalId: item.externalId, status: 'accepted' })} className="text-muted-foreground hover:text-green-400">
                                <ArrowUpRight className="w-4 h-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Accept this suggestion</TooltipContent>
                          </Tooltip>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button variant="ghost" size="sm" onClick={() => handlePromote(item)} className="text-muted-foreground hover:text-amber-400">
                                <Crown className="w-4 h-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Promote to Strategic Objective</TooltipContent>
                          </Tooltip>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button variant="ghost" size="sm" onClick={() => handleExportToRfc(item)} disabled={exportingRfcId === item.externalId} className="text-muted-foreground hover:text-cyan-400">
                                {exportingRfcId === item.externalId ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Export to RFC Document</TooltipContent>
                          </Tooltip>
                        </>
                      )}
                      {(item.status === 'accepted') && (
                        <>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button variant="ghost" size="sm" onClick={() => handlePromote(item)} className="text-muted-foreground hover:text-amber-400">
                              <Crown className="w-4 h-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Promote to Strategic Objective</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button variant="ghost" size="sm" onClick={() => handleExportToRfc(item)} disabled={exportingRfcId === item.externalId} className="text-muted-foreground hover:text-cyan-400">
                              {exportingRfcId === item.externalId ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Export to RFC Document</TooltipContent>
                        </Tooltip>
                        </>)}
                      {item.status === 'promoted' && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="flex items-center gap-1 text-xs text-purple-400 px-2">
                              <Rocket className="w-3 h-3" />Promoted
                            </span>
                          </TooltipTrigger>
                          <TooltipContent>This item has been promoted to a Strategic Objective{item.targetObjectiveId ? ` (${item.targetObjectiveId.slice(0, 20)}...)` : ''}</TooltipContent>
                        </Tooltip>
                      )}
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="sm" onClick={() => deleteMut.mutate({ externalId: item.externalId })} className="text-muted-foreground hover:text-red-400">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Reject this suggestion</TooltipContent>
                      </Tooltip>
                    </div>
                  </div>
                  {/* AI Triage / Refinement Result */}
                  {triage && (
                    <div className={`border rounded-lg p-3 space-y-1 ${triage.type === 'refinement' ? 'bg-cyan-500/5 border-cyan-500/20' : 'bg-purple-500/5 border-purple-500/20'}`}>
                      <div className="flex items-center gap-1 text-xs font-bold">
                        {triage.type === 'refinement' ? <><RefreshCw className="w-3 h-3 text-cyan-400" /><span className="text-cyan-400">AI Refinement</span></> : <><Brain className="w-3 h-3 text-purple-400" /><span className="text-purple-400">AI Triage</span></>}
                      </div>
                      {triage.rationale && <p className="text-xs text-muted-foreground">{triage.rationale}</p>}
                      {triage.refinementNotes && <p className="text-xs text-muted-foreground">{triage.refinementNotes}</p>}
                      <div className="flex gap-2 text-xs flex-wrap">
                        {triage.effort && <span className="text-purple-400">Effort: {triage.effort}</span>}
                        {triage.impact && <span className="text-cyan-400">Impact: {triage.impact}</span>}
                        {triage.recommendation && <span className="text-primary">Rec: {triage.recommendation}</span>}
                        {triage.suggestedSprint && <span className="text-green-400">→ {triage.suggestedSprint}</span>}
                        {triage.driftRisk && <span className={triage.driftRisk === 'none' ? 'text-green-400' : triage.driftRisk === 'low' ? 'text-yellow-400' : 'text-red-400'}>Drift: {triage.driftRisk}</span>}
                        {triage.alignmentScore && <span className="text-cyan-400">Alignment: {triage.alignmentScore}%</span>}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* ═══════════════════════════════════════════════════════ */}
      {/* PROMOTION MODAL                                        */}
      {/* ═══════════════════════════════════════════════════════ */}
      {promotingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setPromotingItem(null)}>
          <div className="glass-panel rounded-xl p-6 max-w-lg w-full mx-4 space-y-4 border border-amber-500/30" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-2">
              <Crown className="w-5 h-5 text-amber-400" />
              <h3 className="text-lg font-bold text-amber-400">Promote to Strategic Objective</h3>
            </div>
            <div className="bg-white/5 rounded-lg p-4 space-y-2">
              <h4 className="font-bold text-foreground text-sm">{promotingItem.title}</h4>
              {promotingItem.description && <p className="text-xs text-muted-foreground">{promotingItem.description}</p>}
              <div className="flex gap-2 text-xs flex-wrap">
                <Badge variant="outline" className={`text-[10px] ${CATEGORY_COLORS[promotingItem.category] || CATEGORY_COLORS.general}`}>{promotingItem.category || 'general'}</Badge>
                <Badge variant="outline" className={`text-[10px] ${PRIORITY_COLORS[promotingItem.priority || 'medium']}`}>{promotingItem.priority || 'medium'}</Badge>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs text-muted-foreground font-bold">Target Sprint (optional)</label>
              <select
                value={promoteSprintId}
                onChange={e => setPromoteSprintId(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground"
              >
                <option value="">No specific sprint</option>
                {sprints.map(s => <option key={s.id} value={s.id}>{s.id}: {s.name}</option>)}
              </select>
            </div>
            {versionsList.length > 0 && (
              <div className="bg-purple-500/5 border border-purple-500/20 rounded-lg p-3">
                <div className="flex items-center gap-1 text-xs">
                  <Rocket className="w-3 h-3 text-purple-400" />
                  <span className="text-purple-400 font-bold">Auto-linked to version:</span>
                  <span className="text-foreground">{versionsList[0].name || versionsList[0].versionTag}</span>
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setPromotingItem(null)}>Cancel</Button>
              <Button
                size="sm"
                onClick={confirmPromotion}
                disabled={promoteMut.isPending}
                className="bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white"
              >
                {promoteMut.isPending ? <><Loader2 className="w-4 h-4 animate-spin mr-2" />Promoting...</> : <><Crown className="w-4 h-4 mr-2" />Promote to Objective</>}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
