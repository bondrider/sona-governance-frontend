import { Link, useLocation } from "wouter";
import { LayoutDashboard, Kanban, Settings, LogOut, User, FileText, HelpCircle, Bot } from "lucide-react";

export function AdminSidebar({ className }: { className?: string }) {
  const [location] = useLocation();

  const isActive = (path: string) => location === path;

  return (
    <div className={`w-64 bg-black text-white h-full flex flex-col border-r border-zinc-800 ${className}`}>
      <div className="p-6 border-b border-zinc-800">
        <h1 className="text-2xl font-bold tracking-tighter">SONA<span className="text-zinc-500">GOV</span></h1>
      </div>
      
      <nav className="flex-1 p-4 space-y-2">
        <Link href="/">
          <div className={`flex items-center gap-3 px-4 py-3 rounded-md cursor-pointer transition-colors ${isActive('/') ? 'bg-white text-black' : 'text-zinc-400 hover:text-white hover:bg-zinc-900'}`}>
            <LayoutDashboard className="w-5 h-5" />
            <span className="font-medium">Dashboard</span>
          </div>
        </Link>

        <Link href="/portfolio">
          <div className={`flex items-center gap-3 px-4 py-3 rounded-md cursor-pointer transition-colors ${isActive('/portfolio') ? 'bg-white text-black' : 'text-zinc-400 hover:text-white hover:bg-zinc-900'}`}>
            <Kanban className="w-5 h-5" />
            <span className="font-medium">Portfolio View</span>
          </div>
        </Link>

        <Link href="/agent-mailbox">
          <div className={`flex items-center gap-3 px-4 py-3 rounded-md cursor-pointer transition-colors ${isActive('/agent-mailbox') ? 'bg-[#00E5FF] text-black' : 'text-[#00E5FF] hover:text-[#00E5FF] hover:bg-[#00E5FF]/10'}`}>
            <Bot className="w-5 h-5" />
            <span className="font-medium">Agent Mailbox</span>
          </div>
        </Link>

        <div className="pt-4 mt-4 border-t border-zinc-800">
          <div className="px-4 py-2 text-xs font-bold text-zinc-600 uppercase tracking-wider">
            Settings
          </div>
          <Link href="/profile">
            <div className={`flex items-center gap-3 px-4 py-3 rounded-md cursor-pointer transition-colors ${isActive('/profile') ? 'bg-white text-black' : 'text-zinc-400 hover:text-white hover:bg-zinc-900'}`}>
              <User className="w-5 h-5" />
              <span className="font-medium">My Profile</span>
            </div>
          </Link>
          <Link href="/settings">
            <div className={`flex items-center gap-3 px-4 py-3 rounded-md cursor-pointer transition-colors ${isActive('/settings') ? 'bg-white text-black' : 'text-zinc-400 hover:text-white hover:bg-zinc-900'}`}>
              <Settings className="w-5 h-5" />
              <span className="font-medium">Configuration</span>
            </div>
          </Link>
          <Link href="/audit-log">
            <div className={`flex items-center gap-3 px-4 py-3 rounded-md cursor-pointer transition-colors ${isActive('/audit-log') ? 'bg-white text-black' : 'text-zinc-400 hover:text-white hover:bg-zinc-900'}`}>
              <FileText className="w-5 h-5" />
              <span className="font-medium">Audit Log</span>
            </div>
          </Link>
          <Link href="/help">
            <div className={`flex items-center gap-3 px-4 py-3 rounded-md cursor-pointer transition-colors ${isActive('/help') ? 'bg-white text-black' : 'text-zinc-400 hover:text-white hover:bg-zinc-900'}`}>
              <HelpCircle className="w-5 h-5" />
              <span className="font-medium">Help Center</span>
            </div>
          </Link>
        </div>
      </nav>

      <div className="p-4 border-t border-zinc-800">
        <div className="flex items-center gap-3 px-4 py-3 text-red-400 hover:text-red-300 cursor-pointer">
          <LogOut className="w-5 h-5" />
          <span className="font-medium">Sign Out</span>
        </div>
      </div>
    </div>
  );
}
