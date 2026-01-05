import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Activity, Users, Vote, ArrowUpRight, CheckCircle2, XCircle, Clock } from "lucide-react";
import { useAccount } from "wagmi";
import { toast } from "sonner";

export default function Governance() {
  const { isConnected } = useAccount();

  const handleVote = (proposalId: string, vote: "for" | "against") => {
    if (!isConnected) {
      toast.error("Please connect your wallet to vote");
      return;
    }
    toast.success(`Voted ${vote.toUpperCase()} on proposal ${proposalId}`);
  };

  const proposals = [
    {
      id: "SIP-104",
      title: "Expand Artist Grant Program for Q3 2026",
      description: "Proposal to increase the allocation for emerging Lusophone artists by 20% to support local talent development.",
      status: "Active",
      votesFor: 75,
      votesAgainst: 25,
      endDate: "2 days left",
      category: "Treasury"
    },
    {
      id: "SIP-103",
      title: "Implement Quadratic Voting for Curators",
      description: "Introduce quadratic voting mechanisms to prevent whale dominance in playlist curation governance.",
      status: "Passed",
      votesFor: 88,
      votesAgainst: 12,
      endDate: "Ended Dec 20",
      category: "Governance"
    },
    {
      id: "SIP-102",
      title: "Partnership with Luanda Music Festival",
      description: "Strategic partnership proposal to host a SONA stage at the upcoming festival.",
      status: "Rejected",
      votesFor: 42,
      votesAgainst: 58,
      endDate: "Ended Dec 15",
      category: "Marketing"
    }
  ];

  return (
    <div className="container mx-auto px-6 py-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12">
        <div>
          <h1 className="text-4xl md:text-5xl font-display font-bold mb-2 text-white">GOVERNANCE</h1>
          <p className="text-gray-400">Decentralized decision making for the SONA ecosystem.</p>
        </div>
        <Button className="bg-[#00E5FF] text-black hover:bg-[#00E5FF]/80 font-bold rounded-none mt-4 md:mt-0">
          NEW PROPOSAL
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        <Card className="bg-[#0a0a0a] border-white/10 rounded-none">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">Active Proposals</CardTitle>
            <Vote className="h-4 w-4 text-[#00E5FF]" />
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-display font-bold text-white">12</div>
            <p className="text-xs text-gray-500 mt-1">+2 from last week</p>
          </CardContent>
        </Card>
        <Card className="bg-[#0a0a0a] border-white/10 rounded-none">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">Total Votes</CardTitle>
            <Activity className="h-4 w-4 text-[#00E5FF]" />
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-display font-bold text-white">8.4K</div>
            <p className="text-xs text-gray-500 mt-1">~65% participation</p>
          </CardContent>
        </Card>
        <Card className="bg-[#0a0a0a] border-white/10 rounded-none">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">Treasury</CardTitle>
            <Users className="h-4 w-4 text-[#00E5FF]" />
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-display font-bold text-white">$1.2M</div>
            <p className="text-xs text-gray-500 mt-1">Available for grants</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="all" className="w-full">
        <TabsList className="w-full justify-start bg-transparent border-b border-white/10 p-0 h-auto rounded-none mb-8">
          <TabsTrigger 
            value="all" 
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#00E5FF] data-[state=active]:bg-transparent data-[state=active]:text-[#00E5FF] text-gray-400 px-6 py-3 font-display font-bold tracking-widest"
          >
            ALL PROPOSALS
          </TabsTrigger>
          <TabsTrigger 
            value="active" 
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#00E5FF] data-[state=active]:bg-transparent data-[state=active]:text-[#00E5FF] text-gray-400 px-6 py-3 font-display font-bold tracking-widest"
          >
            ACTIVE
          </TabsTrigger>
          <TabsTrigger 
            value="passed" 
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#00E5FF] data-[state=active]:bg-transparent data-[state=active]:text-[#00E5FF] text-gray-400 px-6 py-3 font-display font-bold tracking-widest"
          >
            PASSED
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-4">
          {proposals.map((proposal) => (
            <Card key={proposal.id} className="bg-[#0a0a0a] border-white/10 rounded-none hover:border-[#00E5FF]/50 transition-colors group">
              <CardContent className="p-6">
                <div className="flex flex-col md:flex-row justify-between gap-6">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <Badge 
                        variant="outline" 
                        className={`rounded-none ${
                          proposal.status === 'Active' ? 'border-[#00E5FF] text-[#00E5FF]' :
                          proposal.status === 'Passed' ? 'border-green-500 text-green-500' :
                          'border-red-500 text-red-500'
                        }`}
                      >
                        {proposal.status.toUpperCase()}
                      </Badge>
                      <span className="text-gray-500 text-sm font-mono">{proposal.id}</span>
                      <span className="text-gray-500 text-sm">•</span>
                      <span className="text-gray-400 text-sm">{proposal.category}</span>
                    </div>
                    <h3 className="text-xl font-bold text-white mb-2 group-hover:text-[#00E5FF] transition-colors">
                      {proposal.title}
                    </h3>
                    <p className="text-gray-400 text-sm mb-4 max-w-2xl">
                      {proposal.description}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <Clock className="h-3 w-3" />
                      {proposal.endDate}
                    </div>
                  </div>

                  <div className="w-full md:w-64 space-y-4">
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-white">For</span>
                        <span className="text-white font-mono">{proposal.votesFor}%</span>
                      </div>
                      <Progress value={proposal.votesFor} className="h-2 bg-gray-800 rounded-none" indicatorClassName="bg-[#00E5FF]" />
                    </div>
                    
                    {proposal.status === 'Active' && (
                      <div className="grid grid-cols-2 gap-2 pt-2">
                        <Button 
                          variant="outline" 
                          className="rounded-none border-green-500/50 text-green-500 hover:bg-green-500/10"
                          onClick={() => handleVote(proposal.id, "for")}
                        >
                          <CheckCircle2 className="mr-2 h-4 w-4" /> VOTE FOR
                        </Button>
                        <Button 
                          variant="outline" 
                          className="rounded-none border-red-500/50 text-red-500 hover:bg-red-500/10"
                          onClick={() => handleVote(proposal.id, "against")}
                        >
                          <XCircle className="mr-2 h-4 w-4" /> AGAINST
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}
