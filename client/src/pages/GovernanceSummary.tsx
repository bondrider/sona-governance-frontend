import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const streams = [
  { name: "SONA Core", gate: "E6", status: "Approved", variant: "default" },
  { name: "SONA Karaoke", gate: "E4", status: "Pending Review", variant: "secondary" },
  { name: "SONA Marketplace", gate: "E5", status: "In Progress", variant: "default" },
  { name: "SONA DJ (S5)", gate: "E2", status: "In Progress", variant: "default" },
  { name: "SONA Playlist (S4)", gate: "E3", status: "In Progress", variant: "default" },
  { name: "SONA Wellness (S6)", gate: "E1", status: "Pending Review", variant: "secondary" },
];

export default function GovernanceSummary() {
  return (
    <div className="p-8 space-y-8 bg-background min-h-screen text-foreground">
      <div className="flex justify-between items-center">
        <h1 className="text-4xl font-bold tracking-tight font-space-grotesk">Governance Summary</h1>
      </div>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-xl font-space-grotesk">Active Streams Status</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border hover:bg-transparent">
                <TableHead className="text-lg font-bold text-foreground w-[40%]">Stream</TableHead>
                <TableHead className="text-lg font-bold text-foreground w-[20%]">Gate</TableHead>
                <TableHead className="text-lg font-bold text-foreground w-[40%]">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {streams.map((stream) => (
                <TableRow key={stream.name} className="border-b border-border/50 hover:bg-accent/5">
                  <TableCell className="font-medium text-lg py-6">{stream.name}</TableCell>
                  <TableCell className="text-lg py-6">{stream.gate}</TableCell>
                  <TableCell className="py-6">
                    <Badge 
                      variant={stream.variant as "default" | "secondary" | "outline"}
                      className={`text-base px-4 py-1 rounded-sm font-medium ${
                        stream.status === "Approved" ? "bg-black text-white hover:bg-black/90" :
                        stream.status === "Pending Review" ? "bg-muted text-muted-foreground hover:bg-muted/90" :
                        "bg-black text-white hover:bg-black/90"
                      }`}
                    >
                      {stream.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
