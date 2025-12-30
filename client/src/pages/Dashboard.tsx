import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Activity, 
  ArrowUpRight, 
  BarChart3, 
  CheckCircle2, 
  Clock, 
  DollarSign, 
  LayoutDashboard, 
  Plus, 
  ShieldCheck, 
  Users,
  Download
} from "lucide-react";
import api from "../lib/api";
import { toast } from "sonner";
import { useStreams } from "@/hooks/useStreams";
import { useQuery } from "@tanstack/react-query";
import { CreateStreamModal } from "@/components/CreateStreamModal";
import { NotificationCenter } from "@/components/NotificationCenter";
import { ThemeToggle } from "@/components/ThemeToggle";
import { MobileNav } from "@/components/MobileNav";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Filter, Trash2, Archive } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { RevenueChart } from "@/components/RevenueChart";
import { GateReview } from "@/components/GateReview";
import { OnboardingTour } from "@/components/OnboardingTour";

export default function Dashboard() {
  const { user, hasRole } = useAuth();
  const { data: streams, isLoading, error } = useStreams();
  const [searchQuery, setSearchQuery] = useState("");
  const [gateFilter, setGateFilter] = useState("all");
  const [selectedStreams, setSelectedStreams] = useState<number[]>([]);

  const { data: metrics } = useQuery({
    queryKey: ['metrics'],
    queryFn: async () => {
      const res = await api.get('/governance/metrics');
      return res.data;
    }
  });

  const filteredStreams = streams?.filter(stream => {
    const matchesSearch = stream.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesGate = gateFilter === "all" ? true : 
      gateFilter === "ideation" ? stream.currentGate === 0 :
      gateFilter === "validation" ? stream.currentGate === 1 :
      gateFilter === "mvp" ? stream.currentGate === 2 :
      gateFilter === "scale" ? stream.currentGate >= 3 : true;
    return matchesSearch && matchesGate;
  });

  const toggleSelectAll = () => {
    if (selectedStreams.length === filteredStreams?.length) {
      setSelectedStreams([]);
    } else {
      setSelectedStreams(filteredStreams?.map(s => s.id) || []);
    }
  };

  const toggleSelectStream = (id: number) => {
    if (selectedStreams.includes(id)) {
      setSelectedStreams(selectedStreams.filter(s => s !== id));
    } else {
      setSelectedStreams([...selectedStreams, id]);
    }
  };

  const handleBulkArchive = () => {
    toast.success(`Archived ${selectedStreams.length} streams`);
    setSelectedStreams([]);
  };

  const handleReviewSubmit = (decision: 'approve' | 'reject', comments: string) => {
    toast.success(`Decision submitted: ${decision.toUpperCase()}`);
  };

  const handleExport = async () => {
    try {
      const response = await api.get('/governance/export/csv', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `sona_governance_export_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("Export downloaded successfully");
    } catch (error) {
      console.error("Export failed", error);
      toast.error("Failed to export data");
    }
  };

  if (isLoading) return <div className="flex items-center justify-center h-screen">Loading...</div>;
  if (error) return <div className="flex items-center justify-center h-screen text-red-500">Error loading streams</div>;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <OnboardingTour />
      {/* Top Navigation */}
      <header className="border-b-2 border-black bg-white p-4 flex justify-between items-center sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <div className="bg-black text-white p-1 font-bold font-mono text-xl">SONA</div>
          <span className="font-bold uppercase tracking-wider text-lg hidden md:inline-block">Governance Portal</span>
        </div>
        <div className="flex items-center gap-4">
          <MobileNav />
          <div className="hidden md:flex items-center gap-2 text-sm font-mono border border-black px-2 py-1 bg-secondary">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
            SYSTEM ONLINE
          </div>
          <ThemeToggle />
          <NotificationCenter />
          <div className="h-8 w-8 bg-black text-white rounded-full flex items-center justify-center font-bold">
            JD
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Sidebar */}
        <aside className="w-64 border-r-2 border-black bg-sidebar hidden md:block p-4">
          <nav className="space-y-2">
            <Button variant="ghost" className="w-full justify-start gap-2 font-bold border-2 border-transparent hover:border-black hover:bg-white">
              <LayoutDashboard className="h-4 w-4" />
              DASHBOARD
            </Button>
            <Button variant="ghost" className="w-full justify-start gap-2 font-bold border-2 border-transparent hover:border-black hover:bg-white">
              <Activity className="h-4 w-4" />
              STREAMS
            </Button>
            <Button variant="ghost" className="w-full justify-start gap-2 font-bold border-2 border-transparent hover:border-black hover:bg-white">
              <ShieldCheck className="h-4 w-4" />
              GATES
            </Button>
            <Button variant="ghost" className="w-full justify-start gap-2 font-bold border-2 border-transparent hover:border-black hover:bg-white">
              <Users className="h-4 w-4" />
              TEAM
            </Button>
          </nav>
          
          <div className="mt-8 p-4 border-2 border-black bg-white">
            <h3 className="text-xs font-bold uppercase mb-2 text-muted-foreground">System Status</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-mono">
                <span>API Latency</span>
                <span className="text-green-600">45ms</span>
              </div>
              <div className="flex justify-between text-xs font-mono">
                <span>Active Gates</span>
                <span>12</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6 overflow-auto">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-3xl font-black uppercase mb-1">Mission Control</h1>
              <p className="text-muted-foreground font-mono text-sm">Overview of all active revenue streams</p>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleExport} variant="outline" className="border-2 border-black hover:bg-zinc-100">
                <Download className="mr-2 h-4 w-4" /> EXPORT CSV
              </Button>
              {hasRole(['admin', 'builder']) && (
                <CreateStreamModal />
              )}
            </div>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <Card className="card-brutal">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total MRR</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold font-mono">
                  ${metrics?.totalMRR?.toLocaleString() || '0'}
                </div>
                <p className="text-xs text-green-600 font-bold flex items-center mt-1">
                  <ArrowUpRight className="h-3 w-3 mr-1" />
                  +20.1% from last month
                </p>
              </CardContent>
            </Card>
            <Card className="card-brutal">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Active Streams</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold font-mono">{metrics?.totalStreams || 0}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  Across {Object.keys(metrics?.distribution || {}).length} active gates
                </p>
              </CardContent>
            </Card>
            <Card className="card-brutal">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Pending Reviews</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold font-mono">{metrics?.pendingReviews || 0}</div>
                <p className="text-xs text-accent font-bold mt-1">
                  High Priority
                </p>
              </CardContent>
            </Card>
            <Card className="card-brutal">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Gate Velocity</CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold font-mono">4.2 days</div>
                <p className="text-xs text-green-600 font-bold flex items-center mt-1">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  -12% avg time
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            <RevenueChart />
            {/* Placeholder for future chart */}
            <Card className="border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] h-full flex items-center justify-center bg-zinc-50">
              <p className="text-muted-foreground font-mono">Stream Velocity Chart Coming Soon</p>
            </Card>
          </div>

          {/* Active Streams Table */}
          <Card className="border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
            <CardHeader className="border-b-2 border-black bg-secondary/50 flex flex-row items-center justify-between">
              <div className="flex items-center gap-4">
                <CardTitle>Active Streams</CardTitle>
                {selectedStreams.length > 0 && (
                  <div className="flex items-center gap-2 animate-in fade-in slide-in-from-left-4">
                    <Badge className="bg-black text-white">{selectedStreams.length} selected</Badge>
                    <Button size="sm" variant="destructive" onClick={handleBulkArchive} className="h-7">
                      <Archive className="mr-2 h-3 w-3" /> Archive
                    </Button>
                  </div>
                )}
              </div>
              <div className="flex gap-2 w-[400px]">
                <div className="relative flex-1">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Search streams..." 
                    className="pl-8 bg-white border-black"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <Select value={gateFilter} onValueChange={setGateFilter}>
                  <SelectTrigger className="w-[140px] bg-white border-black">
                    <Filter className="mr-2 h-4 w-4" />
                    <SelectValue placeholder="Filter" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Gates</SelectItem>
                    <SelectItem value="ideation">Ideation (G0)</SelectItem>
                    <SelectItem value="validation">Validation (G1)</SelectItem>
                    <SelectItem value="mvp">MVP (G2)</SelectItem>
                    <SelectItem value="scale">Scale (G3+)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="w-full overflow-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs uppercase bg-black text-white font-mono">
                    <tr>
                      <th className="px-6 py-3 w-[50px]">
                        <Checkbox 
                          checked={(filteredStreams?.length || 0) > 0 && selectedStreams.length === filteredStreams?.length}
                          onCheckedChange={toggleSelectAll}
                          className="border-white data-[state=checked]:bg-white data-[state=checked]:text-black"
                        />
                      </th>
                      <th className="px-6 py-3">ID</th>
                      <th className="px-6 py-3">Stream Name</th>
                      <th className="px-6 py-3">Current Gate</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3">MRR Impact</th>
                      <th className="px-6 py-3">Owner</th>
                      <th className="px-6 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStreams?.length === 0 && (
                      <tr>
                        <td colSpan={8} className="px-6 py-8 text-center text-muted-foreground font-mono">
                          No streams found matching your filters.
                        </td>
                      </tr>
                    )}
                    {filteredStreams?.map((stream) => (
                      <tr key={stream.id} className={`border-b border-zinc-200 transition-colors ${selectedStreams.includes(stream.id) ? 'bg-zinc-100' : 'bg-white hover:bg-zinc-50'}`}>
                        <td className="px-6 py-4">
                          <Checkbox 
                            checked={selectedStreams.includes(stream.id)}
                            onCheckedChange={() => toggleSelectStream(stream.id)}
                          />
                        </td>
                        <td className="px-6 py-4 font-mono text-muted-foreground">#{stream.id}</td>
                        <td className="px-6 py-4 font-bold">{stream.name}</td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-full bg-gray-200 h-2 w-24 border border-black">
                              <div 
                                className="bg-accent h-full" 
                                style={{ width: `${(stream.currentGate / 4) * 100}%` }}
                              ></div>
                            </div>
                            <span className="font-mono text-xs">G{stream.currentGate}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <Badge variant="outline" className="bg-green-100 text-green-800 border-green-800 uppercase text-xs">
                            Active
                          </Badge>
                        </td>
                        <td className="px-6 py-4 font-mono">
                          ${(Math.random() * 50000).toFixed(0)}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="h-6 w-6 bg-black text-white rounded-full flex items-center justify-center text-xs">
                              JD
                            </div>
                            <span className="text-xs font-medium">John Doe</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <GateReview 
                            streamId={stream.id.toString()} 
                            gateNumber={stream.currentGate} 
                            onReviewSubmit={handleReviewSubmit}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
