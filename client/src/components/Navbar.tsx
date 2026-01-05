import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";
import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";

export default function Navbar() {
  const [location] = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [walletState, setWalletState] = useState<"idle" | "connecting" | "connected">("idle");
  const [walletAddress, setWalletAddress] = useState("");

  const handleConnect = () => {
    if (walletState === "connected") return;
    
    setWalletState("connecting");
    // Simulate connection delay
    setTimeout(() => {
      setWalletState("connected");
      setWalletAddress("0x71C...9A21");
    }, 1500);
  };

  const navItems = [
    { href: "/", label: "HOME" },
    { href: "/governance/summary", label: "GOVERNANCE" },
    { href: "/dashboard", label: "DASHBOARD" },
    { href: "/about", label: "ABOUT" },
  ];

  return (
    <nav className="w-full border-b border-white/10 bg-black/80 backdrop-blur-md sticky top-0 z-50">
      <div className="container mx-auto px-6 h-20 flex items-center justify-between">
        
        {/* Logo */}
        <Link href="/">
          <a className="flex items-center gap-3 group" aria-label="SONA Home">
            <img 
              src="/images/SONA_Icon_TheRecord.svg" 
              alt="SONA Icon" 
              className="h-8 w-8 transition-transform group-hover:rotate-90 duration-500" 
            />
            <img 
              src="/images/SONA_Logo_Text_Vector.svg" 
              alt="SONA" 
              className="h-6" 
            />
          </a>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-8">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href}>
              <a className={cn(
                "text-sm font-display font-bold tracking-widest transition-colors hover:text-[#00E5FF]",
                location === item.href ? "text-[#00E5FF]" : "text-gray-400"
              )}>
                {item.label}
              </a>
            </Link>
          ))}
          <Button 
            variant="outline" 
            className={cn(
              "rounded-none font-bold px-6 transition-all duration-300",
              walletState === "connected" 
                ? "bg-[#00E5FF]/10 border-[#00E5FF] text-[#00E5FF] hover:bg-[#00E5FF]/20" 
                : "border-[#00E5FF] text-[#00E5FF] hover:bg-[#00E5FF] hover:text-black"
            )}
            onClick={handleConnect}
            disabled={walletState === "connecting"}
          >
            {walletState === "connecting" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {walletState === "idle" && "CONNECT WALLET"}
            {walletState === "connecting" && "CONNECTING..."}
            {walletState === "connected" && walletAddress}
          </Button>
        </div>

        {/* Mobile Menu */}
        <Sheet open={isOpen} onOpenChange={setIsOpen}>
          <SheetTrigger asChild className="md:hidden">
            <Button variant="ghost" size="icon" className="text-white" aria-label="Open mobile menu">
              <Menu className="h-6 w-6" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-full bg-black border-l border-white/10 p-0">
            <SheetTitle className="sr-only">Mobile Navigation Menu</SheetTitle>
            <div className="flex flex-col h-full p-8">
              <div className="flex justify-between items-center mb-12">
                <img src="/images/SONA_Logo_Text_Vector.svg" alt="SONA" className="h-6" />
                <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="text-white" aria-label="Close mobile menu">
                  <X className="h-6 w-6" />
                </Button>
              </div>
              <div className="flex flex-col gap-8">
                {navItems.map((item) => (
                  <Link key={item.href} href={item.href}>
                    <a 
                      onClick={() => setIsOpen(false)}
                      className={cn(
                        "text-3xl font-display font-bold tracking-tighter transition-colors hover:text-[#00E5FF]",
                        location === item.href ? "text-[#00E5FF]" : "text-white"
                      )}
                    >
                      {item.label}
                    </a>
                  </Link>
                ))}
              </div>
            </div>
          </SheetContent>
        </Sheet>

      </div>
    </nav>
  );
}
