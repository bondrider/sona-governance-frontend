import { Link } from "wouter";
import { Twitter, Instagram, Linkedin, Github } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-black border-t border-white/10 py-16 text-white">
      <div className="container mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
          
          {/* Brand Column */}
          <div className="col-span-1 md:col-span-1">
            <Link href="/">
              <a className="flex items-center gap-3 mb-6 group" aria-label="SONA Home">
                <img 
                  src="/images/SONA_Icon_TheRecord.svg" 
                  alt="SONA Icon" 
                  className="h-8 w-8 transition-transform group-hover:rotate-90 duration-500" 
                />
                <span className="font-display font-bold text-2xl tracking-widest">SONA</span>
              </a>
            </Link>
            <p className="text-gray-400 text-sm leading-relaxed">
              The first cultural sovereignty platform for the Lusophone world. 
              Empowering artists through blockchain governance.
            </p>
          </div>

          {/* Platform Links */}
          <div>
            <h4 className="font-display font-bold text-lg mb-6 text-[#00E5FF]">PLATFORM</h4>
            <ul className="space-y-4 text-sm text-gray-400">
              <li><Link href="/governance"><a className="hover:text-white transition-colors">Governance</a></Link></li>
              <li><Link href="/dashboard"><a className="hover:text-white transition-colors">Dashboard</a></Link></li>
              <li><Link href="/portfolio"><a className="hover:text-white transition-colors">Artist Portfolio</a></Link></li>
              <li><Link href="/tokenomics"><a className="hover:text-white transition-colors">Tokenomics</a></Link></li>
            </ul>
          </div>

          {/* Community Links */}
          <div>
            <h4 className="font-display font-bold text-lg mb-6 text-[#00E5FF]">COMMUNITY</h4>
            <ul className="space-y-4 text-sm text-gray-400">
              <li><a href="#" className="hover:text-white transition-colors">Discord Server</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Governance Forum</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Events & Meetups</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Grants Program</a></li>
            </ul>
          </div>

          {/* Legal Links */}
          <div>
            <h4 className="font-display font-bold text-lg mb-6 text-[#00E5FF]">LEGAL</h4>
            <ul className="space-y-4 text-sm text-gray-400">
              <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Terms of Service</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Cookie Policy</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Smart Contract Audit</a></li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="text-gray-500 text-xs">
            &copy; 2026 SONA Foundation. All rights reserved.
          </div>
          <div className="flex gap-6">
            <a href="#" className="text-gray-400 hover:text-[#00E5FF] transition-colors" aria-label="Twitter"><Twitter className="h-5 w-5" /></a>
            <a href="#" className="text-gray-400 hover:text-[#00E5FF] transition-colors" aria-label="Instagram"><Instagram className="h-5 w-5" /></a>
            <a href="#" className="text-gray-400 hover:text-[#00E5FF] transition-colors" aria-label="LinkedIn"><Linkedin className="h-5 w-5" /></a>
            <a href="#" className="text-gray-400 hover:text-[#00E5FF] transition-colors" aria-label="GitHub"><Github className="h-5 w-5" /></a>
          </div>
        </div>
      </div>
    </footer>
  );
}
