/**
 * ConnectionStatusIndicator — Real-time connection status indicator.
 *
 * V0.2.10: Switched from WebSocket to SSE (Server-Sent Events) for
 * production compatibility. SSE uses standard HTTP and works through
 * ALL reverse proxies (Cloudflare, Nginx, Manus.space).
 *
 * The browser's EventSource API provides:
 *   - Automatic reconnection with exponential backoff
 *   - Last-Event-ID for resuming streams
 *   - No special proxy configuration needed
 *
 * Shows a small coloured dot with tooltip:
 *   - Green pulsing dot = connected (SSE stream active)
 *   - Red dot = disconnected (after grace period)
 *   - Yellow pulsing dot = reconnecting
 *
 * Sprint: S10 — Quality, Observability & Hardening
 */

import { useEffect, useRef, useState } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Wifi, WifiOff } from "lucide-react";

type ConnectionStatus = "connected" | "disconnected" | "reconnecting";

/** Grace period before showing disconnected (ms) */
const DISCONNECT_GRACE_MS = 5000;
/** Minimum time in connected state before we trust it (ms) */
const CONNECT_STABLE_MS = 2000;
/** Max time without any event before we consider connection stale (ms) */
const STALE_TIMEOUT_MS = 45_000;

export function WsStatusIndicator() {
  const [displayStatus, setDisplayStatus] = useState<ConnectionStatus>("reconnecting");
  const eventSourceRef = useRef<EventSource | null>(null);
  const mountedRef = useRef(true);
  const graceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stableTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const staleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const realStatusRef = useRef<ConnectionStatus>("reconnecting");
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

    function resetStaleTimer() {
      if (staleTimerRef.current) clearTimeout(staleTimerRef.current);
      staleTimerRef.current = setTimeout(() => {
        if (!mountedRef.current) return;
        // No events received for STALE_TIMEOUT_MS — connection may be dead
        if (realStatusRef.current === "connected") {
          transitionTo("reconnecting");
        }
      }, STALE_TIMEOUT_MS);
    }

    function transitionTo(newStatus: ConnectionStatus) {
      if (!mountedRef.current) return;
      realStatusRef.current = newStatus;

      if (newStatus === "connected") {
        clearGraceTimer();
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
          setDisplayStatus("reconnecting");
        }
      } else {
        clearStableTimer();
        if (!wasEverConnectedRef.current) {
          setDisplayStatus("reconnecting");
        }
      }
    }

    function connect() {
      if (!mountedRef.current) return;

      // Close existing connection if any
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }

      transitionTo("reconnecting");

      try {
        // SSE endpoint — uses standard HTTP, works through all proxies
        const sseUrl = `${window.location.origin}/api/sse`;
        const es = new EventSource(sseUrl);
        eventSourceRef.current = es;

        es.onopen = () => {
          if (!mountedRef.current) return;
          transitionTo("connected");
          resetStaleTimer();
        };

        // Listen for specific event types
        es.addEventListener("connected", () => {
          if (!mountedRef.current) return;
          transitionTo("connected");
          resetStaleTimer();
        });

        es.addEventListener("agent-health", () => {
          if (!mountedRef.current) return;
          // Any event confirms connection is alive
          if (realStatusRef.current !== "connected") {
            transitionTo("connected");
          }
          resetStaleTimer();
        });

        es.addEventListener("notification", () => {
          if (!mountedRef.current) return;
          if (realStatusRef.current !== "connected") {
            transitionTo("connected");
          }
          resetStaleTimer();
        });

        es.onerror = () => {
          if (!mountedRef.current) return;
          // EventSource auto-reconnects — show reconnecting state
          // readyState: 0=CONNECTING, 1=OPEN, 2=CLOSED
          if (es.readyState === EventSource.CLOSED) {
            transitionTo("disconnected");
            // EventSource won't auto-reconnect if CLOSED — reconnect manually
            setTimeout(() => {
              if (mountedRef.current) connect();
            }, 10_000);
          } else {
            // CONNECTING state — EventSource is auto-reconnecting
            transitionTo("reconnecting");
          }
        };
      } catch {
        transitionTo("disconnected");
        // Retry after delay
        setTimeout(() => {
          if (mountedRef.current) connect();
        }, 10_000);
      }
    }

    connect();

    return () => {
      mountedRef.current = false;
      clearGraceTimer();
      clearStableTimer();
      if (staleTimerRef.current) clearTimeout(staleTimerRef.current);
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, []);

  const statusConfig = {
    connected: {
      dot: "bg-emerald-400",
      pulse: true,
      label: "Connected — real-time updates active (SSE)",
      icon: Wifi,
      iconColor: "text-emerald-400",
    },
    disconnected: {
      dot: "bg-red-500",
      pulse: false,
      label: "Disconnected — reconnecting...",
      icon: WifiOff,
      iconColor: "text-red-400",
    },
    reconnecting: {
      dot: "bg-amber-400",
      pulse: true,
      label: "Reconnecting...",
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
