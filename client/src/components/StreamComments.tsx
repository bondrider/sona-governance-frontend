import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Send } from "lucide-react";

interface Comment {
  id: number;
  user: string;
  initials: string;
  message: string;
  timestamp: string;
}

export function StreamComments({ streamId }: { streamId: string }) {
  const [comments, setComments] = useState<Comment[]>([
    { id: 1, user: "Gatekeeper One", initials: "GK", message: "Please ensure the P&L includes the new tax rates.", timestamp: "2 hours ago" },
    { id: 2, user: "Builder Bob", initials: "BB", message: "Updated the document. Ready for review.", timestamp: "1 hour ago" },
  ]);
  const [newMessage, setNewMessage] = useState("");

  const handleSend = () => {
    if (!newMessage.trim()) return;
    
    const newComment: Comment = {
      id: Date.now(),
      user: "You",
      initials: "ME",
      message: newMessage,
      timestamp: "Just now"
    };
    
    setComments([...comments, newComment]);
    setNewMessage("");
  };

  return (
    <div className="flex flex-col h-[400px]">
      <div className="flex-1 overflow-y-auto space-y-4 p-4 bg-zinc-50 border-2 border-black mb-4">
        {comments.map((comment) => (
          <div key={comment.id} className="flex gap-3">
            <Avatar className="h-8 w-8 border border-black">
              <AvatarFallback className="bg-white text-xs font-bold">{comment.initials}</AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <div className="flex items-baseline justify-between">
                <span className="font-bold text-sm">{comment.user}</span>
                <span className="text-xs text-muted-foreground">{comment.timestamp}</span>
              </div>
              <p className="text-sm mt-1 bg-white p-2 border border-zinc-200 rounded-sm shadow-sm">
                {comment.message}
              </p>
            </div>
          </div>
        ))}
      </div>
      
      <div className="flex gap-2">
        <Textarea 
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Type a comment..."
          className="min-h-[60px] border-2 border-black resize-none"
        />
        <Button 
          onClick={handleSend}
          className="h-auto w-16 bg-black hover:bg-zinc-800"
        >
          <Send className="h-4 w-4 text-white" />
        </Button>
      </div>
    </div>
  );
}
