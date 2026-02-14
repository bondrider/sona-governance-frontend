import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Activity, ArrowLeft, Plus, GitBranch, GitCompare, Target, ArrowRight, Loader2, Edit2, Save, X, ChevronDown, ChevronUp } from "lucide-react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { toast } from "sonner";
import { useSprintData } from "@/hooks/useSprintData";

const STATUS_COLORS: Record<string, string> = { planned: 'text-blue-400 border-blue-500/30', active: 'text-green-400 border-green-500/30', released: 'text-purple-400 border-purple-500/30', deprecated: 'text-gray-400 border-gray-500/30' };

export default function Versions() {
  const { sprints } = useSprintData();
  const [showAddForm, setShowAddForm] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newCodename, setNewCodename] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newSprints, setNewSprints] = useState('');
  const [newObjectives, setNewObjectives] = useState('');
  const [newFeatures, setNewFeatures] = useState('');
  const [newDeps, setNewDeps] = useState('');
  const [editObjectives, setEditObjectives] = useState('');
  const [editFeatures, setEditFeatures] = useState('');
  const [editSprints, setEditSprints] = useState('');

  const utils = trpc.useUtils();
  const { data: versions = [], isLoading } = trpc.versions.list.useQuery();
  const createMut = trpc.versions.create.useMutation({ onSuccess: () => { utils.versions.list.invalidate(); setShowAddForm(false); resetForm(); toast.success('Version created'); } });
  const updateMut = trpc.versions.update.useMutation({ onSuccess: () => { utils.versions.list.invalidate(); setEditingId(null); toast.success('Version updated'); } });

  const resetForm = () => { setNewName(''); setNewCodename(''); setNewDesc(''); setNewSprints(''); setNewObjectives(''); setNewFeatures(''); setNewDeps(''); };

  const handleCreate = () => {
    if (!newName.trim()) return;
    const tag = `v${newName.replace(/[^0-9.]/g, '') || Date.now()}`;
    createMut.mutate({
      versionTag: tag, name: newName, description: newDesc || undefined,
      sprintIds: newSprints ? newSprints.split(',').map(s => s.trim()) : [],
      features: newFeatures ? newFeatures.split('\n').filter(Boolean) : [],
      dependencies: newDeps ? newDeps.split(',').map(s => s.trim()) : [],
    });
  };

  const startEdit = (v: typeof versions[0]) => {
    setEditingId(v.versionTag);
    const feat = v.features as string[] | null;
    const sp = v.sprintIds as string[] | null;
    setEditObjectives(''); // objectives are managed separately via the Objectives page
    setEditFeatures(feat?.join('\n') || '');
    setEditSprints(sp?.join(', ') || '');
  };

  const saveEdit = (v: typeof versions[0]) => {
    updateMut.mutate({
      versionTag: v.versionTag,
      features: editFeatures ? editFeatures.split('\n').filter(Boolean) : [],
      sprintIds: editSprints ? editSprints.split(',').map(s => s.trim()) : [],
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground selection:bg-primary/20">
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/"><Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary"><ArrowLeft className="w-4 h-4 mr-2" />Dashboard</Button></Link>
            <Separator orientation="vertical" className="h-6" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center shadow-[0_0_15px_var(--primary)]"><Activity className="w-5 h-5 text-white" /></div>
              <span className="font-display font-bold text-xl tracking-tight">SONA <span className="text-primary">VERSIONS</span></span>
              <Badge variant="outline" className="ml-2 font-mono text-[10px] border-green-500/30 text-green-400">Release Management</Badge>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/versions/compare"><Button variant="outline" size="sm" className="border-amber-500/30 text-amber-400 hover:bg-amber-500/10"><GitCompare className="w-4 h-4 mr-2" />Compare</Button></Link>
            <Button variant="default" size="sm" onClick={() => setShowAddForm(true)}><Plus className="w-4 h-4 mr-2" />New Version</Button>
          </div>
        </div>
      </header>

      <main className="flex-1 container py-8 space-y-6">
        {/* Version Dependency Flow */}
        {versions.length > 1 && (
          <div className="glass-panel rounded-xl p-4">
            <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-3">Version Flow</h3>
            <div className="flex items-center gap-2 flex-wrap">
              {versions.map((v, i) => (
                <div key={v.id} className="flex items-center gap-2">
                  <div className={`px-3 py-1.5 rounded-lg border text-sm font-mono ${STATUS_COLORS[v.status || 'planned']}`}>
                    {v.name}
                  </div>
                  {i < versions.length - 1 && <ArrowRight className="w-4 h-4 text-muted-foreground" />}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Add Form */}
        {showAddForm && (
          <div className="glass-panel rounded-xl p-6 space-y-4 border border-primary/20">
            <h3 className="text-lg font-bold text-primary">New Version</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground uppercase tracking-wider">Version Name *</label>
                <input value={newName} onChange={e => setNewName(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground" placeholder="e.g. v4.0" />
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground uppercase tracking-wider">Codename</label>
                <input value={newCodename} onChange={e => setNewCodename(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground" placeholder="e.g. Phoenix" />
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="text-xs text-muted-foreground uppercase tracking-wider">Description</label>
                <textarea value={newDesc} onChange={e => setNewDesc(e.target.value)} rows={2} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground" placeholder="Version description..." />
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground uppercase tracking-wider">Sprint IDs (comma separated)</label>
                <input value={newSprints} onChange={e => setNewSprints(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground" placeholder="S1, S2, S3" />
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground uppercase tracking-wider">Dependencies (version IDs, comma separated)</label>
                <input value={newDeps} onChange={e => setNewDeps(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground" placeholder="v3.0" />
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="text-xs text-muted-foreground uppercase tracking-wider">Objectives (one per line)</label>
                <textarea value={newObjectives} onChange={e => setNewObjectives(e.target.value)} rows={3} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground" placeholder="Objective 1&#10;Objective 2" />
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="text-xs text-muted-foreground uppercase tracking-wider">Features (one per line)</label>
                <textarea value={newFeatures} onChange={e => setNewFeatures(e.target.value)} rows={3} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground" placeholder="Feature 1&#10;Feature 2" />
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleCreate} disabled={createMut.isPending || !newName.trim()} size="sm">{createMut.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />}Create</Button>
              <Button variant="outline" size="sm" onClick={() => { setShowAddForm(false); resetForm(); }}>Cancel</Button>
            </div>
          </div>
        )}

        {/* Version Cards */}
        {isLoading ? (
          <div className="flex items-center justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : versions.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <GitBranch className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg">No versions defined yet.</p>
            <p className="text-sm mt-2">Create your first version to start organizing objectives and features.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {versions.map(v => {
              // Objectives are managed via the Objectives & Gap Analysis page, linked by versionId
              const features = (v.features as string[]) || [];
              const sprintIds = (v.sprintIds as string[]) || [];
              const deps = (v.dependencies as string[]) || [];
              const isExpanded = expandedId === v.versionTag;
              const isEditing = editingId === v.versionTag;
              const linkedSprints = sprints.filter(s => sprintIds.includes(s.id));
              const totalTasks = linkedSprints.reduce((sum, s) => sum + s.tasks.length, 0);
              const completedTasks = linkedSprints.reduce((sum, s) => sum + s.tasks.filter(t => t.status === 'completed').length, 0);
              const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

              return (
                <div key={v.id} className="glass-panel rounded-xl border border-transparent hover:border-primary/10 transition-colors">
                  <div className="p-5 flex items-start justify-between gap-4 cursor-pointer" onClick={() => setExpandedId(isExpanded ? null : v.versionTag)}>
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-lg text-foreground">{v.name}</h3>
                        
                        <Badge variant="outline" className={`text-[10px] ${STATUS_COLORS[v.status || 'planned']}`}>{v.status}</Badge>
                      </div>
                      {v.description && <p className="text-sm text-muted-foreground">{v.description}</p>}
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span>{sprintIds.length} sprints</span>

                        <span>{features.length} features</span>
                        <span>{progress}% complete</span>
                        {deps.length > 0 && <span className="text-amber-400">depends on: {deps.join(', ')}</span>}
                      </div>
                      {/* Progress bar */}
                      <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-primary to-purple-500 rounded-full transition-all" style={{ width: `${progress}%` }} />
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="sm" onClick={e => { e.stopPropagation(); isEditing ? saveEdit(v) : startEdit(v); }} className="text-muted-foreground hover:text-primary">
                        {isEditing ? <Save className="w-4 h-4" /> : <Edit2 className="w-4 h-4" />}
                      </Button>
                      {isExpanded ? <ChevronUp className="w-5 h-5 text-muted-foreground" /> : <ChevronDown className="w-5 h-5 text-muted-foreground" />}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="px-5 pb-5 space-y-4 border-t border-white/5 pt-4">
                      {isEditing ? (
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <label className="text-xs text-muted-foreground uppercase tracking-wider">Objectives (one per line)</label>
                            <textarea value={editObjectives} onChange={e => setEditObjectives(e.target.value)} rows={4} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground" />
                          </div>
                          <div className="space-y-2">
                            <label className="text-xs text-muted-foreground uppercase tracking-wider">Features (one per line)</label>
                            <textarea value={editFeatures} onChange={e => setEditFeatures(e.target.value)} rows={4} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground" />
                          </div>
                          <div className="space-y-2">
                            <label className="text-xs text-muted-foreground uppercase tracking-wider">Sprint IDs (comma separated)</label>
                            <input value={editSprints} onChange={e => setEditSprints(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground" />
                          </div>
                          <div className="flex gap-2">
                            <Button size="sm" onClick={() => saveEdit(v)} disabled={updateMut.isPending}><Save className="w-4 h-4 mr-2" />Save</Button>
                            <Button variant="outline" size="sm" onClick={() => setEditingId(null)}><X className="w-4 h-4 mr-2" />Cancel</Button>
                          </div>
                        </div>
                      ) : (
                        <>
                          {/* Objectives are managed via the Objectives & Gap Analysis page */}
                          {/* Features */}
                          {features.length > 0 && (
                            <div className="space-y-2">
                              <h4 className="text-sm font-bold text-cyan-400">Features</h4>
                              <div className="flex flex-wrap gap-2">
                                {features.map((f, i) => <Badge key={i} variant="outline" className="text-xs border-cyan-500/30 text-cyan-400">{f}</Badge>)}
                              </div>
                            </div>
                          )}
                          {/* Linked Sprints */}
                          {linkedSprints.length > 0 && (
                            <div className="space-y-2">
                              <h4 className="text-sm font-bold text-amber-400">Linked Sprints</h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                {linkedSprints.map(s => (
                                  <Link key={s.id} href={`/sprint/${s.id}`}>
                                    <div className="bg-white/5 rounded-lg p-3 hover:bg-white/10 transition-colors cursor-pointer">
                                      <div className="flex items-center justify-between">
                                        <span className="text-sm font-mono text-primary">{s.id}</span>
                                        <Badge variant="outline" className="text-[10px]">{s.status}</Badge>
                                      </div>
                                      <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{s.name}</p>
                                    </div>
                                  </Link>
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      )}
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
