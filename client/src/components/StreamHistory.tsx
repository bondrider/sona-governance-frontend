import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { FileText, ShieldCheck, XCircle, CheckCircle2 } from 'lucide-react';

interface HistoryItem {
  type: 'GATE_REVIEW' | 'EVIDENCE_UPLOAD';
  date: string;
  data: any;
}

export function StreamHistory({ streamId }: { streamId: number }) {
  const { data: history, isLoading } = useQuery<HistoryItem[]>({
    queryKey: ['history', streamId],
    queryFn: async () => {
      const res = await api.get(`/governance/streams/${streamId}/history`);
      return res.data;
    }
  });

  if (isLoading) return <div className="text-sm text-muted-foreground">Loading history...</div>;

  if (!history || history.length === 0) {
    return <div className="text-sm text-muted-foreground italic">No activity recorded yet.</div>;
  }

  return (
    <ScrollArea className="h-[400px] pr-4">
      <div className="relative border-l-2 border-muted ml-3 space-y-6 pb-4">
        {history.map((item, index) => (
          <div key={index} className="relative pl-6">
            {/* Timeline Dot */}
            <div className={`absolute -left-[9px] top-0 h-4 w-4 rounded-full border-2 border-background ${
              item.type === 'GATE_REVIEW' 
                ? (item.data.status === 'approved' ? 'bg-green-500' : 'bg-red-500')
                : 'bg-blue-500'
            }`} />
            
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-muted-foreground">
                  {new Date(item.date).toLocaleString()}
                </span>
                <Badge variant="outline" className="text-[10px] h-5 px-1 uppercase">
                  {item.type === 'GATE_REVIEW' ? 'Review' : 'Upload'}
                </Badge>
              </div>

              {item.type === 'GATE_REVIEW' ? (
                <div className="bg-muted/30 p-3 rounded-md border border-border">
                  <div className="flex items-center gap-2 font-bold text-sm mb-1">
                    {item.data.status === 'approved' ? (
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-600" />
                    )}
                    <span>Gate {item.data.gate} {item.data.status === 'approved' ? 'Approved' : 'Rejected'}</span>
                  </div>
                  {item.data.comments && (
                    <p className="text-xs text-muted-foreground italic">"{item.data.comments}"</p>
                  )}
                  <div className="mt-2 text-[10px] text-muted-foreground uppercase">
                    By User #{item.data.reviewerId}
                  </div>
                </div>
              ) : (
                <div className="bg-muted/30 p-3 rounded-md border border-border">
                  <div className="flex items-center gap-2 font-bold text-sm mb-1">
                    <FileText className="h-4 w-4 text-blue-600" />
                    <span>Evidence Uploaded</span>
                  </div>
                  <p className="text-xs">
                    <span className="font-semibold">{item.data.title}</span> ({item.data.fileType})
                  </p>
                  <div className="mt-2 text-[10px] text-muted-foreground uppercase">
                    For Gate {item.data.gate} • By User #{item.data.uploaderId}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}
