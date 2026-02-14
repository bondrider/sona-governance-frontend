import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Activity, ArrowLeft, Camera, Copy, Clock, Shield, Zap, Loader2, Plus, Check, Brain, Terminal, Edit2, Trash2 } from "lucide-react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useState, useCallback } from "react";
import { toast } from "sonner";
import { useSprintData } from "@/hooks/useSprintData";

type SnapshotRow = { id: number; snapshotType: string; label: string | null; sprintStates: unknown; healthScore: number | null; notes: string | null; bucketListCount: number | null; documentCount: number | null; createdAt: Date };
type TemplateRow = { id: number; externalId: string; name: string; description: string | null; category: string; template: string; isBuiltIn: number | null; usageCount: number | null; lastUsedAt: Date | null };

export default function ContextKeeper() {
  const { sprints, getTotalMetrics } = useSprintData();
  const metrics = getTotalMetrics();
  const [snapshotLabel, setSnapshotLabel] = useState('');
  const [snapshotNotes, setSnapshotNotes] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [generatingPrompt, setGeneratingPrompt] = useState(false);
  const [generatedPrompt, setGeneratedPrompt] = useState('');
  const [promptType, setPromptType] = useState<'sprint-execution' | 'code-review' | 'architecture' | 'testing' | 'documentation' | 'bug-fix' | 'feature-add' | 'custom'>('sprint-execution');
  const [promptSprintId, setPromptSprintId] = useState('');
  const [promptCustomCtx, setPromptCustomCtx] = useState('');
  const [showAddTemplate, setShowAddTemplate] = useState(false);
  const [newTplName, setNewTplName] = useState('');
  const [newTplCategory, setNewTplCategory] = useState('sprint-execution');
  const [newTplTemplate, setNewTplTemplate] = useState('');

  const utils = trpc.useUtils();
  const { data: snapshots = [], isLoading: snapshotsLoading } = trpc.context.list.useQuery({ limit: 20 }) as { data: SnapshotRow[]; isLoading: boolean };
  const { data: templates = [], isLoading: templatesLoading } = trpc.promptTemplates.list.useQuery({}) as { data: TemplateRow[]; isLoading: boolean };
  const snapshotMut = trpc.context.snapshot.useMutation({ onSuccess: () => { utils.context.list.invalidate(); setSnapshotLabel(''); setSnapshotNotes(''); toast.success('Snapshot saved'); } });
  const generateMut = trpc.context.generatePrompt.useMutation({
    onSuccess: (data: { prompt: string }) => { setGeneratedPrompt(data.prompt); setGeneratingPrompt(false); toast.success('Prompt generated'); },
    onError: () => setGeneratingPrompt(false),
  });
  const createTplMut = trpc.promptTemplates.create.useMutation({ onSuccess: () => { utils.promptTemplates.list.invalidate(); setShowAddTemplate(false); setNewTplName(''); setNewTplTemplate(''); toast.success('Template saved'); } });
  const deleteTplMut = trpc.promptTemplates.delete.useMutation({ onSuccess: () => { utils.promptTemplates.list.invalidate(); toast.success('Template deleted'); } });
  const useTplMut = trpc.promptTemplates.use.useMutation();

  const handleSnapshot = () => {
    const sprintStates = sprints.map(s => ({ id: s.id, name: s.name, status: s.status, progress: s.progress, horizon: s.horizon }));
    snapshotMut.mutate({ snapshotType: 'manual', label: snapshotLabel || `Manual snapshot ${new Date().toISOString().slice(0, 10)}`, sprintStates, healthScore: metrics.overallProgress, notes: snapshotNotes || undefined });
  };

  const handleGeneratePrompt = () => {
    setGeneratingPrompt(true);
    generateMut.mutate({ promptType, targetSprintId: promptSprintId || undefined, customContext: promptCustomCtx || undefined });
  };

  const handleUseTemplate = (tpl: TemplateRow) => {
    useTplMut.mutate({ externalId: tpl.externalId });
    let prompt = tpl.template;
    prompt = prompt.replace(/\{\{totalSprints\}\}/g, String(metrics.totalSprints));
    prompt = prompt.replace(/\{\{totalTasks\}\}/g, String(metrics.totalTasks));
    prompt = prompt.replace(/\{\{overallProgress\}\}/g, String(metrics.overallProgress));
    prompt = prompt.replace(/\{\{activeSprint\}\}/g, sprints.find(s => s.status === 'active')?.name || 'None');
    prompt = prompt.replace(/\{\{activeSprintId\}\}/g, sprints.find(s => s.status === 'active')?.id || 'N/A');
    setGeneratedPrompt(prompt);
    toast.success('Template applied — edit and copy');
  };

  const copyToClipboard = useCallback((text: string, id?: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id || 'prompt');
    toast.success('Copied to clipboard');
    setTimeout(() => setCopiedId(null), 2000);
  }, []);

  const categories = ['sprint-execution', 'code-review', 'architecture', 'testing', 'documentation', 'custom'];
  const promptTypes: Array<{ value: typeof promptType; label: string }> = [
    { value: 'sprint-execution', label: 'Sprint Execution' },
    { value: 'code-review', label: 'Code Review' },
    { value: 'architecture', label: 'Architecture' },
    { value: 'testing', label: 'Testing' },
    { value: 'documentation', label: 'Documentation' },
    { value: 'bug-fix', label: 'Bug Fix' },
    { value: 'feature-add', label: 'Feature Add' },
    { value: 'custom', label: 'Custom' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground selection:bg-primary/20">
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/"><Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary"><ArrowLeft className="w-4 h-4 mr-2" />Dashboard</Button></Link>
            <Separator orientation="vertical" className="h-6" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center shadow-[0_0_15px_var(--primary)]"><Activity className="w-5 h-5 text-white" /></div>
              <span className="font-display font-bold text-xl tracking-tight">SONA <span className="text-primary">CONTEXT KEEPER</span></span>
              <Badge variant="outline" className="ml-2 font-mono text-[10px] border-amber-500/30 text-amber-400">Anti-Drift</Badge>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 container py-8 space-y-6">
        <Tabs defaultValue="prompt-gen" className="w-full">
          <TabsList className="glass-panel w-full md:w-auto">
            <TabsTrigger value="prompt-gen" className="gap-1.5"><Terminal className="w-4 h-4" />Prompt Generator</TabsTrigger>
            <TabsTrigger value="snapshots" className="gap-1.5"><Camera className="w-4 h-4" />Snapshots</TabsTrigger>
            <TabsTrigger value="templates" className="gap-1.5"><Edit2 className="w-4 h-4" />Templates</TabsTrigger>
          </TabsList>

          {/* PROMPT GENERATOR */}
          <TabsContent value="prompt-gen" className="mt-6 space-y-6">
            <div className="glass-panel rounded-xl p-6 space-y-4 border border-primary/20">
              <h3 className="text-lg font-bold text-primary flex items-center gap-2"><Terminal className="w-5 h-5" />Generate Manus Prompt</h3>
              <p className="text-sm text-muted-foreground">Generate a contextual prompt you can copy and paste into Manus to ensure development stays aligned with the SSOT roadmap, objectives, and current sprint focus.</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="text-xs text-muted-foreground uppercase tracking-wider">Prompt Type</label>
                  <select value={promptType} onChange={e => setPromptType(e.target.value as typeof promptType)} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground">
                    {promptTypes.map(pt => <option key={pt.value} value={pt.value}>{pt.label}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs text-muted-foreground uppercase tracking-wider">Target Sprint (optional)</label>
                  <select value={promptSprintId} onChange={e => setPromptSprintId(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground">
                    <option value="">Auto-detect</option>
                    {sprints.map(s => <option key={s.id} value={s.id}>{s.id} — {s.name}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs text-muted-foreground uppercase tracking-wider">Additional Context</label>
                  <input value={promptCustomCtx} onChange={e => setPromptCustomCtx(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground" placeholder="e.g. Focus on NexusAgent refactoring..." />
                </div>
              </div>
              <Button onClick={handleGeneratePrompt} disabled={generatingPrompt} size="sm">
                {generatingPrompt ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Brain className="w-4 h-4 mr-2" />}
                Generate Prompt
              </Button>
            </div>

            {/* Generated Prompt */}
            {generatedPrompt && (
              <div className="glass-panel rounded-xl p-6 space-y-3 border border-green-500/20">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-green-400 flex items-center gap-2"><Zap className="w-4 h-4" />Generated Prompt</h3>
                  <Button variant="outline" size="sm" onClick={() => copyToClipboard(generatedPrompt)} className="border-green-500/30 text-green-400 hover:bg-green-500/10">
                    {copiedId === 'prompt' ? <Check className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
                    {copiedId === 'prompt' ? 'Copied!' : 'Copy to Clipboard'}
                  </Button>
                </div>
                <textarea value={generatedPrompt} onChange={e => setGeneratedPrompt(e.target.value)} rows={12} className="w-full bg-black/30 border border-white/10 rounded-lg px-4 py-3 text-sm text-foreground font-mono leading-relaxed" />
                <p className="text-xs text-muted-foreground">Edit the prompt above if needed, then copy and paste it into a new Manus dialogue to continue development aligned with the roadmap.</p>
              </div>
            )}

            {/* Quick Templates */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider">Quick Templates</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {templates.filter((t: TemplateRow) => t.isBuiltIn).map((tpl: TemplateRow) => (
                  <div key={tpl.id} className="glass-panel rounded-lg p-4 cursor-pointer hover:border-primary/20 transition-colors border border-transparent" onClick={() => handleUseTemplate(tpl)}>
                    <div className="flex items-center gap-2 mb-1">
                      <Terminal className="w-4 h-4 text-primary" />
                      <span className="text-sm font-bold text-foreground">{tpl.name}</span>
                    </div>
                    {tpl.description && <p className="text-xs text-muted-foreground line-clamp-2">{tpl.description}</p>}
                    <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                      <Badge variant="outline" className="text-[10px]">{tpl.category}</Badge>
                      <span>Used {tpl.usageCount || 0}x</span>
                    </div>
                  </div>
                ))}
                {templates.filter((t: TemplateRow) => !t.isBuiltIn).map((tpl: TemplateRow) => (
                  <div key={tpl.id} className="glass-panel rounded-lg p-4 cursor-pointer hover:border-primary/20 transition-colors border border-transparent" onClick={() => handleUseTemplate(tpl)}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 mb-1">
                        <Edit2 className="w-4 h-4 text-cyan-400" />
                        <span className="text-sm font-bold text-foreground">{tpl.name}</span>
                      </div>
                      <Button variant="ghost" size="sm" onClick={e => { e.stopPropagation(); deleteTplMut.mutate({ externalId: tpl.externalId }); }} className="text-muted-foreground hover:text-red-400 h-6 w-6 p-0">
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                    {tpl.description && <p className="text-xs text-muted-foreground line-clamp-2">{tpl.description}</p>}
                    <Badge variant="outline" className="text-[10px] mt-2">{tpl.category}</Badge>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>

          {/* SNAPSHOTS */}
          <TabsContent value="snapshots" className="mt-6 space-y-6">
            <div className="glass-panel rounded-xl p-6 space-y-4 border border-primary/20">
              <h3 className="text-lg font-bold text-primary flex items-center gap-2"><Camera className="w-5 h-5" />Take Snapshot</h3>
              <p className="text-sm text-muted-foreground">Capture the current state of all sprints and metrics. Use before and after development sessions to detect drift.</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs text-muted-foreground uppercase tracking-wider">Label</label>
                  <input value={snapshotLabel} onChange={e => setSnapshotLabel(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground" placeholder="e.g. Pre-session S1 work..." />
                </div>
                <div className="space-y-2">
                  <label className="text-xs text-muted-foreground uppercase tracking-wider">Notes</label>
                  <input value={snapshotNotes} onChange={e => setSnapshotNotes(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground" placeholder="Optional notes..." />
                </div>
              </div>
              <div className="flex items-center gap-4">
                <Button onClick={handleSnapshot} disabled={snapshotMut.isPending} size="sm">
                  {snapshotMut.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Camera className="w-4 h-4 mr-2" />}
                  Save Snapshot
                </Button>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Shield className="w-4 h-4 text-green-400" />
                  <span>Current: {metrics.totalSprints} sprints, {metrics.totalTasks} tasks, {metrics.overallProgress}% progress</span>
                </div>
              </div>
            </div>

            {/* Snapshot History */}
            {snapshotsLoading ? (
              <div className="flex items-center justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
            ) : snapshots.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Camera className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No snapshots yet. Take your first snapshot above.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {snapshots.map((snap: SnapshotRow, i: number) => {
                  const sprintStates = (snap.sprintStates as Array<{ id: string; status: string; progress: number }>) || [];
                  const prevSnap = snapshots[i + 1];
                  const prevHealth = prevSnap?.healthScore || 0;
                  const healthDelta = (snap.healthScore || 0) - prevHealth;
                  return (
                    <div key={snap.id} className="glass-panel rounded-xl p-5 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-muted-foreground" />
                          <span className="font-bold text-foreground">{snap.label || snap.snapshotType}</span>
                          <Badge variant="outline" className="text-[10px]">{snap.snapshotType}</Badge>
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-muted-foreground">{new Date(snap.createdAt).toLocaleString()}</span>
                          {snap.healthScore !== null && (
                            <span className={`font-mono font-bold ${(snap.healthScore || 0) > 50 ? 'text-green-400' : 'text-amber-400'}`}>{snap.healthScore}%</span>
                          )}
                          {i > 0 && healthDelta !== 0 && (
                            <span className={healthDelta > 0 ? 'text-green-400' : 'text-red-400'}>{healthDelta > 0 ? '+' : ''}{healthDelta}%</span>
                          )}
                        </div>
                      </div>
                      {snap.notes && <p className="text-xs text-muted-foreground">{snap.notes}</p>}
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span>{sprintStates.length} sprints tracked</span>
                        <span>{snap.bucketListCount || 0} bucket items</span>
                        <span>{snap.documentCount || 0} documents</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* TEMPLATES */}
          <TabsContent value="templates" className="mt-6 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-foreground">Prompt Templates</h3>
              <Button variant="default" size="sm" onClick={() => setShowAddTemplate(true)}><Plus className="w-4 h-4 mr-2" />New Template</Button>
            </div>

            {showAddTemplate && (
              <div className="glass-panel rounded-xl p-6 space-y-4 border border-primary/20">
                <h3 className="text-lg font-bold text-primary">Create Template</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs text-muted-foreground uppercase tracking-wider">Name *</label>
                    <input value={newTplName} onChange={e => setNewTplName(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground" placeholder="Template name..." />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs text-muted-foreground uppercase tracking-wider">Category</label>
                    <select value={newTplCategory} onChange={e => setNewTplCategory(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground">
                      {categories.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-xs text-muted-foreground uppercase tracking-wider">Template (use {"{{placeholders}}"} for dynamic values)</label>
                    <textarea value={newTplTemplate} onChange={e => setNewTplTemplate(e.target.value)} rows={8} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground font-mono" placeholder={"Available placeholders: {{totalSprints}}, {{totalTasks}}, {{overallProgress}}, {{activeSprint}}, {{activeSprintId}}"} />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button onClick={() => { if (!newTplName.trim() || !newTplTemplate.trim()) return; const id = `TPL-${Date.now()}`; createTplMut.mutate({ externalId: id, name: newTplName, category: newTplCategory, template: newTplTemplate }); }} disabled={createTplMut.isPending} size="sm"><Plus className="w-4 h-4 mr-2" />Create</Button>
                  <Button variant="outline" size="sm" onClick={() => setShowAddTemplate(false)}>Cancel</Button>
                </div>
              </div>
            )}

            {templatesLoading ? (
              <div className="flex items-center justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
            ) : (
              <div className="space-y-3">
                {templates.map((tpl: TemplateRow) => (
                  <div key={tpl.id} className="glass-panel rounded-xl p-5 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Terminal className="w-4 h-4 text-primary" />
                        <span className="font-bold text-foreground">{tpl.name}</span>
                        <Badge variant="outline" className="text-[10px]">{tpl.category}</Badge>
                        {tpl.isBuiltIn ? <Badge variant="outline" className="text-[10px] border-amber-500/30 text-amber-400">Built-in</Badge> : null}
                      </div>
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="sm" onClick={() => handleUseTemplate(tpl)} className="text-muted-foreground hover:text-green-400"><Zap className="w-4 h-4" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => copyToClipboard(tpl.template, tpl.externalId)} className="text-muted-foreground hover:text-primary">
                          {copiedId === tpl.externalId ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        </Button>
                        {!tpl.isBuiltIn && (
                          <Button variant="ghost" size="sm" onClick={() => deleteTplMut.mutate({ externalId: tpl.externalId })} className="text-muted-foreground hover:text-red-400"><Trash2 className="w-4 h-4" /></Button>
                        )}
                      </div>
                    </div>
                    {tpl.description && <p className="text-xs text-muted-foreground">{tpl.description}</p>}
                    <pre className="text-xs text-muted-foreground bg-black/20 rounded-lg p-3 overflow-x-auto max-h-32 font-mono">{tpl.template.slice(0, 300)}{tpl.template.length > 300 ? '...' : ''}</pre>
                    <div className="text-xs text-muted-foreground">Used {tpl.usageCount || 0} times {tpl.lastUsedAt ? `· Last: ${new Date(tpl.lastUsedAt).toLocaleDateString()}` : ''}</div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>

      <footer className="border-t border-white/5 py-6 mt-8 bg-black/20">
        <div className="container text-center text-sm text-muted-foreground">
          <p>SONA Collective &copy; 2026. Powered by Manus AI (AEGIS-1).</p>
        </div>
      </footer>
    </div>
  );
}
