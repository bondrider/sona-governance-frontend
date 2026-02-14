/**
 * UserMenu — Navigation Header Auth Component
 *
 * Shows login button for unauthenticated users,
 * user avatar + dropdown for authenticated users.
 *
 * Sprint: ST1 — Tracker Core Infrastructure
 *
 * Design principles:
 * - Neuroscience: Avatar creates personal connection (mirror neuron activation)
 * - PNL: "Welcome back" framing reinforces positive return experience
 * - Game Theory: Visible identity encourages accountability in comments/edits
 */

import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { LogIn, LogOut, Shield, User } from "lucide-react";
import { useState, useRef, useEffect } from "react";

export function UserMenu() {
  const { user, loading, isAuthenticated, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (loading) {
    return (
      <div className="w-8 h-8 rounded-full bg-white/5 animate-pulse" />
    );
  }

  if (!isAuthenticated) {
    return (
      <Button
        variant="outline"
        size="sm"
        className="border-primary/30 text-primary hover:bg-primary/10 gap-1"
        onClick={() => { window.location.href = getLoginUrl(); }}
      >
        <LogIn className="w-4 h-4" />
        Sign In
      </Button>
    );
  }

  const initials = user?.name
    ? user.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)
    : "U";

  const isAdmin = user?.role === "admin";

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "flex items-center gap-2 rounded-full px-2 py-1 transition-all",
          "hover:bg-white/5 border border-transparent",
          isOpen && "border-primary/30 bg-white/5"
        )}
        title={`Signed in as ${user?.name || "User"}`}
      >
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center text-white text-xs font-bold shadow-[0_0_10px_var(--primary)]">
          {initials}
        </div>
        <span className="text-sm text-foreground hidden sm:inline max-w-[120px] truncate">
          {user?.name || "User"}
        </span>
        {isAdmin && (
          <Shield className="w-3 h-3 text-amber-400" />
        )}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-64 glass-panel rounded-lg border border-white/10 shadow-xl z-50 overflow-hidden">
          {/* User Info */}
          <div className="p-4 border-b border-white/5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center text-white text-sm font-bold">
                {initials}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-foreground truncate">
                  {user?.name || "User"}
                </div>
                <div className="text-xs text-muted-foreground truncate">
                  {user?.email || "No email"}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <Badge
                variant="outline"
                className={cn(
                  "text-[10px] font-mono",
                  isAdmin
                    ? "border-amber-500/30 text-amber-400"
                    : "border-primary/30 text-primary"
                )}
              >
                {isAdmin ? (
                  <><Shield className="w-3 h-3 mr-1" /> Admin</>
                ) : (
                  <><User className="w-3 h-3 mr-1" /> Member</>
                )}
              </Badge>
            </div>
          </div>

          {/* Actions */}
          <div className="p-2">
            <button
              onClick={async () => {
                setIsOpen(false);
                await logout();
              }}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm text-red-400 hover:bg-red-500/10 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
