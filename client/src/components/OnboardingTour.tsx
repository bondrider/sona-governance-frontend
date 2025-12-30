import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ArrowRight, Check } from "lucide-react";

export function OnboardingTour() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const hasSeenTour = localStorage.getItem("sona_tour_completed");
    if (!hasSeenTour) {
      // Small delay to let the UI load
      const timer = setTimeout(() => setOpen(true), 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleComplete = () => {
    localStorage.setItem("sona_tour_completed", "true");
    setOpen(false);
  };

  const steps = [
    {
      title: "Welcome to SONA Governance",
      description: "Your mission control for managing revenue streams, enforcing gates, and ensuring compliance across the organization.",
      image: "👋"
    },
    {
      title: "Track Real-Time Metrics",
      description: "The Dashboard gives you an instant view of Total MRR, Active Streams, and Gate Velocity. Keep your finger on the pulse.",
      image: "📈"
    },
    {
      title: "Enforce Gate Reviews",
      description: "Navigate to any stream to upload evidence (P&L, Contracts) and submit for Gatekeeper approval. No shortcuts.",
      image: "🛡️"
    },
    {
      title: "You're Ready to Launch",
      description: "Start by creating your first stream or exploring the portfolio. Good luck, Builder.",
      image: "🚀"
    }
  ];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-[425px] border-2 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
        <DialogHeader>
          <div className="text-4xl mb-4 text-center">{steps[step].image}</div>
          <DialogTitle className="text-2xl font-black uppercase text-center">
            {steps[step].title}
          </DialogTitle>
          <DialogDescription className="text-center font-mono pt-2">
            {steps[step].description}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex justify-between items-center sm:justify-between mt-6">
          <div className="flex gap-1">
            {steps.map((_, i) => (
              <div 
                key={i} 
                className={`h-2 w-2 rounded-full ${i === step ? 'bg-black' : 'bg-zinc-200'}`}
              />
            ))}
          </div>
          <Button 
            onClick={() => step < steps.length - 1 ? setStep(step + 1) : handleComplete()}
            className="btn-brutal bg-black text-white hover:bg-zinc-800"
          >
            {step < steps.length - 1 ? (
              <>Next <ArrowRight className="ml-2 h-4 w-4" /></>
            ) : (
              <>Let's Go <Check className="ml-2 h-4 w-4" /></>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
