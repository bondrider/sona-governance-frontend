import { AdminSidebar } from "@/components/AdminSidebar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { User, Shield, Key, Mail, Smartphone, QrCode, Save, Activity, Bell } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { ActivityHeatmap } from "@/components/ActivityHeatmap";

export default function Profile() {
  // Mock user data (in real app, fetch from /api/auth/me)
  const user = {
    name: "John Doe",
    email: "john.doe@sonamusic.com",
    role: "Admin",
    initials: "JD",
    joinedAt: "Dec 2024"
  };

  const handleSave = () => {
    toast.success("Profile updated successfully");
  };

  return (
    <div className="flex h-screen bg-background">
      <AdminSidebar />
      <main className="flex-1 overflow-y-auto p-8">
        <div className="max-w-4xl mx-auto space-y-8">
          
          {/* Header */}
          <div>
            <h1 className="text-3xl font-black uppercase mb-2">User Profile</h1>
            <p className="text-muted-foreground font-mono">Manage your account settings and preferences.</p>
          </div>

          <Tabs defaultValue="general" className="w-full">
            <TabsList className="grid w-full grid-cols-4 lg:w-[800px] border-2 border-black p-0 h-auto bg-transparent mb-8">
              <TabsTrigger 
                value="general" 
                className="data-[state=active]:bg-black data-[state=active]:text-white rounded-none border-r-2 border-black font-bold uppercase py-2"
              >
                General
              </TabsTrigger>
              <TabsTrigger 
                value="activity" 
                className="data-[state=active]:bg-black data-[state=active]:text-white rounded-none border-r-2 border-black font-bold uppercase py-2"
              >
                Activity
              </TabsTrigger>
              <TabsTrigger 
                value="security" 
                className="data-[state=active]:bg-black data-[state=active]:text-white rounded-none border-r-2 border-black font-bold uppercase py-2"
              >
                Security & 2FA
              </TabsTrigger>
              <TabsTrigger 
                value="notifications" 
                className="data-[state=active]:bg-black data-[state=active]:text-white rounded-none font-bold uppercase py-2"
              >
                Notifications
              </TabsTrigger>
            </TabsList>

            <TabsContent value="general">
              <Card className="border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                <CardHeader className="bg-secondary/50 border-b-2 border-black flex flex-row items-center gap-4">
                  <Avatar className="h-20 w-20 border-2 border-black">
                    <AvatarImage src="" />
                    <AvatarFallback className="bg-black text-white text-2xl font-bold">{user.initials}</AvatarFallback>
                  </Avatar>
                  <div>
                    <CardTitle className="text-2xl">{user.name}</CardTitle>
                    <CardDescription className="flex items-center gap-2 mt-1">
                      <Mail className="h-4 w-4" /> {user.email}
                    </CardDescription>
                    <div className="mt-2">
                      <Badge className="bg-black text-white hover:bg-zinc-800 uppercase rounded-sm">
                        <Shield className="h-3 w-3 mr-1" /> {user.role}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-8 space-y-8">
                  
                  {/* Personal Info Form */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-bold uppercase flex items-center gap-2 border-b border-border pb-2">
                      <User className="h-5 w-5" /> Personal Information
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Full Name</Label>
                        <Input defaultValue={user.name} className="border-black" />
                      </div>
                      <div className="space-y-2">
                        <Label>Email Address</Label>
                        <Input defaultValue={user.email} disabled className="bg-muted border-black" />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button onClick={handleSave} className="btn-brutal bg-black text-white hover:bg-zinc-800">
                      <Save className="mr-2 h-4 w-4" /> SAVE CHANGES
                    </Button>
                  </div>

                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="activity" className="mt-4 space-y-6">
              <ActivityHeatmap />
              <Card className="border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                <CardHeader className="bg-secondary/50 border-b-2 border-black">
                  <CardTitle className="uppercase flex items-center gap-2">
                    <Activity className="h-5 w-5" />
                    Recent Actions
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="divide-y divide-zinc-200">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div key={i} className="p-4 flex items-center justify-between hover:bg-zinc-50">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 bg-black text-white rounded-full flex items-center justify-center font-bold text-xs">
                            G{i}
                          </div>
                          <div>
                            <p className="font-bold text-sm">Approved Gate {i} for Stream #{100+i}</p>
                            <p className="text-xs text-muted-foreground font-mono">Project Alpha • 2 hours ago</p>
                          </div>
                        </div>
                        <Badge variant="outline" className="font-mono text-xs">LOGGED</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="notifications">
              <Card className="border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                <CardHeader className="bg-secondary/50 border-b-2 border-black">
                  <CardTitle className="uppercase flex items-center gap-2">
                    <Bell className="h-5 w-5" />
                    Notification Preferences
                  </CardTitle>
                  <CardDescription>Control how and when you receive alerts.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6 pt-6">
                  <div className="flex items-center justify-between space-x-2 border-b border-zinc-100 pb-4">
                    <Label htmlFor="email-alerts" className="flex flex-col space-y-1">
                      <span className="font-bold uppercase">Email Alerts</span>
                      <span className="font-normal text-xs text-muted-foreground">Receive critical updates via email.</span>
                    </Label>
                    <Switch id="email-alerts" defaultChecked />
                  </div>
                  <div className="flex items-center justify-between space-x-2 border-b border-zinc-100 pb-4">
                    <Label htmlFor="in-app-alerts" className="flex flex-col space-y-1">
                      <span className="font-bold uppercase">In-App Alerts</span>
                      <span className="font-normal text-xs text-muted-foreground">Show notifications in the dashboard header.</span>
                    </Label>
                    <Switch id="in-app-alerts" defaultChecked />
                  </div>
                  <div className="flex items-center justify-between space-x-2 border-b border-zinc-100 pb-4">
                    <Label htmlFor="weekly-digest" className="flex flex-col space-y-1">
                      <span className="font-bold uppercase">Weekly Digest</span>
                      <span className="font-normal text-xs text-muted-foreground">A summary of all stream activity every Monday.</span>
                    </Label>
                    <Switch id="weekly-digest" />
                  </div>
                  <div className="flex items-center justify-between space-x-2">
                    <Label htmlFor="marketing" className="flex flex-col space-y-1">
                      <span className="font-bold uppercase">Product Updates</span>
                      <span className="font-normal text-xs text-muted-foreground">News about new features and improvements.</span>
                    </Label>
                    <Switch id="marketing" />
                  </div>
                  <div className="flex justify-end pt-4">
                    <Button onClick={handleSave} className="btn-brutal bg-black text-white hover:bg-zinc-800">
                      <Save className="mr-2 h-4 w-4" /> SAVE PREFERENCES
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="security">
              <div className="grid gap-8">
                {/* Password Change */}
                <Card className="border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                  <CardHeader className="bg-secondary/50 border-b-2 border-black">
                    <CardTitle className="uppercase flex items-center gap-2">
                      <Key className="h-5 w-5" />
                      Change Password
                    </CardTitle>
                    <CardDescription>Update your login credentials.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6 pt-6">
                    <div className="space-y-2">
                      <Label htmlFor="current-password">Current Password</Label>
                      <Input id="current-password" type="password" className="border-black" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="new-password">New Password</Label>
                        <Input id="new-password" type="password" className="border-black" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="confirm-password">Confirm Password</Label>
                        <Input id="confirm-password" type="password" className="border-black" />
                      </div>
                    </div>
                    <div className="flex justify-end pt-4">
                      <Button onClick={handleSave} className="btn-brutal bg-black text-white hover:bg-zinc-800">
                        <Save className="mr-2 h-4 w-4" /> UPDATE PASSWORD
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* 2FA Section */}
                <Card className="border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                  <CardHeader className="bg-secondary/50 border-b-2 border-black">
                    <CardTitle className="uppercase flex items-center gap-2">
                      <Smartphone className="h-5 w-5" />
                      Two-Factor Authentication
                    </CardTitle>
                    <CardDescription>Secure your account with an authenticator app.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-8 pt-8">
                    <div className="flex items-center justify-between space-x-2 border-2 border-black p-4 bg-zinc-50 dark:bg-zinc-900">
                      <Label htmlFor="2fa" className="flex flex-col space-y-1">
                        <span className="font-bold uppercase">Enable 2FA</span>
                        <span className="font-normal text-xs text-muted-foreground">Require a code from Google Authenticator on login.</span>
                      </Label>
                      <Switch id="2fa" />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                      <div className="border-2 border-black p-4 bg-white flex flex-col items-center justify-center space-y-4 min-h-[200px]">
                        <QrCode className="h-32 w-32 text-black" />
                        <span className="font-mono text-xs text-muted-foreground text-center">Scan with your app</span>
                      </div>
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="code">Verification Code</Label>
                          <Input id="code" placeholder="123456" className="border-black font-mono text-center text-lg tracking-widest" maxLength={6} />
                        </div>
                        <Button className="w-full btn-brutal bg-black text-white hover:bg-zinc-800">
                          VERIFY & ENABLE
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>

        </div>
      </main>
    </div>
  );
}
