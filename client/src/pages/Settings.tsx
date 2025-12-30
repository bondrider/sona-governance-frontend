import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Save, AlertTriangle, Settings as SettingsIcon } from "lucide-react";

export default function Settings() {
  const [systemAlert, setSystemAlert] = useState("");
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [gateNames, setGateNames] = useState({
    0: "Ideation",
    1: "Validation",
    2: "MVP",
    3: "Scale"
  });

  const handleSave = () => {
    toast.success("System configuration saved successfully");
  };

  return (
    <div className="container mx-auto p-8 space-y-8">
      <div className="flex items-center gap-4 mb-8">
        <div className="bg-black text-white p-3 rounded-full">
          <SettingsIcon className="h-8 w-8" />
        </div>
        <div>
          <h1 className="text-4xl font-black uppercase tracking-tighter">System Settings</h1>
          <p className="text-muted-foreground font-mono">Global configuration for SONA Governance</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Gate Configuration */}
        <Card className="border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
          <CardHeader className="bg-secondary/50 border-b-2 border-black">
            <CardTitle className="uppercase">Gate Nomenclature</CardTitle>
            <CardDescription>Customize the naming convention for governance gates.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-6">
            <div className="grid gap-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="g0" className="text-right font-mono">Gate 0</Label>
                <Input 
                  id="g0" 
                  value={gateNames[0]} 
                  onChange={(e) => setGateNames({...gateNames, 0: e.target.value})}
                  className="col-span-3 border-black" 
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="g1" className="text-right font-mono">Gate 1</Label>
                <Input 
                  id="g1" 
                  value={gateNames[1]} 
                  onChange={(e) => setGateNames({...gateNames, 1: e.target.value})}
                  className="col-span-3 border-black" 
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="g2" className="text-right font-mono">Gate 2</Label>
                <Input 
                  id="g2" 
                  value={gateNames[2]} 
                  onChange={(e) => setGateNames({...gateNames, 2: e.target.value})}
                  className="col-span-3 border-black" 
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="g3" className="text-right font-mono">Gate 3</Label>
                <Input 
                  id="g3" 
                  value={gateNames[3]} 
                  onChange={(e) => setGateNames({...gateNames, 3: e.target.value})}
                  className="col-span-3 border-black" 
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* System Alerts */}
        <Card className="border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
          <CardHeader className="bg-secondary/50 border-b-2 border-black">
            <CardTitle className="uppercase flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-600" />
              System Alerts
            </CardTitle>
            <CardDescription>Broadcast messages to all users.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-6">
            <div className="space-y-2">
              <Label htmlFor="alert">Global Banner Message</Label>
              <Input 
                id="alert" 
                placeholder="e.g., System maintenance scheduled for Friday..." 
                value={systemAlert}
                onChange={(e) => setSystemAlert(e.target.value)}
                className="border-black"
              />
            </div>
            
            <div className="flex items-center justify-between space-x-2 border-2 border-black p-4 bg-zinc-50">
              <Label htmlFor="maintenance" className="flex flex-col space-y-1">
                <span className="font-bold uppercase">Maintenance Mode</span>
                <span className="font-normal text-xs text-muted-foreground">Disable all write actions for users.</span>
              </Label>
              <Switch 
                id="maintenance" 
                checked={maintenanceMode}
                onCheckedChange={setMaintenanceMode}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-end">
        <Button onClick={handleSave} className="btn-brutal bg-black text-white hover:bg-zinc-800 w-48">
          <Save className="mr-2 h-4 w-4" /> SAVE CHANGES
        </Button>
      </div>
    </div>
  );
}
