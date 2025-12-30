import { useEffect, useState } from "react";
import { Command } from "cmdk";
import { Search, LayoutDashboard, User, Plus, Moon, Sun, LogOut } from "lucide-react";
import { useLocation } from "wouter";
import { useTheme } from "next-themes";
import { useStreams } from "@/hooks/useStreams";

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [, setLocation] = useLocation();
  const { setTheme, theme } = useTheme();
  const { data: streams } = useStreams();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const runCommand = (command: () => void) => {
    setOpen(false);
    command();
  };

  return (
    <Command.Dialog
      open={open}
      onOpenChange={setOpen}
      label="Global Command Menu"
      className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-[640px] bg-white dark:bg-zinc-900 border-2 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] p-2 z-50"
    >
      <div className="flex items-center border-b-2 border-black px-3" cmdk-input-wrapper="">
        <Search className="mr-2 h-5 w-5 shrink-0 opacity-50" />
        <Command.Input 
          placeholder="Type a command or search..." 
          className="flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 font-mono"
        />
      </div>
      <Command.List className="max-h-[300px] overflow-y-auto overflow-x-hidden py-2">
        <Command.Empty className="py-6 text-center text-sm font-mono">No results found.</Command.Empty>

        <Command.Group heading="Navigation" className="px-2 py-1.5 text-xs font-bold text-muted-foreground uppercase">
          <Command.Item 
            onSelect={() => runCommand(() => setLocation("/"))}
            className="relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none aria-selected:bg-accent aria-selected:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 font-mono hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <LayoutDashboard className="mr-2 h-4 w-4" />
            <span>Dashboard</span>
          </Command.Item>
          <Command.Item 
            onSelect={() => runCommand(() => setLocation("/profile"))}
            className="relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none aria-selected:bg-accent aria-selected:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 font-mono hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <User className="mr-2 h-4 w-4" />
            <span>Profile</span>
          </Command.Item>
        </Command.Group>

        <Command.Group heading="Streams" className="px-2 py-1.5 text-xs font-bold text-muted-foreground uppercase mt-2">
          {streams?.map((stream) => (
            <Command.Item
              key={stream.id}
              onSelect={() => runCommand(() => setLocation(`/stream/${stream.id}`))} // Assuming a detail route exists or just navigating to dashboard
              className="relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none aria-selected:bg-accent aria-selected:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 font-mono hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <span className="mr-2">#{stream.id}</span>
              <span>{stream.name}</span>
              <span className="ml-auto text-xs text-muted-foreground">G{stream.currentGate}</span>
            </Command.Item>
          ))}
        </Command.Group>

        <Command.Group heading="Actions" className="px-2 py-1.5 text-xs font-bold text-muted-foreground uppercase mt-2">
          <Command.Item 
            onSelect={() => runCommand(() => setTheme(theme === "dark" ? "light" : "dark"))}
            className="relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none aria-selected:bg-accent aria-selected:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 font-mono hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            {theme === "dark" ? <Sun className="mr-2 h-4 w-4" /> : <Moon className="mr-2 h-4 w-4" />}
            <span>Toggle Theme</span>
          </Command.Item>
        </Command.Group>
      </Command.List>
    </Command.Dialog>
  );
}
