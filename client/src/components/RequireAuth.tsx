/**
 * RequireAuth — Authentication Guard Component
 *
 * Wraps protected routes/sections to enforce authentication.
 * Shows a login prompt for unauthenticated users.
 * Optionally enforces admin role for admin-only sections.
 *
 * Sprint: ST1 — Tracker Core Infrastructure
 *
 * Design principles:
 * - PNL: Positive framing ("Sign in to access" vs "Access denied")
 * - Neuroscience: Clear visual hierarchy guides user to CTA
 */

import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Button } from "@/components/ui/button";
import { Shield, LogIn, Loader2 } from "lucide-react";
import type { ReactNode } from "react";

interface RequireAuthProps {
  children: ReactNode;
  /** If true, requires admin role in addition to authentication */
  requireAdmin?: boolean;
  /** Custom message shown to unauthenticated users */
  message?: string;
  /** If true, shows a compact inline prompt instead of full-page */
  inline?: boolean;
}

export function RequireAuth({
  children,
  requireAdmin = false,
  message,
  inline = false,
}: RequireAuthProps) {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    if (inline) {
      return (
        <div className="flex items-center gap-2 text-muted-foreground py-4">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-sm">Verifying access...</span>
        </div>
      );
    }
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <span className="text-sm">Verifying access...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    const defaultMessage = "Sign in to access this section and interact with sprint data.";
    if (inline) {
      return (
        <div className="glass-panel rounded-lg p-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-muted-foreground">
            <LogIn className="w-4 h-4" />
            <span className="text-sm">{message || defaultMessage}</span>
          </div>
          <Button
            size="sm"
            onClick={() => { window.location.href = getLoginUrl(); }}
            className="gap-1"
          >
            <LogIn className="w-3 h-3" />
            Sign In
          </Button>
        </div>
      );
    }
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <div className="glass-panel rounded-xl p-8 max-w-md text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
            <LogIn className="w-8 h-8 text-primary" />
          </div>
          <h2 className="text-xl font-display font-bold text-foreground">Authentication Required</h2>
          <p className="text-sm text-muted-foreground">{message || defaultMessage}</p>
          <Button
            onClick={() => { window.location.href = getLoginUrl(); }}
            className="gap-2"
          >
            <LogIn className="w-4 h-4" />
            Sign In with Manus
          </Button>
        </div>
      </div>
    );
  }

  if (requireAdmin && user?.role !== "admin") {
    if (inline) {
      return (
        <div className="glass-panel rounded-lg p-4 flex items-center gap-2 text-amber-400">
          <Shield className="w-4 h-4" />
          <span className="text-sm">Admin access required for this action.</span>
        </div>
      );
    }
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <div className="glass-panel rounded-xl p-8 max-w-md text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-amber-500/10 flex items-center justify-center">
            <Shield className="w-8 h-8 text-amber-400" />
          </div>
          <h2 className="text-xl font-display font-bold text-foreground">Admin Access Required</h2>
          <p className="text-sm text-muted-foreground">
            This section is restricted to administrators. Contact the project owner for access.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
