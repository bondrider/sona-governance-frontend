import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Activity, ArrowLeft, Plus, FileText, Archive, Brain, Loader2, ExternalLink, Clock, Filter, Sparkles, Search, Eye, Download, FileDown } from "lucide-react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { toast } from "sonner";

const TYPE_COLORS: Record<string, string> = { specification: 'border-blue-500/30 text-blue-400', analysis: 'border-purple-500/30 text-purple-400', report: 'border-cyan-500/30 text-cyan-400', guide: 'border-green-500/30 text-green-400', architecture: 'border-amber-500/30 text-amber-400', presentation: 'border-pink-500/30 text-pink-400', whitepaper: 'border-red-500/30 text-red-400' };
const STATUS_COLORS: Record<string, string> = { current: 'text-green-400 border-green-500/30', draft: 'text-yellow-400 border-yellow-500/30', archived: 'text-gray-400 border-gray-500/30', superseded: 'text-red-400 border-red-500/30' };

const TYPE_DESCRIPTIONS: Record<string, string> = {
  specification: 'Technical specification defining how a system component should be built',
  analysis: 'Strategic or technical analysis examining a specific aspect of the project',
  report: 'Status or progress report summarizing findings and recommendations',
  guide: 'Step-by-step guide for implementing or using a feature',
  architecture: 'System architecture document describing component relationships',
  presentation: 'Slide deck or presentation for stakeholders',
  whitepaper: 'In-depth research paper on a specific technology or approach',
};

const STATUS_DESCRIPTIONS: Record<string, string> = {
  current: 'This document is the active, authoritative version currently in use',
  draft: 'This document is still being written and has not been finalized',
  archived: 'This document has been archived and is kept for historical reference only',
  superseded: 'This document has been replaced by a newer version',
};

export default function Documents() {
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [showAddForm, setShowAddForm] = useState(false);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [generatingPdfId, setGeneratingPdfId] = useState<string | null>(null);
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

  // Helper: force-download a file from a URL or content string
  const triggerDownload = (content: string, filename: string, mimeType = 'text/markdown') => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // PDF generation mutation using the reports endpoint
  const generatePdfMut = trpc.reports.generate.useMutation({
    onSuccess: (data) => {
      setGeneratingPdfId(null);
      if (data.markdownContent) {
        // Force download as .md file
        const filename = `report_${Date.now()}.md`;
        triggerDownload(data.markdownContent, filename);
        toast.success('Report downloaded');
      } else if (data.pdfUrl) {
        // Fallback: fetch from S3 and force download
        fetch(data.pdfUrl)
          .then(res => res.text())
          .then(text => {
            const filename = data.pdfUrl!.split('/').pop() || `report_${Date.now()}.md`;
            triggerDownload(text, filename);
            toast.success('Report downloaded');
          })
          .catch(() => toast.error('Download failed'));
      }
    },
    onError: () => {
      setGeneratingPdfId(null);
      toast.error('Failed to generate report');
    },
  });

  // ST2-T9: Rich document content generation mutation
  const generateContentMut = trpc.documents.generateContent.useMutation({
    onSuccess: (data) => {
      setGeneratingPdfId(null);
      if (data.content) {
        const doc = docs.find(d => d.externalId === generatingPdfId);
        const title = doc?.title || 'document';
        const filename = `${title.replace(/[^a-zA-Z0-9_\-\s]/g, '').replace(/\s+/g, '_').slice(0, 60)}.md`;
        triggerDownload(data.content, filename);
        utils.documents.list.invalidate();
        toast.success(data.cached ? 'Document downloaded (cached)' : 'Document generated and downloaded');
      }
    },
    onError: (error) => {
      setGeneratingPdfId(null);
      toast.error(`Generation failed: ${error.message}`);
    },
  });

  const handleOpenPdf = (doc: typeof docs[0]) => {
    if (doc.url) {
      window.open(doc.url, '_blank');
    } else {
      toast.info('No external URL available. Use Download to generate a full document.');
    }
  };

  const handleDownloadPdf = (doc: typeof docs[0]) => {
    // If the document has rich generated content, download it directly
    if (doc.content && doc.content.length > 500) {
      const filename = `${doc.title.replace(/[^a-zA-Z0-9_\-\s]/g, '').replace(/\s+/g, '_').slice(0, 60)}.md`;
      triggerDownload(doc.content, filename);
      toast.success('Document downloaded');
      return;
    }

    // Generate rich content via LLM (ST2-T9)
    setGeneratingPdfId(doc.externalId);
    generateContentMut.mutate({ externalId: doc.externalId });
  };

  const handleRegenerateContent = (doc: typeof docs[0]) => {
    setGeneratingPdfId(doc.externalId);
    generateContentMut.mutate({ externalId: doc.externalId, regenerate: true });
  };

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
    <>
      <PageHeader title="DOCUMENTS" />

      <main className="flex-1 container py-8 space-y-6">
        {/* Search & Filters */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg pl-10 pr-3 py-2 text-sm text-foreground" placeholder="Search documents by title or description..." />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Tooltip>
              <TooltipTrigger><Filter className="w-4 h-4 text-muted-foreground" /></TooltipTrigger>
              <TooltipContent><p className="text-xs">Filter documents by their current lifecycle status</p></TooltipContent>
            </Tooltip>
            <Button variant={!statusFilter ? 'default' : 'outline'} size="sm" onClick={() => setStatusFilter(undefined)} className="text-xs">All</Button>
            {statuses.map(s => (
              <Tooltip key={s}>
                <TooltipTrigger asChild>
                  <Button variant={statusFilter === s ? 'default' : 'outline'} size="sm" onClick={() => setStatusFilter(s)} className="text-xs capitalize">{s}</Button>
                </TooltipTrigger>
                <TooltipContent><p className="text-xs">{STATUS_DESCRIPTIONS[s]}</p></TooltipContent>
              </Tooltip>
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
                <Tooltip>
                  <TooltipTrigger asChild>
                    <label className="text-xs text-muted-foreground uppercase tracking-wider cursor-help">Type</label>
                  </TooltipTrigger>
                  <TooltipContent><p className="text-xs">Choose the category that best describes this document's purpose</p></TooltipContent>
                </Tooltip>
                <select value={newType} onChange={e => setNewType(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground">
                  {docTypes.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="text-xs text-muted-foreground uppercase tracking-wider">Description</label>
                <textarea value={newDesc} onChange={e => setNewDesc(e.target.value)} rows={2} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground" placeholder="Brief description of the document's content and purpose..." />
              </div>
              <div className="space-y-2">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <label className="text-xs text-muted-foreground uppercase tracking-wider cursor-help">URL / Link</label>
                  </TooltipTrigger>
                  <TooltipContent><p className="text-xs">External link to the document (Google Docs, GitHub, Notion, etc.)</p></TooltipContent>
                </Tooltip>
                <input value={newUrl} onChange={e => setNewUrl(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground" placeholder="https://..." />
              </div>
              <div className="space-y-2">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <label className="text-xs text-muted-foreground uppercase tracking-wider cursor-help">Version Tag</label>
                  </TooltipTrigger>
                  <TooltipContent><p className="text-xs">The project version this document belongs to (e.g., v2.0-collective)</p></TooltipContent>
                </Tooltip>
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
                            <Tooltip>
                              <TooltipTrigger>
                                <Badge variant="outline" className={`text-[10px] ${TYPE_COLORS[doc.documentType]}`}>{doc.documentType}</Badge>
                              </TooltipTrigger>
                              <TooltipContent><p className="text-xs">{TYPE_DESCRIPTIONS[doc.documentType] || doc.documentType}</p></TooltipContent>
                            </Tooltip>
                            <Tooltip>
                              <TooltipTrigger>
                                <Badge variant="outline" className={`text-[10px] ${STATUS_COLORS[doc.status || 'current']}`}>{doc.status}</Badge>
                              </TooltipTrigger>
                              <TooltipContent><p className="text-xs">{STATUS_DESCRIPTIONS[doc.status || 'current']}</p></TooltipContent>
                            </Tooltip>
                          </div>
                          {doc.description && <p className="text-xs text-muted-foreground line-clamp-2">{doc.description}</p>}
                          <div className="flex items-center gap-3 text-xs text-muted-foreground">
                            {doc.versionTag && <span className="text-primary">{doc.versionTag}</span>}
                            <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{new Date(doc.createdAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-0.5">
                          {/* Open Document */}
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button variant="ghost" size="sm" onClick={() => handleOpenPdf(doc)} className="text-muted-foreground hover:text-primary">
                                <Eye className="w-4 h-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent><p className="text-xs">Open this document in a new tab to read its full content</p></TooltipContent>
                          </Tooltip>

                          {/* Download Rich Document */}
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button variant="ghost" size="sm" onClick={() => handleDownloadPdf(doc)} disabled={generatingPdfId === doc.externalId} className="text-muted-foreground hover:text-cyan-400">
                                {generatingPdfId === doc.externalId ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent><p className="text-xs">{doc.content ? 'Download full document (cached)' : 'Generate and download a rich document with Mermaid diagrams, tables, and analysis'}</p></TooltipContent>
                          </Tooltip>

                          {/* Regenerate Content */}
                          {doc.content && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button variant="ghost" size="sm" onClick={() => handleRegenerateContent(doc)} disabled={generatingPdfId === doc.externalId} className="text-muted-foreground hover:text-emerald-400">
                                  {generatingPdfId === doc.externalId ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent><p className="text-xs">Regenerate document content with latest project context</p></TooltipContent>
                            </Tooltip>
                          )}

                          {/* External Link */}
                          {doc.url && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button variant="ghost" size="sm" asChild className="text-muted-foreground hover:text-primary">
                                  <a href={doc.url} target="_blank" rel="noopener noreferrer"><ExternalLink className="w-4 h-4" /></a>
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent><p className="text-xs">Open the original external link for this document</p></TooltipContent>
                            </Tooltip>
                          )}

                          {/* AI Analyze */}
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button variant="ghost" size="sm" onClick={() => handleAnalyze(doc)} disabled={analyzingId === doc.externalId} className="text-muted-foreground hover:text-purple-400">
                                {analyzingId === doc.externalId ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent><p className="text-xs">Ask AEGIS-1 to generate an intelligent summary of this document's content and relevance</p></TooltipContent>
                          </Tooltip>

                          {/* Archive */}
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button variant="ghost" size="sm" onClick={() => archiveMut.mutate({ externalId: doc.externalId })} className="text-muted-foreground hover:text-amber-400">
                                <Archive className="w-4 h-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent><p className="text-xs">Move this document to the archive — it will be kept for reference but marked as no longer active</p></TooltipContent>
                          </Tooltip>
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
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 flex-wrap flex-1">
                          <h4 className="text-sm font-bold text-foreground">{doc.title}</h4>
                          <Tooltip>
                            <TooltipTrigger>
                              <Badge variant="outline" className={`text-[10px] ${TYPE_COLORS[doc.documentType]}`}>{doc.documentType}</Badge>
                            </TooltipTrigger>
                            <TooltipContent><p className="text-xs">{TYPE_DESCRIPTIONS[doc.documentType]}</p></TooltipContent>
                          </Tooltip>
                          <Tooltip>
                            <TooltipTrigger>
                              <Badge variant="outline" className="text-[10px] text-gray-400 border-gray-500/30">{doc.status}</Badge>
                            </TooltipTrigger>
                            <TooltipContent><p className="text-xs">{STATUS_DESCRIPTIONS[doc.status || 'archived']}</p></TooltipContent>
                          </Tooltip>
                        </div>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button variant="ghost" size="sm" onClick={() => handleDownloadPdf(doc)} disabled={generatingPdfId === doc.externalId} className="text-muted-foreground hover:text-cyan-400">
                              {generatingPdfId === doc.externalId ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent><p className="text-xs">Download a PDF summary of this archived document</p></TooltipContent>
                        </Tooltip>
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
    </>
  );
}
