import { AdminSidebar } from "@/components/AdminSidebar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { HelpCircle, PlayCircle, Mail, BookOpen } from "lucide-react";

export default function HelpCenter() {
  return (
    <div className="flex h-screen bg-background">
      <AdminSidebar />
      <main className="flex-1 overflow-y-auto p-8">
        <div className="max-w-4xl mx-auto space-y-8">
          
          {/* Header */}
          <div>
            <h1 className="text-3xl font-black uppercase mb-2">Help Center</h1>
            <p className="text-muted-foreground font-mono">Guides, FAQs, and support for the SONA Governance Portal.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-[-2px] transition-transform cursor-pointer">
              <CardHeader>
                <BookOpen className="h-8 w-8 mb-2" />
                <CardTitle className="uppercase">Documentation</CardTitle>
                <CardDescription>Read the full user manual.</CardDescription>
              </CardHeader>
            </Card>
            <Card className="border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-[-2px] transition-transform cursor-pointer">
              <CardHeader>
                <PlayCircle className="h-8 w-8 mb-2" />
                <CardTitle className="uppercase">Video Tutorials</CardTitle>
                <CardDescription>Watch step-by-step guides.</CardDescription>
              </CardHeader>
            </Card>
            <Card className="border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-[-2px] transition-transform cursor-pointer">
              <CardHeader>
                <Mail className="h-8 w-8 mb-2" />
                <CardTitle className="uppercase">Contact Support</CardTitle>
                <CardDescription>Get help from our team.</CardDescription>
              </CardHeader>
            </Card>
          </div>

          <Card className="border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
            <CardHeader className="bg-secondary/50 border-b-2 border-black">
              <CardTitle className="uppercase flex items-center gap-2">
                <HelpCircle className="h-5 w-5" />
                Frequently Asked Questions
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="item-1" className="border-b border-zinc-200">
                  <AccordionTrigger className="font-bold uppercase hover:no-underline">How do I create a new stream?</AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    Navigate to the Dashboard and click the "New Stream" button in the top right corner. You'll need to provide a name and description to get started.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-2" className="border-b border-zinc-200">
                  <AccordionTrigger className="font-bold uppercase hover:no-underline">What evidence is required for Gate 2?</AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    Gate 2 (Validation) typically requires a preliminary P&L statement and a signed artist contract. Check the "Evidence" tab in the Gate Review modal for specific requirements.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-3" className="border-b border-zinc-200">
                  <AccordionTrigger className="font-bold uppercase hover:no-underline">How do I change my password?</AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    Go to your Profile page (click your avatar or "My Profile" in the sidebar), select the "Security" tab, and use the password update form.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-4" className="border-b-0">
                  <AccordionTrigger className="font-bold uppercase hover:no-underline">Can I export my portfolio data?</AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    Yes! On the Dashboard, click the "Export CSV" button to download a complete report of all your streams and their current status.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
          </Card>

        </div>
      </main>
    </div>
  );
}
