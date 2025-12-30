import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCreateStream } from "@/hooks/useStreams";
import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function CreateStreamModal() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const createStream = useCreateStream();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createStream.mutateAsync({ name, description });
      toast.success("Stream created successfully");
      setOpen(false);
      setName("");
      setDescription("");
    } catch (error) {
      toast.error("Failed to create stream");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="btn-brutal bg-accent text-white hover:bg-accent/90 gap-2">
          <Plus className="h-4 w-4" />
          New Stream
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px] border-2 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] rounded-none">
        <DialogHeader>
          <DialogTitle className="uppercase font-black text-xl">Create New Stream</DialogTitle>
          <DialogDescription className="font-mono text-xs">
            Initialize a new revenue stream. It will start at Gate 0.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name" className="font-bold uppercase">Stream Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="border-2 border-black rounded-none focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:border-accent"
                placeholder="e.g. Enterprise Licensing Q3"
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="description" className="font-bold uppercase">Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="border-2 border-black rounded-none focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:border-accent"
                placeholder="Briefly describe the revenue opportunity..."
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button 
              type="submit" 
              className="w-full btn-brutal bg-black text-white hover:bg-gray-800"
              disabled={createStream.isPending}
            >
              {createStream.isPending ? "Creating..." : "INITIALIZE STREAM"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
