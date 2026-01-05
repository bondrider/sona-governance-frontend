import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight, Activity, Globe, ShieldCheck, Database } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-black text-white selection:bg-cyan-500 selection:text-black overflow-hidden relative">
      {/* Background Texture: Sonic Waves */}
      <div className="absolute top-0 right-0 w-[800px] h-[800px] opacity-20 pointer-events-none">
        <img src="/images/SONA_Pattern_ThePulse.svg" alt="Sonic Pattern" className="w-full h-full object-cover opacity-30" />
      </div>

      {/* Hero Section */}
      <section className="relative z-10 container mx-auto px-6 py-24 flex flex-col items-start justify-center min-h-[80vh]">
        <div className="mb-8">
          <img src="/images/SONA_Logo_Text_Vector.svg" alt="SONA" className="h-16 mb-6" />
          <div className="h-1 w-24 bg-[#00E5FF] mb-8"></div>
        </div>
        
        <h1 className="text-6xl md:text-8xl font-bold font-display tracking-tighter leading-none mb-6">
          ONE WORD <br />
          <span className="text-[#00E5FF]">IS ENOUGH</span>
        </h1>
        
        <p className="text-xl md:text-2xl text-gray-400 max-w-2xl mb-12 font-light">
          The first cultural sovereignty platform for the Lusophone world. 
          Owning the narrative, from creation to consumption.
        </p>

        <div className="flex flex-col sm:flex-row gap-4">
          <Link href="/governance">
            <Button size="lg" className="bg-[#00E5FF] text-black hover:bg-cyan-400 font-bold text-lg px-8 py-6 rounded-none border border-[#00E5FF]">
              ENTER GOVERNANCE
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </Link>
          <Link href="/about">
            <Button variant="outline" size="lg" className="border-white text-white hover:bg-white hover:text-black font-bold text-lg px-8 py-6 rounded-none bg-transparent">
              LEARN MORE
            </Button>
          </Link>
        </div>
      </section>

      {/* Strategic Pillars Section */}
      <section className="border-t border-gray-900 bg-black/50 backdrop-blur-sm">
        <div className="container mx-auto px-6 py-20">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            
            {/* Pillar 1 */}
            <div className="group">
              <div className="mb-6 text-[#00E5FF]">
                <ShieldCheck className="h-12 w-12" />
              </div>
              <h3 className="text-2xl font-display font-bold mb-4 group-hover:text-[#00E5FF] transition-colors">
                Cultural Sovereignty
              </h3>
              <p className="text-gray-400 leading-relaxed">
                Protecting and projecting Lusophone culture through verified ownership and blockchain-backed provenance.
              </p>
            </div>

            {/* Pillar 2 */}
            <div className="group">
              <div className="mb-6 text-[#00E5FF]">
                <Database className="h-12 w-12" />
              </div>
              <h3 className="text-2xl font-display font-bold mb-4 group-hover:text-[#00E5FF] transition-colors">
                Data Ownership
              </h3>
              <p className="text-gray-400 leading-relaxed">
                Reclaiming the value of cultural data. Artists and communities retain control over their digital footprint.
              </p>
            </div>

            {/* Pillar 3 */}
            <div className="group">
              <div className="mb-6 text-[#00E5FF]">
                <Globe className="h-12 w-12" />
              </div>
              <h3 className="text-2xl font-display font-bold mb-4 group-hover:text-[#00E5FF] transition-colors">
                Global Scale
              </h3>
              <p className="text-gray-400 leading-relaxed">
                Connecting 300M+ Lusophone speakers in a unified digital ecosystem. From Cape Verde to the world.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-900 py-12">
        <div className="container mx-auto px-6 flex flex-col md:flex-row justify-between items-center">
          <div className="flex items-center gap-4 mb-4 md:mb-0">
            <img src="/images/SONA_Icon_TheRecord.svg" alt="SONA Icon" className="h-8 w-8" />
            <span className="font-display font-bold text-lg tracking-widest">SONA</span>
          </div>
          <div className="text-gray-600 text-sm">
            &copy; 2026 SONA. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
