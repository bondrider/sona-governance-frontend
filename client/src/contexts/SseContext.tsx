/**
 * SseContext — Singleton SSE Connection Provider
 *
 * V0.2.19: IMPROVED STABILITY — Added:
 *   - Heartbeat event listener (server now sends named "heartbeat" events)
 *   - Keep-alive ping fallback: if no heartbeat for 15s, ping /api/sse/ping
 *   - Increased grace period from 4s to 8s to tolerate proxy reconnection
 *   - Reduced stale timeout from 50s to 25s for faster dead-connection detection
 *
 * V0.2.18: STABILIZATION — Unifies all SSE consumers into a single EventSource.
 *
 * Problem solved:
 * - WsStatusIndicator and useAgentWebSocket each created their own EventSource
 * - Two concurrent connections to /api/sse caused race conditions and instability
 * - The proxy saw 2 long-lived connections per tab, doubling resource usage
 *
 * Solution:
 * - Single EventSource managed by this React Context
 * - All consumers (status indicator, health data, notifications) share one connection
 * - Progressive reconnection with exponential backoff + jitter
 * - Dispatches custom DOM events for job completion notifications
 *
 * Sprint: S10 — Quality, Observability & Hardening
 */

import { createContext, useContext, useEffect, useRef, useState, useCallback, type ReactNode } from "react";
import { trpc } from "@/lib/trpc";

// ── Types ──
export type SseConnectionStatus = "connected" | "disconnected" | "reconnecting";

interface AgentHealthData {
  status: string;
  timestamp: number;
  error?: string;
  components?: Record<string, any>;
  [key: string]: any;
}

interface SseContextValue {
  connectionStatus: SseConnectionStatus;
  healthData: AgentHealthData | null;
  lastEventTime: number;
  reconnectAttempts: number;
}

// ── Constants ──
const RECONNECT_DELAYS = [2000, 4000, 8000, 15000, 25000]; // Progressive backoff
const STALE_TIMEOUT_MS = 25_000; // V0.2.19: 25s — detect dead connections faster (was 50s)
const CONNECT_STABLE_MS = 1500; // Must be connected 1.5s before we trust it
const DISCONNECT_GRACE_MS = 8000; // V0.2.19: 8s grace period (was 4s) — tolerate proxy reconnection
const KEEPALIVE_CHECK_MS = 15_000; // V0.2.19: If no heartbeat for 15s, ping server

// ── Context ──
const SseContext = createContext<SseContextValue>({
  connectionStatus: "reconnecting",
  healthData: null,
  lastEventTime: 0,
  reconnectAttempts: 0,
});

export function useSseConnection(): SseContextValue {
  return useContext(SseContext);
}

// ── Provider ──
export function SseProvider({ children }: { children: ReactNode }) {
  const [connectionStatus, setConnectionStatus] = useState<SseConnectionStatus>("reconnecting");
  const [healthData, setHealthData] = useState<AgentHealthData | null>(null);
  const [lastEventTime, setLastEventTime] = useState(0);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);

  const esRef = useRef<EventSource | null>(null);
  const mountedRef = useRef(true);
  const reconnectCountRef = useRef(0);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const staleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const graceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stableTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const keepAliveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const realStatusRef = useRef<SseConnectionStatus>("reconnecting");
  const wasEverConnectedRef = useRef(false);
  const lastHeartbeatRef = useRef<number>(Date.now());

  // ── Helpers ──
  const clearAllTimers = useCallback(() => {
    if (reconnectTimerRef.current) { clearTimeout(reconnectTimerRef.current); reconnectTimerRef.current = null; }
    if (staleTimerRef.current) { clearTimeout(staleTimerRef.current); staleTimerRef.current = null; }
    if (graceTimerRef.current) { clearTimeout(graceTimerRef.current); graceTimerRef.current = null; }
    if (stableTimerRef.current) { clearTimeout(stableTimerRef.current); stableTimerRef.current = null; }
    if (keepAliveTimerRef.current) { clearTimeout(keepAliveTimerRef.current); keepAliveTimerRef.current = null; }
  }, []);

  const getReconnectDelay = useCallback((): number => {
    const idx = Math.min(reconnectCountRef.current, RECONNECT_DELAYS.length - 1);
    const base = RECONNECT_DELAYS[idx];
    const jitter = Math.random() * 1500;
    return base + jitter;
  }, []);

  const resetStaleTimer = useCallback(() => {
    if (staleTimerRef.current) clearTimeout(staleTimerRef.current);
    staleTimerRef.current = setTimeout(() => {
      if (!mountedRef.current) return;
      // No events for STALE_TIMEOUT_MS — connection is probably dead
      if (realStatusRef.current === "connected") {
        console.log("[SSE-Provider] Connection stale — no events for", STALE_TIMEOUT_MS / 1000, "s");
        transitionTo("reconnecting");
        scheduleReconnect();
      }
    }, STALE_TIMEOUT_MS);
  }, []);

  // V0.2.19: Keep-alive ping — if no heartbeat received, verify server is alive
  const startKeepAliveCheck = useCallback(() => {
    if (keepAliveTimerRef.current) clearTimeout(keepAliveTimerRef.current);
    keepAliveTimerRef.current = setInterval(async () => {
      if (!mountedRef.current) return;
      const sinceLastHeartbeat = Date.now() - lastHeartbeatRef.current;
      if (sinceLastHeartbeat > KEEPALIVE_CHECK_MS && realStatusRef.current === "connected") {
        // No heartbeat for 15s — ping server to check if it's alive
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 5000);
          const res = await fetch("/api/sse/ping", { signal: controller.signal });
          clearTimeout(timeout);
          if (res.ok) {
            // Server is alive but SSE stream may be broken — force reconnect
            console.log("[SSE-Provider] Keep-alive: server alive but SSE stale — reconnecting");
            transitionTo("reconnecting");
            scheduleReconnect();
          }
        } catch {
          // Server unreachable — let stale timer handle it
          console.log("[SSE-Provider] Keep-alive: server unreachable");
        }
      }
    }, KEEPALIVE_CHECK_MS) as unknown as ReturnType<typeof setTimeout>;
  }, []);

  // V0.2.21: SSE state change tracking — log all transitions to error log
  const submitError = trpc.errorLogs.submit.useMutation();
  const submitErrorRef = useRef(submitError);
  submitErrorRef.current = submitError;
  const prevStatusRef = useRef<SseConnectionStatus>("reconnecting");

  const logSseStateChange = useCallback((from: SseConnectionStatus, to: SseConnectionStatus) => {
    // Only log meaningful transitions (not initial reconnecting→reconnecting)
    if (from === to) return;
    const severity = to === "disconnected" ? "high" : to === "reconnecting" ? "medium" : "low";
    const message = `SSE state: ${from} → ${to}${reconnectCountRef.current > 0 ? ` (attempt ${reconnectCountRef.current})` : ''}`;
    console.log(`[SSE-Tracker] ${message}`);
    try {
      submitErrorRef.current.mutate({
        errorText: message,
        severity: severity as any,
        source: "server-cron",
        context: JSON.stringify({
          type: "sse-state-change",
          from,
          to,
          reconnectAttempts: reconnectCountRef.current,
          timestamp: Date.now(),
          lastHeartbeat: lastHeartbeatRef.current,
          wasEverConnected: wasEverConnectedRef.current,
        }),
      });
    } catch {
      // Don't let tracking errors break SSE
    }
  }, []);

  const transitionTo = useCallback((newStatus: SseConnectionStatus) => {
    if (!mountedRef.current) return;
    const prevStatus = prevStatusRef.current;
    realStatusRef.current = newStatus;
    // Track state changes
    if (prevStatus !== newStatus) {
      logSseStateChange(prevStatus, newStatus);
      prevStatusRef.current = newStatus;
    }

    if (newStatus === "connected") {
      // Clear grace/reconnect timers
      if (graceTimerRef.current) { clearTimeout(graceTimerRef.current); graceTimerRef.current = null; }
      if (reconnectTimerRef.current) { clearTimeout(reconnectTimerRef.current); reconnectTimerRef.current = null; }
      if (stableTimerRef.current) { clearTimeout(stableTimerRef.current); stableTimerRef.current = null; }
      reconnectCountRef.current = 0;
      setReconnectAttempts(0);

      // Wait CONNECT_STABLE_MS before showing "connected" to avoid flicker
      stableTimerRef.current = setTimeout(() => {
        if (!mountedRef.current) return;
        if (realStatusRef.current === "connected") {
          wasEverConnectedRef.current = true;
          setConnectionStatus("connected");
        }
      }, CONNECT_STABLE_MS);
    } else if (newStatus === "disconnected") {
      if (stableTimerRef.current) { clearTimeout(stableTimerRef.current); stableTimerRef.current = null; }
      if (wasEverConnectedRef.current) {
        // Show "reconnecting" immediately, then "disconnected" after grace period
        setConnectionStatus("reconnecting");
        if (graceTimerRef.current) clearTimeout(graceTimerRef.current);
        graceTimerRef.current = setTimeout(() => {
          if (!mountedRef.current) return;
          if (realStatusRef.current !== "connected") {
            setConnectionStatus("disconnected");
          }
        }, DISCONNECT_GRACE_MS);
      } else {
        setConnectionStatus("reconnecting");
      }
    } else {
      // reconnecting
      if (stableTimerRef.current) { clearTimeout(stableTimerRef.current); stableTimerRef.current = null; }
      if (!wasEverConnectedRef.current) {
        setConnectionStatus("reconnecting");
      }
      // V0.2.19: When reconnecting, show yellow but don't show red until grace period
      if (wasEverConnectedRef.current) {
        setConnectionStatus("reconnecting");
      }
    }
  }, []);

  const scheduleReconnect = useCallback(() => {
    if (reconnectTimerRef.current) { clearTimeout(reconnectTimerRef.current); reconnectTimerRef.current = null; }
    // Close existing connection before reconnecting
    if (esRef.current) {
      try { esRef.current.close(); } catch { /* ignore */ }
      esRef.current = null;
    }
    const delay = getReconnectDelay();
    console.log(`[SSE-Provider] Scheduling reconnect in ${Math.round(delay)}ms (attempt ${reconnectCountRef.current + 1})`);
    reconnectTimerRef.current = setTimeout(() => {
      if (mountedRef.current) connect();
    }, delay);
  }, []);

  const onEvent = useCallback(() => {
    const now = Date.now();
    setLastEventTime(now);
    lastHeartbeatRef.current = now;
    resetStaleTimer();
    if (realStatusRef.current !== "connected") {
      transitionTo("connected");
    }
  }, []);

  const connect = useCallback(() => {
    if (!mountedRef.current) return;

    // Close existing connection
    if (esRef.current) {
      try { esRef.current.close(); } catch { /* ignore */ }
      esRef.current = null;
    }

    transitionTo("reconnecting");
    reconnectCountRef.current++;
    setReconnectAttempts(reconnectCountRef.current);

    try {
      const sseUrl = `${window.location.origin}/api/sse`;
      const es = new EventSource(sseUrl);
      esRef.current = es;

      es.onopen = () => {
        if (!mountedRef.current) return;
        console.log("[SSE-Provider] Connection opened");
        transitionTo("connected");
        lastHeartbeatRef.current = Date.now();
        resetStaleTimer();
      };

      es.addEventListener("connected", () => {
        if (!mountedRef.current) return;
        onEvent();
      });

      // V0.2.19: Listen for named heartbeat events from server
      es.addEventListener("heartbeat", () => {
        if (!mountedRef.current) return;
        lastHeartbeatRef.current = Date.now();
        resetStaleTimer();
        // Don't call full onEvent() to avoid unnecessary state updates
        if (realStatusRef.current !== "connected") {
          transitionTo("connected");
        }
      });

      es.addEventListener("agent-health", (event) => {
        if (!mountedRef.current) return;
        onEvent();
        try {
          const data = JSON.parse(event.data);
          setHealthData(data);
        } catch (err) {
          console.warn("[SSE-Provider] Failed to parse agent-health:", err);
        }
      });

      es.addEventListener("notification", (event) => {
        if (!mountedRef.current) return;
        onEvent();
        // Dispatch for useRealtimeNotifications and other consumers
        try {
          window.dispatchEvent(new CustomEvent("sona-notification", { detail: event.data }));
          const data = JSON.parse(event.data);
          if (data?.type === "job-completed" || data?.jobId) {
            window.dispatchEvent(new MessageEvent("sona-job-completed", { data: event.data }));
          }
        } catch {
          // Ignore parse errors
        }
      });

      es.addEventListener("job-completed", (event) => {
        if (!mountedRef.current) return;
        onEvent();
        window.dispatchEvent(new MessageEvent("sona-job-completed", { data: event.data }));
      });

      es.onerror = () => {
        if (!mountedRef.current) return;
        if (es.readyState === EventSource.CLOSED) {
          console.log("[SSE-Provider] Connection closed by server/proxy");
          transitionTo("disconnected");
          scheduleReconnect();
        } else {
          // CONNECTING — browser is auto-reconnecting
          // V0.2.19: Don't transition to "reconnecting" immediately — let browser try first
          // Only show reconnecting if the browser's auto-reconnect also fails
          setTimeout(() => {
            if (!mountedRef.current) return;
            if (es.readyState !== EventSource.OPEN) {
              transitionTo("reconnecting");
            }
          }, 2000);
        }
      };
    } catch (err) {
      console.warn("[SSE-Provider] Failed to create EventSource:", err);
      transitionTo("disconnected");
      scheduleReconnect();
    }
  }, []);

  // ── Lifecycle ──
  useEffect(() => {
    mountedRef.current = true;
    connect();
    startKeepAliveCheck();

    return () => {
      mountedRef.current = false;
      clearAllTimers();
      if (esRef.current) {
        try { esRef.current.close(); } catch { /* ignore */ }
        esRef.current = null;
      }
    };
  }, []);

  return (
    <SseContext.Provider value={{ connectionStatus, healthData, lastEventTime, reconnectAttempts }}>
      {children}
    </SseContext.Provider>
  );
}
