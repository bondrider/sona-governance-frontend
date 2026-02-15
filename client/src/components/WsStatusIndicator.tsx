/**
 * ConnectionStatusIndicator — Real-time connection status indicator.
 *
 * V0.2.12: Enhanced SSE resilience inspired by:
 * - Netflix Hystrix: Progressive backoff with circuit breaker logic
 * - Vercel AI SDK: Keep-alive patterns for proxy compatibility
 * - Martin Fowler: Bulkhead isolation for connection management
 *
 * Improvements over V0.2.10:
 * - Faster initial reconnection (3s instead of 10s)
 * - Progressive backoff: 3s → 5s → 10s → 20s → 30s (capped)
 * - Dispatches 'sona-job-completed' events for useAsyncJob hook
 * - Handles proxy-specific SSE disconnections gracefully
 * - Shows reconnect attempt count in tooltip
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
/** Progressive backoff delays for reconnection (ms) */
const RECONNECT_DELAYS = [3000, 5000, 10000, 20000, 30000];

export function WsStatusIndicator() {
  const [displayStatus, setDisplayStatus] = useState<ConnectionStatus>("reconnecting");
  const [reconnectAttempts, setReconnectAttempts] = useState(0);
  const eventSourceRef = useRef<EventSource | null>(null);
  const mountedRef = useRef(true);
  const graceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stableTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const staleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const realStatusRef = useRef<ConnectionStatus>("reconnecting");
  const wasEverConnectedRef = useRef(false);
  const reconnectCountRef = useRef(0);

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

    function clearReconnectTimer() {
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
    }

    function resetStaleTimer() {
      if (staleTimerRef.current) clearTimeout(staleTimerRef.current);
      staleTimerRef.current = setTimeout(() => {
        if (!mountedRef.current) return;
        // No events received for STALE_TIMEOUT_MS — connection may be dead
        if (realStatusRef.current === "connected") {
          transitionTo("reconnecting");
          scheduleReconnect();
        }
      }, STALE_TIMEOUT_MS);
    }

    function getReconnectDelay(): number {
      const idx = Math.min(reconnectCountRef.current, RECONNECT_DELAYS.length - 1);
      const base = RECONNECT_DELAYS[idx];
      const jitter = Math.random() * 1000;
      return base + jitter;
    }

    function scheduleReconnect() {
      clearReconnectTimer();
      const delay = getReconnectDelay();
      reconnectTimerRef.current = setTimeout(() => {
        if (mountedRef.current) connect();
      }, delay);
    }

    function transitionTo(newStatus: ConnectionStatus) {
      if (!mountedRef.current) return;
      realStatusRef.current = newStatus;

      if (newStatus === "connected") {
        clearGraceTimer();
        clearStableTimer();
        clearReconnectTimer();
        reconnectCountRef.current = 0;
        setReconnectAttempts(0);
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
      reconnectCountRef.current++;
      setReconnectAttempts(reconnectCountRef.current);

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
          if (realStatusRef.current !== "connected") {
            transitionTo("connected");
          }
          resetStaleTimer();
        });

        es.addEventListener("notification", (event) => {
          if (!mountedRef.current) return;
          if (realStatusRef.current !== "connected") {
            transitionTo("connected");
          }
          resetStaleTimer();

          // Dispatch job-completed events for useAsyncJob hook
          try {
            const data = JSON.parse(event.data);
            if (data?.type === 'job-completed' || data?.jobId) {
              window.dispatchEvent(new MessageEvent('sona-job-completed', { data: event.data }));
            }
          } catch {
            // Ignore parse errors
          }
        });

        // Also listen for a dedicated job-completed event type
        es.addEventListener("job-completed", (event) => {
          if (!mountedRef.current) return;
          resetStaleTimer();
          window.dispatchEvent(new MessageEvent('sona-job-completed', { data: event.data }));
        });

        es.onerror = () => {
          if (!mountedRef.current) return;
          // EventSource auto-reconnects — show reconnecting state
          // readyState: 0=CONNECTING, 1=OPEN, 2=CLOSED
          if (es.readyState === EventSource.CLOSED) {
            transitionTo("disconnected");
            // EventSource won't auto-reconnect if CLOSED — reconnect manually
            // Use progressive backoff instead of fixed 10s
            scheduleReconnect();
          } else {
            // CONNECTING state — EventSource is auto-reconnecting
            transitionTo("reconnecting");
          }
        };
      } catch {
        transitionTo("disconnected");
        // Retry with progressive backoff
        scheduleReconnect();
      }
    }

    connect();

    return () => {
      mountedRef.current = false;
      clearGraceTimer();
      clearStableTimer();
      clearReconnectTimer();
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
      label: `Disconnected — will retry automatically${reconnectAttempts > 0 ? ` (attempt ${reconnectAttempts})` : ''}`,
      icon: WifiOff,
      iconColor: "text-red-400",
    },
    reconnecting: {
      dot: "bg-amber-400",
      pulse: true,
      label: `Reconnecting...${reconnectAttempts > 1 ? ` (attempt ${reconnectAttempts})` : ''}`,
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
