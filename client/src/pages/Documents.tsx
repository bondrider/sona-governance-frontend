import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Activity, ArrowLeft, Plus, FileText, Archive, Brain, Loader2, ExternalLink, Clock, Filter, Sparkles, Search } from "lucide-react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { toast } from "sonner";

const TYPE_COLORS: Record<string, string> = { specification: 'border-blue-500/30 text-blue-400', analysis: 'border-purple-500/30 text-purple-400', report: 'border-cyan-500/30 text-cyan-400', guide: 'border-green-500/30 text-green-400', architecture: 'border-amber-500/30 text-amber-400', presentation: 'border-pink-500/30 text-pink-400', whitepaper: 'border-red-500/30 text-red-400' };
const STATUS_COLORS: Record<string, string> = { current: 'text-green-400 border-green-500/30', draft: 'text-yellow-400 border-yellow-500/30', archived: 'text-gray-400 border-gray-500/30', superseded: 'text-red-400 border-red-500/30' };

export default function Documents() {
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [showAddForm, setShowAddForm] = useState(false);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newType, setNewType] = useState('analysis');
  const [newUrl, setNewUrl] = useState('');
  const [newVersion, setNewVersion] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const utils = trpc.useUtils();
  const { data: docs = [], isLoading } = trpc.documents.list.useQuery({ status: statusFilter });
  const createMut = trpc.documents.create.useMutation({ onSuccess: () => { utils.documents.list.invalidate(); setShowAddForm(false); resetForm(); toast.success('Document added'); } });
  const updateMut = trpc.documents.update.useMutation({ onSuccess: () => { utils.documents.list.invalidate(); toast.success('Updated'); } });
  const archiveMut = trpc.documents.archive.useMutation({ onSuccess: () => { utils.documents.list.invalidate(); toast.success('Archived'); } });
  const analyzeMut = trpc.documents.aiAnalyze.useMutation({
    onSuccess: (data, variables) => {
      const doc = docs.find(d => d.title === variables.title);
      if (doc) updateMut.mutate({ externalId: doc.externalId, aiSummary: data.summary });
      setAnalyzingId(null);
      toast.success('AI analysis complete');
    },
    onError: () => setAnalyzingId(null),
  });

  const resetForm = () => { setNewTitle(''); setNewDesc(''); setNewType('analysis'); setNewUrl(''); setNewVersion(''); };

  const handleCreate = () => {
    if (!newTitle.trim()) return;
    const id = `DOC-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    createMut.mutate({ externalId: id, title: newTitle, description: newDesc || undefined, documentType: newType, url: newUrl || undefined, versionTag: newVersion || undefined });
  };

  const handleAnalyze = (doc: typeof docs[0]) => {
    setAnalyzingId(doc.externalId);
    analyzeMut.mutate({ title: doc.title, description: doc.description || doc.title, documentType: doc.documentType });
  };

  const filteredDocs = searchQuery ? docs.filter(d => d.title.toLowerCase().includes(searchQuery.toLowerCase()) || d.description?.toLowerCase().includes(searchQuery.toLowerCase())) : docs;
  const currentDocs = filteredDocs.filter(d => d.status === 'current' || d.status === 'draft');
  const archivedDocs = filteredDocs.filter(d => d.status === 'archived' || d.status === 'superseded');
  const statuses = ['current', 'draft', 'archived', 'superseded'];
  const docTypes = ['specification', 'analysis', 'report', 'guide', 'architecture', 'presentation', 'whitepaper'];

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground selection:bg-primary/20">
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/"><Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary"><ArrowLeft className="w-4 h-4 mr-2" />Dashboard</Button></Link>
            <Separator orientation="vertical" className="h-6" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center shadow-[0_0_15px_var(--primary)]"><Activity className="w-5 h-5 text-white" /></div>
              <span className="font-display font-bold text-xl tracking-tight">SONA <span className="text-primary">DOCUMENTS</span></span>
              <Badge variant="outline" className="ml-2 font-mono text-[10px] border-blue-500/30 text-blue-400">Library</Badge>
            </div>
          </div>
          <Button variant="default" size="sm" onClick={() => setShowAddForm(true)}><Plus className="w-4 h-4 mr-2" />Add Document</Button>
        </div>
      </header>

      <main className="flex-1 container py-8 space-y-6">
        {/* Search & Filters */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg pl-10 pr-3 py-2 text-sm text-foreground" placeholder="Search documents..." />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Filter className="w-4 h-4 text-muted-foreground" />
            <Button variant={!statusFilter ? 'default' : 'outline'} size="sm" onClick={() => setStatusFilter(undefined)} className="text-xs">All</Button>
            {statuses.map(s => (
              <Button key={s} variant={statusFilter === s ? 'default' : 'outline'} size="sm" onClick={() => setStatusFilter(s)} className="text-xs capitalize">{s}</Button>
            ))}
          </div>
        </div>

        {/* Add Form */}
        {showAddForm && (
          <div className="glass-panel rounded-xl p-6 space-y-4 border border-primary/20">
            <h3 className="text-lg font-bold text-primary">Add Document</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground uppercase tracking-wider">Title *</label>
                <input value={newTitle} onChange={e => setNewTitle(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground" placeholder="Document title..." />
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground uppercase tracking-wider">Type</label>
                <select value={newType} onChange={e => setNewType(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground">
                  {docTypes.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="text-xs text-muted-foreground uppercase tracking-wider">Description</label>
                <textarea value={newDesc} onChange={e => setNewDesc(e.target.value)} rows={2} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground" placeholder="Brief description..." />
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground uppercase tracking-wider">URL / Link</label>
                <input value={newUrl} onChange={e => setNewUrl(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground" placeholder="https://..." />
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground uppercase tracking-wider">Version Tag</label>
                <input value={newVersion} onChange={e => setNewVersion(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground" placeholder="e.g. v4.0" />
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleCreate} disabled={createMut.isPending || !newTitle.trim()} size="sm">{createMut.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />}Add</Button>
              <Button variant="outline" size="sm" onClick={() => { setShowAddForm(false); resetForm(); }}>Cancel</Button>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : (
          <>
            {/* Current Documents */}
            <div className="space-y-4">
              <h2 className="text-xl font-display font-bold flex items-center gap-2 text-green-400">
                <FileText className="w-5 h-5" />Current Documents
                <Badge variant="outline" className="text-[10px] border-green-500/30 text-green-400">{currentDocs.length}</Badge>
              </h2>
              {currentDocs.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">No current documents. Add your first document above.</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {currentDocs.map(doc => (
                    <div key={doc.id} className="glass-panel rounded-xl p-5 space-y-3 hover:border-primary/10 transition-colors border border-transparent">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-foreground text-sm">{doc.title}</h3>
                            <Badge variant="outline" className={`text-[10px] ${TYPE_COLORS[doc.documentType]}`}>{doc.documentType}</Badge>
                            <Badge variant="outline" className={`text-[10px] ${STATUS_COLORS[doc.status || 'current']}`}>{doc.status}</Badge>
                          </div>
                          {doc.description && <p className="text-xs text-muted-foreground line-clamp-2">{doc.description}</p>}
                          <div className="flex items-center gap-3 text-xs text-muted-foreground">
                            {doc.versionTag && <span className="text-primary">{doc.versionTag}</span>}
                            <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{new Date(doc.createdAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          {doc.url && (
                            <Button variant="ghost" size="sm" asChild className="text-muted-foreground hover:text-primary">
                              <a href={doc.url} target="_blank" rel="noopener noreferrer"><ExternalLink className="w-4 h-4" /></a>
                            </Button>
                          )}
                          <Button variant="ghost" size="sm" onClick={() => handleAnalyze(doc)} disabled={analyzingId === doc.externalId} className="text-muted-foreground hover:text-purple-400">
                            {analyzingId === doc.externalId ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => archiveMut.mutate({ externalId: doc.externalId })} className="text-muted-foreground hover:text-amber-400">
                            <Archive className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                      {doc.aiSummary && (
                        <div className="bg-purple-500/5 border border-purple-500/20 rounded-lg p-3">
                          <div className="flex items-center gap-1 text-xs text-purple-400 font-bold mb-1"><Brain className="w-3 h-3" />AI Summary</div>
                          <p className="text-xs text-muted-foreground">{doc.aiSummary}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Archived Documents */}
            {archivedDocs.length > 0 && (
              <div className="space-y-4">
                <h2 className="text-xl font-display font-bold flex items-center gap-2 text-gray-400">
                  <Archive className="w-5 h-5" />Archived History
                  <Badge variant="outline" className="text-[10px] border-gray-500/30 text-gray-400">{archivedDocs.length}</Badge>
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {archivedDocs.map(doc => (
                    <div key={doc.id} className="glass-panel rounded-lg p-4 opacity-60 hover:opacity-80 transition-opacity">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-bold text-foreground">{doc.title}</h4>
                        <Badge variant="outline" className={`text-[10px] ${TYPE_COLORS[doc.documentType]}`}>{doc.documentType}</Badge>
                        <Badge variant="outline" className="text-[10px] text-gray-400 border-gray-500/30">{doc.status}</Badge>
                      </div>
                      {doc.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{doc.description}</p>}
                      <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                        {doc.supersededBy && <span className="text-amber-400">Superseded by: {doc.supersededBy}</span>}
                        <span>{new Date(doc.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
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
