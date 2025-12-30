import { Button } from "@/components/ui/button";
import { Printer, ArrowLeft } from "lucide-react";
import { Link, useRoute } from "wouter";

export default function StreamOnePager() {
  const [, params] = useRoute("/stream/:id/print");
  const id = params?.id;

  // Mock data - in real app, fetch by ID
  const stream = {
    id: id,
    name: "Project Alpha",
    description: "AI-driven analytics platform for enterprise clients.",
    owner: "Jane Doe",
    gate: "MVP (Gate 2)",
    mrr: "$45,000",
    status: "On Track",
    history: [
      { date: "2023-12-01", event: "Gate 1 Approved" },
      { date: "2023-11-15", event: "Concept Validated" },
      { date: "2023-10-01", event: "Ideation Started" },
    ]
  };

  return (
    <div className="min-h-screen bg-white p-8 print:p-0">
      {/* No-Print Controls */}
      <div className="mb-8 flex justify-between items-center print:hidden">
        <Link href="/dashboard">
          <Button variant="outline" className="border-2 border-black">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
          </Button>
        </Link>
        <Button onClick={() => window.print()} className="bg-black text-white hover:bg-zinc-800">
          <Printer className="mr-2 h-4 w-4" /> Print One-Pager
        </Button>
      </div>

      {/* Printable Content (A4-ish) */}
      <div className="max-w-[210mm] mx-auto border-2 border-black p-12 print:border-0 print:p-0">
        <div className="flex justify-between items-start border-b-4 border-black pb-6 mb-8">
          <div>
            <h1 className="text-4xl font-black uppercase tracking-tighter mb-2">{stream.name}</h1>
            <p className="text-xl font-mono text-muted-foreground">Stream ID: #{stream.id}</p>
          </div>
          <div className="text-right">
            <div className="bg-black text-white px-4 py-2 font-bold font-mono text-xl inline-block">
              SONA GOVERNANCE
            </div>
            <p className="mt-2 font-bold uppercase">{new Date().toLocaleDateString()}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-12 mb-12">
          <div>
            <h3 className="text-sm font-bold uppercase text-muted-foreground mb-1">Description</h3>
            <p className="text-lg font-medium leading-relaxed">{stream.description}</p>
          </div>
          <div className="space-y-4">
            <div className="flex justify-between border-b border-black pb-2">
              <span className="font-bold uppercase text-muted-foreground">Owner</span>
              <span className="font-mono font-bold">{stream.owner}</span>
            </div>
            <div className="flex justify-between border-b border-black pb-2">
              <span className="font-bold uppercase text-muted-foreground">Current Stage</span>
              <span className="font-mono font-bold">{stream.gate}</span>
            </div>
            <div className="flex justify-between border-b border-black pb-2">
              <span className="font-bold uppercase text-muted-foreground">Projected MRR</span>
              <span className="font-mono font-bold text-green-600">{stream.mrr}</span>
            </div>
            <div className="flex justify-between border-b border-black pb-2">
              <span className="font-bold uppercase text-muted-foreground">Health Status</span>
              <span className="font-mono font-bold text-blue-600">{stream.status}</span>
            </div>
          </div>
        </div>

        <div className="mb-12">
          <h3 className="text-xl font-black uppercase border-b-2 border-black pb-2 mb-4">
            Gate History
          </h3>
          <div className="space-y-0">
            {stream.history.map((item, i) => (
              <div key={i} className="flex gap-8 py-3 border-b border-zinc-200">
                <span className="font-mono text-muted-foreground w-32">{item.date}</span>
                <span className="font-bold">{item.event}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-zinc-100 p-6 border-2 border-black">
          <h3 className="text-sm font-bold uppercase text-muted-foreground mb-2">Executive Summary</h3>
          <p className="italic text-muted-foreground">
            "Project Alpha continues to demonstrate strong market fit. The MVP phase has validated core assumptions, 
            and the team is ready to scale. Financial projections remain conservative but promising."
          </p>
        </div>
      </div>
    </div>
  );
}
