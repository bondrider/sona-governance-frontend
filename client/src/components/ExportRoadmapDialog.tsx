/**
 * ExportRoadmapDialog — Export roadmap state to Markdown/PDF (ST4-T9)
 * 
 * Provides a dialog with format selection (Markdown/PDF), filtering options
 * (horizon, product line), and download functionality.
 */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger
} from "@/components/ui/dialog";
import { trpc } from "@/lib/trpc";
import {
  Download, FileText, Loader2, CheckCircle2, AlertTriangle, FileDown
} from "lucide-react";
import { toast } from "sonner";

type ExportFormat = 'markdown' | 'pdf';

interface ExportRoadmapDialogProps {
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg';
}

export function ExportRoadmapDialog({ variant = 'outline', size = 'sm' }: ExportRoadmapDialogProps) {
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<ExportFormat>('markdown');
  const [isExporting, setIsExporting] = useState(false);

  const exportMutation = trpc.reports.exportRoadmap.useMutation({
    onSuccess: (data) => {
      setIsExporting(false);
      if (format === 'markdown') {
        // Download markdown content as file
        const blob = new Blob([data.markdownContent], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `quantum-roadmap-${new Date().toISOString().split('T')[0]}.md`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast.success('Roadmap exported as Markdown');
      } else if (data.pdfUrl) {
        // Open PDF URL in new tab
        window.open(data.pdfUrl, '_blank');
        toast.success('Roadmap exported — opening download');
      } else {
        // Fallback: download markdown if PDF not available
        const blob = new Blob([data.markdownContent], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `quantum-roadmap-${new Date().toISOString().split('T')[0]}.md`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast.info('PDF generation unavailable — downloaded as Markdown');
      }
      setOpen(false);
    },
    onError: (error) => {
      setIsExporting(false);
      toast.error(`Export failed: ${error.message}`);
    },
  });

  const handleExport = () => {
    setIsExporting(true);
    exportMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={variant} size={size} className="border-white/10 gap-2">
          <FileDown className="w-4 h-4" />
          Export Roadmap
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md bg-background border-white/10">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Download className="w-5 h-5 text-primary" />
            Export Roadmap
          </DialogTitle>
          <DialogDescription>
            Export the full Quantum Anti-Drift Roadmap with KPIs, sprint breakdowns, and visual diagrams.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Format Selection */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Format</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setFormat('markdown')}
                className={`p-4 rounded-lg border text-left transition-all ${
                  format === 'markdown'
                    ? 'border-primary bg-primary/10'
                    : 'border-white/10 hover:border-white/20'
                }`}
              >
                <FileText className={`w-6 h-6 mb-2 ${format === 'markdown' ? 'text-primary' : 'text-muted-foreground'}`} />
                <div className="text-sm font-medium">Markdown</div>
                <div className="text-xs text-muted-foreground mt-1">
                  Rich text with Mermaid diagrams
                </div>
                <Badge variant="outline" className="mt-2 text-[10px] border-green-500/30 text-green-400">
                  Recommended
                </Badge>
              </button>
              <button
                onClick={() => setFormat('pdf')}
                className={`p-4 rounded-lg border text-left transition-all ${
                  format === 'pdf'
                    ? 'border-primary bg-primary/10'
                    : 'border-white/10 hover:border-white/20'
                }`}
              >
                <Download className={`w-6 h-6 mb-2 ${format === 'pdf' ? 'text-primary' : 'text-muted-foreground'}`} />
                <div className="text-sm font-medium">PDF</div>
                <div className="text-xs text-muted-foreground mt-1">
                  Stakeholder-ready document
                </div>
                <Badge variant="outline" className="mt-2 text-[10px] border-amber-500/30 text-amber-400">
                  S3 Upload
                </Badge>
              </button>
            </div>
          </div>

          {/* Export Contents */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Includes</label>
            <div className="space-y-1.5 text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3 h-3 text-green-400" />
                Aggregated KPIs (sprints, tasks, progress)
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3 h-3 text-green-400" />
                Per-horizon breakdown with task details
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3 h-3 text-green-400" />
                Mermaid diagrams (overview, progress, dependencies, Gantt)
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3 h-3 text-green-400" />
                Gaps & recommendations analysis
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3 h-3 text-green-400" />
                Table of Contents with navigation
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)} disabled={isExporting}>
            Cancel
          </Button>
          <Button onClick={handleExport} disabled={isExporting} className="gap-2">
            {isExporting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                Export as {format === 'markdown' ? 'Markdown' : 'PDF'}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
