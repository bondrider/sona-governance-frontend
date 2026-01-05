import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, DollarSign, Music, TrendingUp } from "lucide-react";

export default function Dashboard() {
  return (
    <div className="container mx-auto px-6 py-12">
      <h1 className="text-4xl md:text-5xl font-display font-bold mb-2">DASHBOARD</h1>
      <p className="text-gray-400 mb-12">Real-time platform analytics.</p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        <Card className="bg-[#0a0a0a] border-white/10 rounded-none">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-[#00E5FF]" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-display font-bold text-white">$45,231.89</div>
            <p className="text-xs text-gray-500 mt-1">+20.1% from last month</p>
          </CardContent>
        </Card>
        <Card className="bg-[#0a0a0a] border-white/10 rounded-none">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">Active Streams</CardTitle>
            <Music className="h-4 w-4 text-[#00E5FF]" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-display font-bold text-white">+2350</div>
            <p className="text-xs text-gray-500 mt-1">+180.1% from last month</p>
          </CardContent>
        </Card>
        <Card className="bg-[#0a0a0a] border-white/10 rounded-none">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">Token Price</CardTitle>
            <TrendingUp className="h-4 w-4 text-[#00E5FF]" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-display font-bold text-white">$12.45</div>
            <p className="text-xs text-gray-500 mt-1">+19% from last month</p>
          </CardContent>
        </Card>
        <Card className="bg-[#0a0a0a] border-white/10 rounded-none">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">Active Users</CardTitle>
            <Activity className="h-4 w-4 text-[#00E5FF]" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-display font-bold text-white">+573</div>
            <p className="text-xs text-gray-500 mt-1">+201 since last hour</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-[#0a0a0a] border-white/10 rounded-none h-[400px]">
          <CardHeader>
            <CardTitle className="text-white">Revenue Overview</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-center h-[300px] text-gray-500">
            [Chart Placeholder: Revenue Graph]
          </CardContent>
        </Card>
        <Card className="bg-[#0a0a0a] border-white/10 rounded-none h-[400px]">
          <CardHeader>
            <CardTitle className="text-white">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex items-center justify-between border-b border-white/5 pb-4 last:border-0">
                  <div className="flex items-center gap-4">
                    <div className="h-8 w-8 rounded-full bg-gray-800 flex items-center justify-center text-[#00E5FF]">
                      <Activity className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white">New Proposal Created</p>
                      <p className="text-xs text-gray-500">2 minutes ago</p>
                    </div>
                  </div>
                  <div className="text-sm font-bold text-white">SIP-{100+i}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
