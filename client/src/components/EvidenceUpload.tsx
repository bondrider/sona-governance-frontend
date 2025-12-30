import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { evidenceApi } from '../lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Upload, FileText, CheckCircle, Eye, Download, Sparkles } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from 'sonner';

interface EvidenceUploadProps {
  streamId: number;
  gateId: number;
  onUploadComplete?: () => void;
}

export function EvidenceUpload({ streamId, gateId, onUploadComplete }: EvidenceUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [type, setType] = useState<string>('Other');
  const [title, setTitle] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const queryClient = useQueryClient();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      // Auto-fill title with filename if empty
      if (!title) {
        setTitle(e.target.files[0].name);
      }
    }
  };

  const handleUpload = async () => {
    if (!file || !title) return;

    setIsUploading(true);
    try {
      // 1. Get Presigned URL
      const { uploadUrl, s3Key } = await evidenceApi.getUploadUrl(file.name, file.type, streamId, gateId);

      // 2. Upload to S3
      await evidenceApi.uploadToS3(uploadUrl, file);

      // 3. Record Metadata
      await evidenceApi.createEvidence(streamId, gateId, type, title, s3Key);

      toast.success('Evidence uploaded successfully');
      setFile(null);
      setTitle('');
      queryClient.invalidateQueries({ queryKey: ['stream', streamId] });
      if (onUploadComplete) onUploadComplete();
    } catch (error) {
      console.error(error);
      toast.error('Failed to upload evidence');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="border border-border p-4 rounded-lg bg-card">
      <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
        <Upload className="w-5 h-5" /> Upload Evidence
      </h3>
      
      <div className="space-y-4">
        <div>
          <Label htmlFor="evidence-type">Document Type</Label>
          <Select value={type} onValueChange={setType}>
            <SelectTrigger id="evidence-type">
              <SelectValue placeholder="Select type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="PnL">P&L Statement</SelectItem>
              <SelectItem value="Contract">Contract</SelectItem>
              <SelectItem value="Spec">Technical Spec</SelectItem>
              <SelectItem value="Other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="evidence-title">Title</Label>
          <Input 
            id="evidence-title" 
            value={title} 
            onChange={(e) => setTitle(e.target.value)} 
            placeholder="e.g., Q1 P&L Draft"
          />
        </div>

        <div>
          <Label htmlFor="evidence-file">File</Label>
          <Input 
            id="evidence-file" 
            type="file" 
            onChange={handleFileChange} 
            className="cursor-pointer"
          />
        </div>

        <Button 
          onClick={handleUpload} 
          disabled={!file || !title || isUploading}
          className="w-full"
        >
          {isUploading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Uploading...
            </>
          ) : (
            'Upload Document'
          )}
        </Button>
      </div>
    </div>
  );
}

export function EvidenceList({ evidence }: { evidence: any[] }) {
  const [analyzing, setAnalyzing] = useState<number | null>(null);
  const [summary, setSummary] = useState<{title: string, content: string} | null>(null);

  if (!evidence || evidence.length === 0) {
    return <div className="text-muted-foreground text-sm italic">No evidence uploaded yet.</div>;
  }

  const handlePreview = (item: any) => {
    window.open(`https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf`, '_blank');
  };

  const handleDownload = (item: any) => {
    const link = document.createElement('a');
    link.href = `https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf`;
    link.download = `${item.title}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleAnalyze = (item: any) => {
    setAnalyzing(item.id);
    // Simulate AI delay
    setTimeout(() => {
      setAnalyzing(null);
      setSummary({
        title: `AI Analysis: ${item.title}`,
        content: "This document appears to be a standard P&L statement. Key insights:\n\n• Revenue is up 15% QoQ.\n• Operating expenses have decreased by 5%.\n• Net margin is currently at 22%, exceeding the target of 20%.\n\nRecommendation: Proceed to next gate."
      });
    }, 2000);
  };

  return (
    <div className="space-y-2 mt-4">
      <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wider">Uploaded Evidence</h4>
      <ul className="space-y-2">
        {evidence.map((item) => (
          <li key={item.id} className="flex items-center justify-between p-2 bg-muted rounded text-sm group hover:bg-zinc-100 transition-colors">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary" />
              <span className="font-medium">{item.title}</span>
              <span className="text-xs px-2 py-0.5 bg-background rounded border border-border text-muted-foreground">
                {item.type}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-8 w-8 p-0 hover:bg-purple-600 hover:text-white text-purple-600"
                onClick={() => handleAnalyze(item)}
                title="Analyze with AI"
                disabled={analyzing === item.id}
              >
                {analyzing === item.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-8 w-8 p-0 hover:bg-black hover:text-white"
                onClick={() => handlePreview(item)}
                title="Preview"
              >
                <Eye className="h-4 w-4" />
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-8 w-8 p-0 hover:bg-black hover:text-white"
                onClick={() => handleDownload(item)}
                title="Download"
              >
                <Download className="h-4 w-4" />
              </Button>
            </div>
          </li>
        ))}
      </ul>

      <Dialog open={!!summary} onOpenChange={() => setSummary(null)}>
        <DialogContent className="border-2 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 uppercase font-black text-purple-700">
              <Sparkles className="h-5 w-5" />
              {summary?.title}
            </DialogTitle>
            <DialogDescription className="whitespace-pre-line font-mono text-black pt-4">
              {summary?.content}
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </div>
  );
}
