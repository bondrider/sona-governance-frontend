import React from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Loader2, ArrowRight } from 'lucide-react';
import { Link } from 'wouter';

interface Stream {
  id: number;
  name: string;
  description: string;
  currentGate: number;
  updatedAt: string;
}

const GATE_STAGES = [
  { id: 0, label: 'Gate 0: Ideation', color: 'bg-zinc-200 text-zinc-800' },
  { id: 1, label: 'Gate 1: Validation', color: 'bg-blue-100 text-blue-800' },
  { id: 2, label: 'Gate 2: MVP', color: 'bg-purple-100 text-purple-800' },
  { id: 3, label: 'Gate 3: Scale', color: 'bg-green-100 text-green-800' },
  // Grouping higher gates for simplicity in this view, or listing them all
  { id: 4, label: 'Gate 4+', color: 'bg-orange-100 text-orange-800' }, 
];

export function PortfolioKanban() {
  const { data: streams, isLoading, error } = useQuery<Stream[]>({
    queryKey: ['streams'],
    queryFn: async () => {
      const res = await api.get('/governance/streams');
      return res.data;
    },
  });

  if (isLoading) {
    return <div className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  if (error) {
    return <div className="text-red-500 p-4">Failed to load portfolio data.</div>;
  }

  // Group streams by gate
  const streamsByGate = streams?.reduce((acc, stream) => {
    // Group gates 4-9 into the "4+" bucket
    const gateKey = stream.currentGate >= 4 ? 4 : stream.currentGate;
    if (!acc[gateKey]) acc[gateKey] = [];
    acc[gateKey].push(stream);
    return acc;
  }, {} as Record<number, Stream[]>) || {};

  return (
    <div className="h-full flex flex-col space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight">Portfolio Pipeline</h2>
        <Badge variant="outline" className="text-sm">
          Total Streams: {streams?.length || 0}
        </Badge>
      </div>

      <ScrollArea className="w-full whitespace-nowrap rounded-md border bg-muted/50 p-4">
        <div className="flex space-x-4 pb-4">
          {GATE_STAGES.map((stage) => (
            <div key={stage.id} className="w-[300px] shrink-0 flex flex-col space-y-4">
              <div className={`p-3 rounded-t-md font-bold text-sm uppercase tracking-wider border-b-2 border-black/10 ${stage.color}`}>
                {stage.label}
                <span className="ml-2 opacity-60">
                  ({streamsByGate[stage.id]?.length || 0})
                </span>
              </div>
              
              <div className="flex flex-col space-y-3 min-h-[500px] bg-background/50 p-2 rounded-b-md border border-t-0 border-border">
                {streamsByGate[stage.id]?.map((stream) => (
                  <Link key={stream.id} href={`/streams/${stream.id}`}>
                    <Card className="cursor-pointer hover:shadow-md transition-shadow border-l-4 border-l-primary">
                      <CardHeader className="p-4 pb-2">
                        <CardTitle className="text-base font-bold truncate" title={stream.name}>
                          {stream.name}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-4 pt-0">
                        <p className="text-xs text-muted-foreground line-clamp-2 whitespace-normal h-[2.5em]">
                          {stream.description || "No description provided."}
                        </p>
                        <div className="mt-3 flex justify-between items-center text-xs text-muted-foreground">
                          <span>ID: #{stream.id}</span>
                          <ArrowRight className="h-3 w-3" />
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
                {(!streamsByGate[stage.id] || streamsByGate[stage.id].length === 0) && (
                  <div className="text-center py-8 text-muted-foreground text-sm italic">
                    No streams
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    </div>
  );
}
