import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, PieChart, FileSignature } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";

interface Stakeholder {
  id: number;
  name: string;
  role: string;
  share: number;
}

export function Stakeholders() {
  const [stakeholders, setStakeholders] = useState<Stakeholder[]>([
    { id: 1, name: "Sona Music", role: "Label", share: 50 },
    { id: 2, name: "Artist A", role: "Primary Artist", share: 50 },
  ]);

  const totalShare = stakeholders.reduce((sum, s) => sum + s.share, 0);

  const addStakeholder = () => {
    const newId = Math.max(0, ...stakeholders.map(s => s.id)) + 1;
    setStakeholders([...stakeholders, { id: newId, name: "", role: "", share: 0 }]);
  };

  const removeStakeholder = (id: number) => {
    setStakeholders(stakeholders.filter(s => s.id !== id));
  };

  const updateStakeholder = (id: number, field: keyof Stakeholder, value: string | number) => {
    setStakeholders(stakeholders.map(s => 
      s.id === id ? { ...s, [field]: value } : s
    ));
  };

  const handleSave = () => {
    if (totalShare !== 100) {
      toast.error(`Total share must be 100%. Current: ${totalShare}%`);
      return;
    }
    toast.success("Stakeholder splits saved successfully");
  };

  const generateDealMemo = () => {
    if (totalShare !== 100) {
      toast.error("Cannot generate Deal Memo: Total share must be 100%");
      return;
    }
    
    const memoContent = `
      SONA MUSIC - DEAL MEMO
      ----------------------
      Date: ${new Date().toLocaleDateString()}
      
      STAKEHOLDERS:
      ${stakeholders.map(s => `- ${s.name} (${s.role}): ${s.share}%`).join('\n')}
      
      TOTAL ALLOCATION: ${totalShare}%
      
      This document serves as a preliminary agreement of equity splits.
    `;
    
    const blob = new Blob([memoContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'SONA_Deal_Memo.txt';
    a.click();
    toast.success("Deal Memo generated successfully");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold uppercase flex items-center gap-2">
          <PieChart className="h-5 w-5" /> Equity Splits
        </h3>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <span className={`font-mono font-bold text-lg ${totalShare === 100 ? 'text-green-600' : 'text-red-600'}`}>
              {totalShare}%
            </span>
            <p className="text-xs text-muted-foreground uppercase">Total Allocated</p>
          </div>
          <Button onClick={addStakeholder} size="sm" variant="outline" className="border-black">
            <Plus className="h-4 w-4 mr-1" /> Add
          </Button>
        </div>
      </div>

      <Progress value={totalShare} className={`h-2 border border-black ${totalShare > 100 ? 'bg-red-100' : ''}`} />

      <div className="space-y-4">
        {stakeholders.map((s) => (
          <div key={s.id} className="flex gap-4 items-end border-b border-zinc-100 pb-4 last:border-0">
            <div className="flex-1 space-y-1">
              <Label className="text-xs uppercase text-muted-foreground">Name</Label>
              <Input 
                value={s.name} 
                onChange={(e) => updateStakeholder(s.id, "name", e.target.value)}
                placeholder="Stakeholder Name"
                className="border-black h-9"
              />
            </div>
            <div className="w-1/3 space-y-1">
              <Label className="text-xs uppercase text-muted-foreground">Role</Label>
              <Input 
                value={s.role} 
                onChange={(e) => updateStakeholder(s.id, "role", e.target.value)}
                placeholder="Role"
                className="border-black h-9"
              />
            </div>
            <div className="w-24 space-y-1">
              <Label className="text-xs uppercase text-muted-foreground">Share %</Label>
              <div className="relative">
                <Input 
                  type="number" 
                  value={s.share} 
                  onChange={(e) => updateStakeholder(s.id, "share", Number(e.target.value))}
                  className="border-black h-9 pr-6 text-right font-mono"
                />
                <span className="absolute right-2 top-2 text-xs font-bold">%</span>
              </div>
            </div>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => removeStakeholder(s.id)}
              className="h-9 w-9 text-muted-foreground hover:text-red-600"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      <div className="flex justify-end pt-4 gap-4">
        <Button onClick={generateDealMemo} variant="outline" className="border-black hover:bg-zinc-100">
          <FileSignature className="mr-2 h-4 w-4" /> DEAL MEMO
        </Button>
        <Button onClick={handleSave} className="btn-brutal bg-black text-white hover:bg-zinc-800">
          SAVE SPLITS
        </Button>
      </div>
    </div>
  );
}
