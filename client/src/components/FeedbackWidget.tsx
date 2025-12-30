import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { MessageSquarePlus, Send, X } from "lucide-react";
import { toast } from "sonner";

export function FeedbackWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [type, setType] = useState("bug");
  const [message, setMessage] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success("Feedback sent! Thank you for helping us improve.");
    setIsOpen(false);
    setMessage("");
    setType("bug");
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button 
            size="icon" 
            className="h-14 w-14 rounded-full bg-black text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:bg-zinc-800 hover:translate-y-[-2px] transition-all border-2 border-white"
          >
            <MessageSquarePlus className="h-6 w-6" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-80 border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] p-0 mr-6 mb-2 bg-white">
          <div className="bg-black text-white p-3 flex justify-between items-center">
            <span className="font-bold uppercase text-sm">Send Feedback</span>
            <Button variant="ghost" size="icon" className="h-6 w-6 text-white hover:bg-zinc-800" onClick={() => setIsOpen(false)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
          <form onSubmit={handleSubmit} className="p-4 space-y-4">
            <RadioGroup defaultValue="bug" onValueChange={setType} className="flex gap-4">
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="bug" id="bug" className="border-black text-black" />
                <Label htmlFor="bug" className="font-bold text-xs uppercase cursor-pointer">Bug Report</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="feature" id="feature" className="border-black text-black" />
                <Label htmlFor="feature" className="font-bold text-xs uppercase cursor-pointer">Feature Request</Label>
              </div>
            </RadioGroup>
            
            <div className="space-y-2">
              <Textarea 
                placeholder="Describe the issue or idea..." 
                className="border-2 border-black rounded-none min-h-[100px] text-sm resize-none focus-visible:ring-0"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />
            </div>

            <Button type="submit" className="w-full btn-brutal bg-black text-white hover:bg-zinc-800 h-8 text-xs">
              <Send className="mr-2 h-3 w-3" /> SUBMIT
            </Button>
          </form>
        </PopoverContent>
      </Popover>
    </div>
  );
}
