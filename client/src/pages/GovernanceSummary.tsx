import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Activity, Users, Vote, ArrowUpRight } from "lucide-react";

export default function GovernanceSummary() {
  return (
    <div className="container mx-auto px-6 py-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12">
        <div>
          <h1 className="text-4xl md:text-5xl font-display font-bold mb-2">GOVERNANCE</h1>
          <p className="text-gray-400">Active proposals and community voting.</p>
        </div>
        <Button className="bg-[#00E5FF] text-black hover:bg-cyan-400 font-bold rounded-none mt-4 md:mt-0">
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

      {/* Proposals List */}
      <h2 className="text-2xl font-display font-bold mb-6">LATEST PROPOSALS</h2>
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="bg-[#0a0a0a] border-white/10 rounded-none hover:border-[#00E5FF]/50 transition-colors group cursor-pointer">
            <CardContent className="p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <Badge variant="outline" className="border-[#00E5FF] text-[#00E5FF] rounded-none">ACTIVE</Badge>
                  <span className="text-gray-500 text-sm">SIP-{100 + i}</span>
                </div>
                <h3 className="text-xl font-bold text-white mb-1 group-hover:text-[#00E5FF] transition-colors">
                  Expand Artist Grant Program for Q3 2026
                </h3>
                <p className="text-gray-400 text-sm">
                  Proposal to increase the allocation for emerging Lusophone artists by 20%.
                </p>
              </div>
              <div className="flex items-center gap-8 w-full md:w-auto">
                <div className="flex-1 md:flex-none">
                  <div className="text-sm text-gray-400 mb-1">For</div>
                  <div className="h-2 w-32 bg-gray-800 rounded-full overflow-hidden">
                    <div className="h-full bg-[#00E5FF] w-[75%]"></div>
                  </div>
                </div>
                <ArrowUpRight className="h-5 w-5 text-gray-500 group-hover:text-[#00E5FF]" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
