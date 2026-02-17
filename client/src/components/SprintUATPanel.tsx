import { useState, useCallback, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  CheckCircle2, XCircle, AlertTriangle, Clock, Upload, Paperclip,
  Sparkles, Brain, Loader2, ChevronDown, ChevronUp, Copy, Plus,
  Trash2, ClipboardPaste, FileText, Image as ImageIcon, File,
} from "lucide-react";
import { toast } from "sonner";

interface SprintUATPanelProps {
  sprintId: string;
}

const verdictConfig = {
  passed: { icon: CheckCircle2, color: "text-green-400", bg: "bg-green-500/10 border-green-500/30", label: "Passed" },
  failed: { icon: XCircle, color: "text-red-400", bg: "bg-red-500/10 border-red-500/30", label: "Failed" },
  partial: { icon: AlertTriangle, color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/30", label: "Partial" },
  blocked: { icon: Clock, color: "text-slate-400", bg: "bg-slate-500/10 border-slate-500/30", label: "Blocked" },
};

const priorityConfig = {
  critical: { className: "bg-red-500/20 text-red-400 border-red-500/40" },
  high: { className: "bg-orange-500/20 text-orange-400 border-orange-500/40" },
  medium: { className: "bg-yellow-500/20 text-yellow-400 border-yellow-500/40" },
  low: { className: "bg-slate-500/20 text-slate-400 border-slate-500/40" },
};

const statusConfig = {
  pending: { icon: Clock, color: "text-muted-foreground", label: "Pending" },
  passed: { icon: CheckCircle2, color: "text-green-400", label: "Passed" },
  failed: { icon: XCircle, color: "text-red-400", label: "Failed" },
  blocked: { icon: Clock, color: "text-slate-400", label: "Blocked" },
};

function FileIcon({ mimeType }: { mimeType: string }) {
  if (mimeType.startsWith("image/")) return <ImageIcon className="w-4 h-4" />;
  if (mimeType.includes("pdf") || mimeType.includes("text")) return <FileText className="w-4 h-4" />;
  return <File className="w-4 h-4" />;
}

export function SprintUATPanel({ sprintId }: SprintUATPanelProps) {
  const utils = trpc.useUtils();
  const [expandedUat, setExpandedUat] = useState<number | null>(null);
  const [submissionForm, setSubmissionForm] = useState<{
    uatId: number;
    verdict: string;
    feedback: string;
    pastedContent: string;
    attachments: { url: string; filename: string; mimeType: string }[];
  } | null>(null);
  const [aiResult, setAiResult] = useState<Record<number, any>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Queries
  const defsQuery = trpc.uat.definitions.useQuery({ sprintId });
  const subsQuery = trpc.uat.submissions.useQuery({ sprintId });

  // Mutations
  const autoGenerateMut = trpc.uat.autoGenerate.useMutation({
    onSuccess: (data) => {
      toast.success(`Generated ${data.generated} UAT scenarios`);
      utils.uat.definitions.invalidate({ sprintId });
    },
    onError: (err) => toast.error(err.message),
  });

  const submitMut = trpc.uat.submit.useMutation({
    onSuccess: () => {
      toast.success("UAT submission recorded");
      setSubmissionForm(null);
      utils.uat.definitions.invalidate({ sprintId });
      utils.uat.submissions.invalidate({ sprintId });
    },
    onError: (err) => toast.error(err.message),
  });

  const uploadMut = trpc.uat.uploadAttachment.useMutation({
    onError: (err) => toast.error(`Upload failed: ${err.message}`),
  });

  const analyzeMut = trpc.uat.analyzeSubmissions.useMutation({
    onSuccess: (data, variables) => {
      setAiResult(prev => ({ ...prev, [variables.uatId]: data }));
      toast.success("AI analysis complete");
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteDefMut = trpc.uat.deleteDefinition.useMutation({
    onSuccess: () => {
      toast.success("UAT definition deleted");
      utils.uat.definitions.invalidate({ sprintId });
    },
  });

  const handleFileUpload = useCallback(async (files: FileList) => {
    if (!submissionForm) return;
    const newAttachments = [...submissionForm.attachments];
    for (const file of Array.from(files)) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`${file.name} exceeds 10MB limit`);
        continue;
      }
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve) => {
        reader.onload = () => {
          const result = reader.result as string;
          resolve(result.split(",")[1]);
        };
        reader.readAsDataURL(file);
      });
      try {
        const result = await uploadMut.mutateAsync({
          sprintId,
          filename: file.name,
          contentBase64: base64,
          mimeType: file.type,
        });
        newAttachments.push({ url: result.url, filename: result.filename, mimeType: result.mimeType });
      } catch { /* error handled by mutation */ }
    }
    setSubmissionForm({ ...submissionForm, attachments: newAttachments });
  }, [submissionForm, sprintId, uploadMut]);

  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    if (!submissionForm) return;
    const items = e.clipboardData.items;
    const files: File[] = [];
    for (const item of Array.from(items)) {
      if (item.kind === "file") {
        const file = item.getAsFile();
        if (file) files.push(file);
      }
    }
    if (files.length > 0) {
      e.preventDefault();
      const dt = new DataTransfer();
      files.forEach(f => dt.items.add(f));
      handleFileUpload(dt.files);
    }
  }, [submissionForm, handleFileUpload]);

  const definitions = defsQuery.data || [];
  const submissions = subsQuery.data || [];
  const passedCount = definitions.filter(d => d.status === "passed").length;
  const failedCount = definitions.filter(d => d.status === "failed").length;
  const pendingCount = definitions.filter(d => d.status === "pending").length;

  return (
    <Card className="glass-card">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-display flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-primary" />
            User Acceptance Testing
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-green-400 border-green-500/30">
              {passedCount} Passed
            </Badge>
            <Badge variant="outline" className="text-red-400 border-red-500/30">
              {failedCount} Failed
            </Badge>
            <Badge variant="outline" className="text-muted-foreground">
              {pendingCount} Pending
            </Badge>
            <Button
              variant="outline"
              size="sm"
              className="gap-1 text-xs"
              onClick={() => autoGenerateMut.mutate({ sprintId })}
              disabled={autoGenerateMut.isPending}
            >
              {autoGenerateMut.isPending ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Sparkles className="w-3 h-3" />
              )}
              Auto-Generate UATs
            </Button>
          </div>
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          Validate sprint deliverables. Upload screenshots, paste logs, and let AI generate resolution prompts for failures.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {definitions.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <CheckCircle2 className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="text-lg font-medium mb-2">No UAT scenarios defined</p>
            <p className="text-sm mb-4">Click "Auto-Generate UATs" to create scenarios based on sprint tasks, or add them manually.</p>
          </div>
        ) : (
          definitions.map((def) => {
            const status = statusConfig[def.status as keyof typeof statusConfig] || statusConfig.pending;
            const StatusIcon = status.icon;
            const isExpanded = expandedUat === def.id;
            const defSubmissions = submissions.filter(s => s.uatId === def.id);
            const hasAiResult = aiResult[def.id];

            return (
              <div
                key={def.id}
                className={cn(
                  "glass-panel rounded-xl border-l-4 transition-all",
                  def.status === "passed" ? "border-l-green-500" :
                  def.status === "failed" ? "border-l-red-500" :
                  def.status === "blocked" ? "border-l-slate-500" :
                  "border-l-primary/30"
                )}
              >
                {/* Header */}
                <div
                  className="p-4 cursor-pointer flex items-center justify-between"
                  onClick={() => setExpandedUat(isExpanded ? null : def.id)}
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <StatusIcon className={cn("w-5 h-5 shrink-0", status.color)} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-sm">{def.title}</span>
                        {def.taskId && (
                          <Badge variant="outline" className="text-[10px] h-5 font-mono">
                            {def.taskId}
                          </Badge>
                        )}
                        <Badge variant="outline" className={cn("text-[10px] h-5", priorityConfig[def.priority as keyof typeof priorityConfig]?.className)}>
                          {(def.priority || "medium").toUpperCase()}
                        </Badge>
                      </div>
                      {def.description && (
                        <p className="text-xs text-muted-foreground mt-1 truncate">{def.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {defSubmissions.length > 0 && (
                      <Badge variant="outline" className="text-[10px]">
                        {defSubmissions.length} submission{defSubmissions.length > 1 ? "s" : ""}
                      </Badge>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0"
                      onClick={(e) => { e.stopPropagation(); deleteDefMut.mutate({ id: def.id }); }}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-muted-foreground hover:text-red-400" />
                    </Button>
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </div>

                {/* Expanded Content */}
                {isExpanded && (
                  <div className="border-t border-white/5 p-4 space-y-4">
                    {/* Details */}
                    {(def.expectedResult || def.steps) && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        {def.expectedResult && (
                          <div>
                            <span className="text-xs text-muted-foreground uppercase tracking-wider">Expected Result</span>
                            <p className="mt-1 text-foreground/80">{def.expectedResult}</p>
                          </div>
                        )}
                        {def.steps && (
                          <div>
                            <span className="text-xs text-muted-foreground uppercase tracking-wider">Steps</span>
                            <p className="mt-1 text-foreground/80 whitespace-pre-line">{def.steps}</p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Previous Submissions */}
                    {defSubmissions.length > 0 && (
                      <div className="space-y-2">
                        <span className="text-xs text-muted-foreground uppercase tracking-wider">Previous Submissions</span>
                        {defSubmissions.map(sub => {
                          const vConfig = verdictConfig[sub.verdict as keyof typeof verdictConfig] || verdictConfig.blocked;
                          const VIcon = vConfig.icon;
                          return (
                            <div key={sub.id} className={cn("rounded-lg p-3 border text-sm", vConfig.bg)}>
                              <div className="flex items-center gap-2 mb-1">
                                <VIcon className={cn("w-4 h-4", vConfig.color)} />
                                <span className={cn("font-medium", vConfig.color)}>{vConfig.label}</span>
                                <span className="text-xs text-muted-foreground ml-auto">
                                  {sub.submittedBy} · {new Date(sub.createdAt).toLocaleString()}
                                </span>
                              </div>
                              {sub.feedback && <p className="text-foreground/70 mt-1">{sub.feedback}</p>}
                              {sub.pastedContent && (
                                <pre className="mt-2 p-2 bg-black/30 rounded text-xs font-mono overflow-x-auto max-h-32">
                                  {sub.pastedContent}
                                </pre>
                              )}
                              {sub.attachments && (() => {
                                try {
                                  const atts = JSON.parse(sub.attachments);
                                  return (
                                    <div className="flex flex-wrap gap-2 mt-2">
                                      {atts.map((att: any, i: number) => (
                                        <a
                                          key={i}
                                          href={att.url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="flex items-center gap-1 text-xs text-primary hover:underline bg-primary/5 px-2 py-1 rounded"
                                        >
                                          <FileIcon mimeType={att.mimeType} />
                                          {att.filename}
                                        </a>
                                      ))}
                                    </div>
                                  );
                                } catch { return null; }
                              })()}
                              {sub.aiAnalysis && (
                                <div className="mt-2 p-2 bg-primary/5 border border-primary/20 rounded">
                                  <div className="flex items-center gap-1 text-xs text-primary mb-1">
                                    <Brain className="w-3 h-3" /> AI Analysis
                                    {sub.aiConfidence && (
                                      <Badge variant="outline" className="text-[10px] ml-1">{sub.aiConfidence}% confidence</Badge>
                                    )}
                                  </div>
                                  <p className="text-xs text-foreground/70">{sub.aiAnalysis}</p>
                                </div>
                              )}
                              {sub.resolutionPrompt && (
                                <div className="mt-2 p-2 bg-purple-500/5 border border-purple-500/20 rounded">
                                  <div className="flex items-center justify-between">
                                    <span className="text-xs text-purple-400 flex items-center gap-1">
                                      <Sparkles className="w-3 h-3" /> Resolution Prompt
                                    </span>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-6 text-xs gap-1"
                                      onClick={() => {
                                        navigator.clipboard.writeText(sub.resolutionPrompt || "");
                                        toast.success("Prompt copied to clipboard");
                                      }}
                                    >
                                      <Copy className="w-3 h-3" /> Copy
                                    </Button>
                                  </div>
                                  <pre className="text-xs text-foreground/60 mt-1 whitespace-pre-wrap max-h-40 overflow-y-auto">
                                    {sub.resolutionPrompt}
                                  </pre>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* AI Analysis Button */}
                    {defSubmissions.length > 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1 text-xs"
                        onClick={() => analyzeMut.mutate({ sprintId, uatId: def.id })}
                        disabled={analyzeMut.isPending}
                      >
                        {analyzeMut.isPending ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Brain className="w-3 h-3" />
                        )}
                        AI Analyze & Generate Resolution Prompt
                      </Button>
                    )}

                    {/* AI Result (inline) */}
                    {hasAiResult && (
                      <div className="p-3 bg-primary/5 border border-primary/20 rounded-lg space-y-2">
                        <div className="flex items-center gap-2">
                          <Brain className="w-4 h-4 text-primary" />
                          <span className="text-sm font-medium text-primary">AI Analysis Result</span>
                          {hasAiResult.confidence && (
                            <Badge variant="outline" className="text-[10px]">{hasAiResult.confidence}% confidence</Badge>
                          )}
                          {hasAiResult.severity && (
                            <Badge variant="outline" className={cn("text-[10px]", priorityConfig[hasAiResult.severity as keyof typeof priorityConfig]?.className)}>
                              {hasAiResult.severity.toUpperCase()}
                            </Badge>
                          )}
                        </div>
                        {hasAiResult.analysis && <p className="text-sm text-foreground/70">{hasAiResult.analysis}</p>}
                        {hasAiResult.rootCause && (
                          <div className="text-sm"><strong className="text-foreground/80">Root Cause:</strong> <span className="text-foreground/60">{hasAiResult.rootCause}</span></div>
                        )}
                        {hasAiResult.resolutionPrompt && (
                          <div className="p-2 bg-purple-500/5 border border-purple-500/20 rounded">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs text-purple-400 flex items-center gap-1">
                                <Sparkles className="w-3 h-3" /> Resolution Prompt
                              </span>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 text-xs gap-1"
                                onClick={() => {
                                  navigator.clipboard.writeText(hasAiResult.resolutionPrompt);
                                  toast.success("Resolution prompt copied");
                                }}
                              >
                                <Copy className="w-3 h-3" /> Copy
                              </Button>
                            </div>
                            <pre className="text-xs text-foreground/60 whitespace-pre-wrap max-h-48 overflow-y-auto">
                              {hasAiResult.resolutionPrompt}
                            </pre>
                          </div>
                        )}
                        {hasAiResult.recommendations?.length > 0 && (
                          <div className="text-sm">
                            <strong className="text-foreground/80">Recommendations:</strong>
                            <ul className="list-disc list-inside text-foreground/60 mt-1">
                              {hasAiResult.recommendations.map((r: string, i: number) => <li key={i}>{r}</li>)}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}

                    {/* New Submission Form */}
                    {submissionForm?.uatId === def.id ? (
                      <div className="p-4 bg-muted/30 rounded-lg space-y-3 border border-white/5" onPaste={handlePaste}>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">Submit UAT Result</span>
                          <span className="text-xs text-muted-foreground">(paste images directly into this area)</span>
                        </div>
                        {/* Verdict Buttons */}
                        <div className="flex gap-2">
                          {(Object.entries(verdictConfig) as [string, typeof verdictConfig.passed][]).map(([key, config]) => {
                            const VIcon = config.icon;
                            return (
                              <Button
                                key={key}
                                variant="outline"
                                size="sm"
                                className={cn(
                                  "gap-1 text-xs",
                                  submissionForm.verdict === key && config.bg
                                )}
                                onClick={() => setSubmissionForm({ ...submissionForm, verdict: key })}
                              >
                                <VIcon className={cn("w-3 h-3", config.color)} />
                                {config.label}
                              </Button>
                            );
                          })}
                        </div>
                        {/* Feedback */}
                        <Textarea
                          placeholder="Describe what you observed..."
                          value={submissionForm.feedback}
                          onChange={(e) => setSubmissionForm({ ...submissionForm, feedback: e.target.value })}
                          className="min-h-[80px] text-sm"
                        />
                        {/* Pasted Content */}
                        <div>
                          <div className="flex items-center gap-1 mb-1">
                            <ClipboardPaste className="w-3 h-3 text-muted-foreground" />
                            <span className="text-xs text-muted-foreground">Paste logs, error messages, or code</span>
                          </div>
                          <Textarea
                            placeholder="Paste error logs, stack traces, or relevant output here..."
                            value={submissionForm.pastedContent}
                            onChange={(e) => setSubmissionForm({ ...submissionForm, pastedContent: e.target.value })}
                            className="min-h-[60px] text-xs font-mono"
                          />
                        </div>
                        {/* File Upload */}
                        <div className="flex items-center gap-2">
                          <input
                            ref={fileInputRef}
                            type="file"
                            multiple
                            accept="image/*,.pdf,.txt,.log,.json,.md"
                            className="hidden"
                            onChange={(e) => e.target.files && handleFileUpload(e.target.files)}
                          />
                          <Button
                            variant="outline"
                            size="sm"
                            className="gap-1 text-xs"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={uploadMut.isPending}
                          >
                            {uploadMut.isPending ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Upload className="w-3 h-3" />
                            )}
                            Upload Files
                          </Button>
                          {submissionForm.attachments.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {submissionForm.attachments.map((att, i) => (
                                <Badge key={i} variant="outline" className="text-[10px] gap-1">
                                  <Paperclip className="w-2.5 h-2.5" />
                                  {att.filename}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                        {/* Submit / Cancel */}
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            className="gap-1"
                            onClick={() => {
                              if (!submissionForm.verdict) {
                                toast.error("Please select a verdict");
                                return;
                              }
                              submitMut.mutate({
                                uatId: def.id,
                                sprintId,
                                verdict: submissionForm.verdict as any,
                                feedback: submissionForm.feedback || undefined,
                                pastedContent: submissionForm.pastedContent || undefined,
                                attachments: submissionForm.attachments.length > 0
                                  ? JSON.stringify(submissionForm.attachments)
                                  : undefined,
                              });
                            }}
                            disabled={submitMut.isPending || !submissionForm.verdict}
                          >
                            {submitMut.isPending ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <CheckCircle2 className="w-3 h-3" />
                            )}
                            Submit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSubmissionForm(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1 text-xs"
                        onClick={() => setSubmissionForm({
                          uatId: def.id,
                          verdict: "",
                          feedback: "",
                          pastedContent: "",
                          attachments: [],
                        })}
                      >
                        <Plus className="w-3 h-3" />
                        Submit UAT Result
                      </Button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
