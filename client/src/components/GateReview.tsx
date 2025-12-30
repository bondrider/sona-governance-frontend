import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle2, XCircle, MessageSquare, ShieldCheck, Printer } from "lucide-react";
import { Link } from "wouter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StreamComments } from "./StreamComments";
import { Stakeholders } from "./Stakeholders";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { EvidenceUpload, EvidenceList } from "./EvidenceUpload";
import { useQuery } from "@tanstack/react-query";
import { evidenceApi } from "../lib/api";

interface GateReviewProps {
  streamId: string;
  gateNumber: number;
  onReviewSubmit: (decision: 'approve' | 'reject', comments: string) => void;
}

export function GateReview({ streamId, gateNumber, onReviewSubmit }: GateReviewProps) {
  const { hasRole } = useAuth();
  const [decision, setDecision] = useState<'approve' | 'reject'>('approve');
  const [comments, setComments] = useState("");

  // Fetch existing evidence
  const { data: evidence, refetch: refetchEvidence } = useQuery({
    queryKey: ['evidence', streamId],
    queryFn: () => evidenceApi.getStreamEvidence(parseInt(streamId))
  });

  // Filter evidence for this specific gate
  const gateEvidence = evidence?.filter((e: any) => e.gateId === gateNumber) || [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onReviewSubmit(decision, comments);
  };

  return (
    <Card className="border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
      <CardHeader className="bg-secondary/50 border-b-2 border-black">
        <CardTitle className="uppercase flex items-center gap-2">
          <ShieldCheck className="h-5 w-5" />
          Gate {gateNumber} Review
        </CardTitle>
        <CardDescription className="font-mono text-xs flex justify-between items-center">
          <span>Review evidence and make a go/no-go decision for Stream {streamId}.</span>
          <Link href={`/stream/${streamId}/print`}>
            <Button variant="outline" size="sm" className="h-6 border-black hover:bg-black hover:text-white">
              <Printer className="mr-1 h-3 w-3" /> One-Pager
            </Button>
          </Link>
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-6 pt-6">
          <Tabs defaultValue="evidence" className="w-full">
            <TabsList className="grid w-full grid-cols-3 border-2 border-black p-0 h-auto bg-transparent">
              <TabsTrigger 
                value="evidence" 
                className="data-[state=active]:bg-black data-[state=active]:text-white rounded-none border-r-2 border-black font-bold uppercase py-2"
              >
                Evidence
              </TabsTrigger>
              <TabsTrigger 
                value="comments" 
                className="data-[state=active]:bg-black data-[state=active]:text-white rounded-none border-r-2 border-black font-bold uppercase py-2"
              >
                Comments
              </TabsTrigger>
              <TabsTrigger 
                value="stakeholders" 
                className="data-[state=active]:bg-black data-[state=active]:text-white rounded-none font-bold uppercase py-2"
              >
                Splits
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="evidence" className="mt-4 space-y-4">
              <div className="space-y-4 border-b-2 border-black pb-6">
                <Label className="font-bold uppercase">Required Evidence</Label>
                <EvidenceList evidence={gateEvidence} />
                <div className="mt-4">
                  <EvidenceUpload 
                    streamId={parseInt(streamId)} 
                    gateId={gateNumber} 
                    onUploadComplete={refetchEvidence}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <Label className="font-bold uppercase">Decision</Label>
                <RadioGroup 
                  defaultValue="approve" 
                  onValueChange={(val) => setDecision(val as 'approve' | 'reject')}
                  className="flex gap-4"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="approve" id="approve" className="border-2 border-black text-green-600" />
                    <Label htmlFor="approve" className="font-bold text-green-700 flex items-center gap-1 cursor-pointer">
                      <CheckCircle2 className="h-4 w-4" /> APPROVE
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="reject" id="reject" className="border-2 border-black text-red-600" />
                    <Label htmlFor="reject" className="font-bold text-red-700 flex items-center gap-1 cursor-pointer">
                      <XCircle className="h-4 w-4" /> REJECT
                    </Label>
                  </div>
                </RadioGroup>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="comments" className="font-bold uppercase">Review Comments</Label>
                <Textarea
                  id="comments"
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  className="border-2 border-black rounded-none min-h-[100px]"
                  placeholder="Provide detailed feedback on the decision..."
                  required
                />
              </div>
            </TabsContent>
            
            <TabsContent value="comments" className="mt-4">
              <StreamComments streamId={streamId} />
            </TabsContent>
            <TabsContent value="stakeholders" className="mt-4">
              <Stakeholders />
            </TabsContent>
          </Tabs>
        </CardContent>
        {hasRole(['admin', 'gatekeeper']) && (
          <CardFooter className="border-t-2 border-black bg-secondary/20 pt-4">
            <Button 
              type="submit" 
              className={`w-full btn-brutal text-white ${
                decision === 'approve' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'
              }`}
            >
              SUBMIT DECISION
            </Button>
          </CardFooter>
        )}
      </form>
    </Card>
  );
}
