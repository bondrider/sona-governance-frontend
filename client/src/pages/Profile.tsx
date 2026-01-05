import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Music, DollarSign, Users, Settings, Share2, Edit, ExternalLink } from "lucide-react";
import { useAccount } from "wagmi";

export default function Profile() {
  const { address } = useAccount();
  
  // Mock artist data
  const artist = {
    name: "Luso Beats",
    handle: "@lusobeats",
    bio: "Afro-house producer based in Luanda. Creating sonic bridges between tradition and future.",
    followers: "12.5K",
    totalStreams: "1.2M",
    revenue: "$4,250.00",
    releases: [
      { id: 1, title: "Luanda Night", date: "2024-12-10", streams: "45K", revenue: "$120.50", status: "Active" },
      { id: 2, title: "Kizomba Future", date: "2024-11-22", streams: "120K", revenue: "$340.20", status: "Active" },
      { id: 3, title: "Ancestral Echoes", date: "2024-10-15", streams: "85K", revenue: "$210.80", status: "Active" },
    ]
  };

  return (
    <div className="container mx-auto px-6 py-12">
      {/* Profile Header */}
      <div className="flex flex-col md:flex-row gap-8 items-start mb-12">
        <Avatar className="h-32 w-32 border-2 border-[#00E5FF] rounded-none">
          <AvatarImage src="/images/p1_identity.png" className="object-cover" />
          <AvatarFallback className="bg-[#0a0a0a] text-[#00E5FF] font-display text-2xl rounded-none">LB</AvatarFallback>
        </Avatar>
        
        <div className="flex-1 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-4xl font-display font-bold text-white mb-1">{artist.name}</h1>
              <p className="text-[#00E5FF] font-mono">{artist.handle}</p>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" className="rounded-none border-white/20 text-white hover:bg-white/10">
                <Share2 className="mr-2 h-4 w-4" /> SHARE
              </Button>
              <Button className="rounded-none bg-[#00E5FF] text-black hover:bg-[#00E5FF]/80 font-bold">
                <Edit className="mr-2 h-4 w-4" /> EDIT PROFILE
              </Button>
            </div>
          </div>
          
          <p className="text-gray-400 max-w-2xl">{artist.bio}</p>
          
          <div className="flex gap-2">
            <Badge variant="outline" className="rounded-none border-[#00E5FF] text-[#00E5FF] bg-[#00E5FF]/10">
              PRODUCER
            </Badge>
            <Badge variant="outline" className="rounded-none border-white/20 text-gray-400">
              VERIFIED ARTIST
            </Badge>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        <Card className="bg-[#0a0a0a] border-white/10 rounded-none">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">Total Streams</CardTitle>
            <Music className="h-4 w-4 text-[#00E5FF]" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-display font-bold text-white">{artist.totalStreams}</div>
          </CardContent>
        </Card>
        <Card className="bg-[#0a0a0a] border-white/10 rounded-none">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-[#00E5FF]" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-display font-bold text-white">{artist.revenue}</div>
          </CardContent>
        </Card>
        <Card className="bg-[#0a0a0a] border-white/10 rounded-none">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">Followers</CardTitle>
            <Users className="h-4 w-4 text-[#00E5FF]" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-display font-bold text-white">{artist.followers}</div>
          </CardContent>
        </Card>
      </div>

      {/* Content Tabs */}
      <Tabs defaultValue="releases" className="w-full">
        <TabsList className="w-full justify-start bg-transparent border-b border-white/10 p-0 h-auto rounded-none mb-8">
          <TabsTrigger 
            value="releases" 
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#00E5FF] data-[state=active]:bg-transparent data-[state=active]:text-[#00E5FF] text-gray-400 px-6 py-3 font-display font-bold tracking-widest"
          >
            RELEASES
          </TabsTrigger>
          <TabsTrigger 
            value="wallet" 
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#00E5FF] data-[state=active]:bg-transparent data-[state=active]:text-[#00E5FF] text-gray-400 px-6 py-3 font-display font-bold tracking-widest"
          >
            WALLET & PAYOUTS
          </TabsTrigger>
          <TabsTrigger 
            value="settings" 
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#00E5FF] data-[state=active]:bg-transparent data-[state=active]:text-[#00E5FF] text-gray-400 px-6 py-3 font-display font-bold tracking-widest"
          >
            SETTINGS
          </TabsTrigger>
        </TabsList>

        <TabsContent value="releases">
          <div className="space-y-4">
            {artist.releases.map((release) => (
              <div key={release.id} className="flex items-center justify-between p-4 border border-white/10 bg-[#0a0a0a] hover:border-[#00E5FF]/50 transition-colors group">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 bg-gray-800 flex items-center justify-center text-gray-500 group-hover:text-[#00E5FF]">
                    <Music className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-white font-bold">{release.title}</h3>
                    <p className="text-sm text-gray-500">{release.date}</p>
                  </div>
                </div>
                <div className="flex items-center gap-8 text-right">
                  <div>
                    <p className="text-xs text-gray-500 uppercase">Streams</p>
                    <p className="text-white font-mono">{release.streams}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 uppercase">Revenue</p>
                    <p className="text-[#00E5FF] font-mono">{release.revenue}</p>
                  </div>
                  <Button variant="ghost" size="icon" className="text-gray-400 hover:text-white">
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="wallet">
          <Card className="bg-[#0a0a0a] border-white/10 rounded-none">
            <CardHeader>
              <CardTitle className="text-white">Connected Wallet</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between p-4 border border-white/10 bg-black/50 mb-6">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-gradient-to-br from-[#00E5FF] to-purple-600" />
                  <div>
                    <p className="text-white font-mono text-sm">{address || "Not Connected"}</p>
                    <p className="text-xs text-gray-500">Ethereum Mainnet</p>
                  </div>
                </div>
                <Badge className="bg-[#00E5FF]/10 text-[#00E5FF] border-[#00E5FF] rounded-none">CONNECTED</Badge>
              </div>
              
              <h3 className="text-white font-bold mb-4">Recent Payouts</h3>
              <div className="text-center py-8 text-gray-500 border border-dashed border-white/10">
                No payout history available yet.
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings">
          <Card className="bg-[#0a0a0a] border-white/10 rounded-none">
            <CardHeader>
              <CardTitle className="text-white">Account Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-white font-bold">Public Profile</h4>
                  <p className="text-sm text-gray-500">Make your profile visible to everyone</p>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-white font-bold">Email Notifications</h4>
                  <p className="text-sm text-gray-500">Receive updates about your releases</p>
                </div>
                <Switch defaultChecked />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Switch({ defaultChecked }: { defaultChecked?: boolean }) {
  return (
    <div className={`w-12 h-6 rounded-full relative cursor-pointer transition-colors ${defaultChecked ? 'bg-[#00E5FF]' : 'bg-gray-700'}`}>
      <div className={`absolute top-1 left-1 bg-black w-4 h-4 rounded-full transition-transform ${defaultChecked ? 'translate-x-6' : ''}`} />
    </div>
  );
}
