/**
 * WsStatusIndicator — Real-time WebSocket connection status indicator.
 *
 * V0.2.8: Added stability improvements:
 * - 3-second grace period before showing "disconnected" (prevents flicker)
 * - Debounced state transitions (ignores rapid connect/disconnect cycles)
 * - Visual state only changes after stable period
 *
 * Shows a small coloured dot with tooltip:
 *   - Green pulsing dot = connected
 *   - Red dot = disconnected (after 3s grace)
 *   - Yellow pulsing dot = reconnecting (during grace period)
 *
 * Sprint: ST4 — Collaboration & Notifications
 * Sprint: S10 — Quality, Observability & Hardening
 */

import { useEffect, useRef, useState } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Wifi, WifiOff } from "lucide-react";

type WsStatus = "connected" | "disconnected" | "reconnecting";

/** Grace period before showing disconnected (ms) */
const DISCONNECT_GRACE_MS = 4000;
/** Minimum time in connected state before we trust it (ms) */
const CONNECT_STABLE_MS = 1500;

export function WsStatusIndicator() {
  const [displayStatus, setDisplayStatus] = useState<WsStatus>("reconnecting");
  const wsRef = useRef<WebSocket | null>(null);
  const mountedRef = useRef(true);
  const retryRef = useRef(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const graceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stableTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const realStatusRef = useRef<WsStatus>("reconnecting");
  const wasEverConnectedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;

    function clearGraceTimer() {
      if (graceTimerRef.current) {
        clearTimeout(graceTimerRef.current);
        graceTimerRef.current = null;
      }
    }

    function clearStableTimer() {
      if (stableTimerRef.current) {
        clearTimeout(stableTimerRef.current);
        stableTimerRef.current = null;
      }
    }

    /**
     * Transition to a new display status with stability logic:
     * - "connected": only show after CONNECT_STABLE_MS of real connection
     * - "disconnected": only show after DISCONNECT_GRACE_MS
     * - "reconnecting": show immediately when transitioning from connected
     */
    function transitionTo(newStatus: WsStatus) {
      if (!mountedRef.current) return;
      realStatusRef.current = newStatus;

      if (newStatus === "connected") {
        // Cancel any pending disconnect grace
        clearGraceTimer();
        // Wait for stable connection before showing green
        clearStableTimer();
        stableTimerRef.current = setTimeout(() => {
          if (!mountedRef.current) return;
          if (realStatusRef.current === "connected") {
            wasEverConnectedRef.current = true;
            setDisplayStatus("connected");
          }
        }, CONNECT_STABLE_MS);
      } else if (newStatus === "disconnected") {
        clearStableTimer();
        // If we were showing connected, start grace period (show yellow first)
        if (wasEverConnectedRef.current) {
          setDisplayStatus("reconnecting");
          clearGraceTimer();
          graceTimerRef.current = setTimeout(() => {
            if (!mountedRef.current) return;
            if (realStatusRef.current !== "connected") {
              setDisplayStatus("disconnected");
            }
          }, DISCONNECT_GRACE_MS);
        } else {
          // Never connected — show reconnecting
          setDisplayStatus("reconnecting");
        }
      } else {
        // reconnecting
        clearStableTimer();
        if (!wasEverConnectedRef.current) {
          setDisplayStatus("reconnecting");
        }
        // If was connected, grace timer handles the transition
      }
    }

    function connect() {
      if (!mountedRef.current) return;

      // CRITICAL: Use /api/ws path — Manus proxy only forwards /api/* to Node.js
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}/api/ws`;

      transitionTo("reconnecting");

      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          if (!mountedRef.current) return;
          transitionTo("connected");
          retryRef.current = 0;
        };

        ws.onclose = () => {
          if (!mountedRef.current) return;
          wsRef.current = null;
          transitionTo("disconnected");

          // Auto-reconnect with exponential backoff (max 60s, start 5s)
          // Higher ceiling reduces server load when WS proxy is unavailable (production)
          const delay = Math.min(5000 * Math.pow(1.5, retryRef.current), 60000);
          retryRef.current++;
          retryTimerRef.current = setTimeout(() => {
            if (mountedRef.current) {
              connect();
            }
          }, delay);
        };

        ws.onerror = () => {
          // onclose will fire after onerror — no action needed here
        };

        // Keep-alive: listen for any message to confirm connection is alive
        ws.onmessage = () => {
          if (!mountedRef.current) return;
          if (realStatusRef.current !== "connected") {
            transitionTo("connected");
          }
        };
      } catch {
        transitionTo("disconnected");
      }
    }

    connect();

    return () => {
      mountedRef.current = false;
      clearGraceTimer();
      clearStableTimer();
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, []);

  const statusConfig = {
    connected: {
      dot: "bg-emerald-400",
      pulse: true,
      label: "WebSocket connected — real-time updates active",
      icon: Wifi,
      iconColor: "text-emerald-400",
    },
    disconnected: {
      dot: "bg-red-500",
      pulse: false,
      label: "WebSocket disconnected — reconnecting...",
      icon: WifiOff,
      iconColor: "text-red-400",
    },
    reconnecting: {
      dot: "bg-amber-400",
      pulse: true,
      label: "WebSocket reconnecting...",
      icon: Wifi,
      iconColor: "text-amber-400",
    },
  };

  const config = statusConfig[displayStatus];
  const Icon = config.icon;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          className="relative flex items-center gap-1.5 h-8 px-1.5 rounded-md hover:bg-white/5 transition-colors"
          aria-label={config.label}
        >
          <Icon className={`w-3.5 h-3.5 ${config.iconColor}`} />
          <span className="relative flex h-2 w-2">
            {config.pulse && (
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${config.dot} opacity-75`} />
            )}
            <span className={`relative inline-flex rounded-full h-2 w-2 ${config.dot}`} />
          </span>
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="text-xs">
        {config.label}
      </TooltipContent>
    </Tooltip>
  );
}
