import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Activity, ArrowLeft, Plus, Bot, User, Brain, ThumbsUp, ArrowUpRight, Trash2, Filter, Loader2, Sparkles } from "lucide-react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { toast } from "sonner";

const SOURCE_ICONS: Record<string, typeof Bot> = { agent: Bot, human: User, 'ai-insight': Brain, 'github-issue': ArrowUpRight };
const STATUS_COLORS: Record<string, string> = { pending: 'text-yellow-400 border-yellow-500/30', triaged: 'text-blue-400 border-blue-500/30', accepted: 'text-green-400 border-green-500/30', rejected: 'text-red-400 border-red-500/30', promoted: 'text-purple-400 border-purple-500/30', deferred: 'text-gray-400 border-gray-500/30' };
const PRIORITY_COLORS: Record<string, string> = { critical: 'text-red-400', high: 'text-orange-400', medium: 'text-yellow-400', low: 'text-gray-400' };
const CATEGORY_COLORS: Record<string, string> = { technical: 'border-cyan-500/30 text-cyan-400', product: 'border-purple-500/30 text-purple-400', governance: 'border-amber-500/30 text-amber-400', ux: 'border-pink-500/30 text-pink-400', performance: 'border-green-500/30 text-green-400', general: 'border-gray-500/30 text-gray-400' };

export default function BucketList() {
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newSource, setNewSource] = useState('human');
  const [newSourceName, setNewSourceName] = useState('');
  const [triagingId, setTriagingId] = useState<string | null>(null);

  const utils = trpc.useUtils();
  const { data: items = [], isLoading } = trpc.bucketList.list.useQuery({ status: statusFilter });
  const createMut = trpc.bucketList.create.useMutation({ onSuccess: () => { utils.bucketList.list.invalidate(); setShowAddForm(false); setNewTitle(''); setNewDesc(''); toast.success('Suggestion added'); } });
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

  const handleAdd = () => {
    if (!newTitle.trim()) return;
    const id = `BL-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    createMut.mutate({ externalId: id, title: newTitle, description: newDesc || undefined, source: newSource, sourceName: newSourceName || undefined });
  };

  const handleTriage = (item: typeof items[0]) => {
    setTriagingId(item.externalId);
    triageMut.mutate({ title: item.title, description: item.description || '' });
  };

  const statuses = ['pending', 'triaged', 'accepted', 'rejected', 'promoted', 'deferred'];

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground selection:bg-primary/20">
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/"><Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary"><ArrowLeft className="w-4 h-4 mr-2" />Dashboard</Button></Link>
            <Separator orientation="vertical" className="h-6" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center shadow-[0_0_15px_var(--primary)]"><Activity className="w-5 h-5 text-white" /></div>
              <span className="font-display font-bold text-xl tracking-tight">SONA <span className="text-primary">BUCKET LIST</span></span>
              <Badge variant="outline" className="ml-2 font-mono text-[10px] border-cyan-500/30 text-cyan-400">Suggestions</Badge>
            </div>
          </div>
          <Button variant="default" size="sm" onClick={() => setShowAddForm(true)}><Plus className="w-4 h-4 mr-2" />Add Suggestion</Button>
        </div>
      </header>

      <main className="flex-1 container py-8 space-y-6">
        {/* Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <Button variant={!statusFilter ? 'default' : 'outline'} size="sm" onClick={() => setStatusFilter(undefined)} className="text-xs">All</Button>
          {statuses.map(s => (
            <Button key={s} variant={statusFilter === s ? 'default' : 'outline'} size="sm" onClick={() => setStatusFilter(s)} className="text-xs capitalize">{s}</Button>
          ))}
        </div>

        {/* Add Form */}
        {showAddForm && (
          <div className="glass-panel rounded-xl p-6 space-y-4 border border-primary/20">
            <h3 className="text-lg font-bold text-primary">New Suggestion</h3>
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
              <Button variant="outline" size="sm" onClick={() => setShowAddForm(false)}>Cancel</Button>
            </div>
          </div>
        )}

        {/* Items */}
        {isLoading ? (
          <div className="flex items-center justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : items.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <p className="text-lg">No suggestions yet.</p>
            <p className="text-sm mt-2">Add a suggestion from an agent, human, or AI insight.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map(item => {
              const SourceIcon = SOURCE_ICONS[item.source] || User;
              const triage = item.aiTriageResult as Record<string, string> | null;
              return (
                <div key={item.id} className="glass-panel rounded-xl p-5 space-y-3 hover:border-primary/20 transition-colors border border-transparent">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-foreground">{item.title}</h3>
                        <Badge variant="outline" className={`text-[10px] ${STATUS_COLORS[item.status || 'pending']}`}>{item.status}</Badge>
                        <Badge variant="outline" className={`text-[10px] ${PRIORITY_COLORS[item.priority || 'medium']}`}>{item.priority}</Badge>
                        {item.category && <Badge variant="outline" className={`text-[10px] ${CATEGORY_COLORS[item.category]}`}>{item.category}</Badge>}
                      </div>
                      {item.description && <p className="text-sm text-muted-foreground">{item.description}</p>}
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><SourceIcon className="w-3 h-3" />{item.sourceName || item.source}</span>
                        {item.targetSprintId && <span className="text-primary">→ {item.targetSprintId}</span>}
                        <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="sm" onClick={() => voteMut.mutate({ externalId: item.externalId })} className="text-muted-foreground hover:text-green-400">
                        <ThumbsUp className="w-4 h-4" /><span className="ml-1 text-xs">{item.votes}</span>
                      </Button>
                      {item.status === 'pending' && (
                        <Button variant="ghost" size="sm" onClick={() => handleTriage(item)} disabled={triagingId === item.externalId} className="text-muted-foreground hover:text-purple-400">
                          {triagingId === item.externalId ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                        </Button>
                      )}
                      {item.status === 'triaged' && (
                        <Button variant="ghost" size="sm" onClick={() => updateMut.mutate({ externalId: item.externalId, status: 'accepted' })} className="text-muted-foreground hover:text-green-400">
                          <ArrowUpRight className="w-4 h-4" />
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" onClick={() => deleteMut.mutate({ externalId: item.externalId })} className="text-muted-foreground hover:text-red-400">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  {/* AI Triage Result */}
                  {triage && (
                    <div className="bg-purple-500/5 border border-purple-500/20 rounded-lg p-3 space-y-1">
                      <div className="flex items-center gap-1 text-xs text-purple-400 font-bold"><Brain className="w-3 h-3" />AI Triage</div>
                      <p className="text-xs text-muted-foreground">{triage.rationale}</p>
                      <div className="flex gap-2 text-xs">
                        <span className="text-purple-400">Effort: {triage.effort}</span>
                        <span className="text-cyan-400">Impact: {triage.impact}</span>
                        <span className="text-primary">Rec: {triage.recommendation}</span>
                        {triage.suggestedSprint && <span className="text-green-400">→ {triage.suggestedSprint}</span>}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      <footer className="border-t border-white/5 py-6 mt-8 bg-black/20">
        <div className="container text-center text-sm text-muted-foreground">
          <p>SONA Collective &copy; 2026. Powered by Manus AI (AEGIS-1).</p>
        </div>
      </footer>
    </div>
  );
}
