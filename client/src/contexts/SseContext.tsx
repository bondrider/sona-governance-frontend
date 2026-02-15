/**
 * SseContext — Singleton SSE Connection Provider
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
const RECONNECT_DELAYS = [3000, 5000, 10000, 20000, 30000]; // Progressive backoff
const STALE_TIMEOUT_MS = 50_000; // 50s — slightly more than 3x heartbeat interval (10s server + 5s margin)
const CONNECT_STABLE_MS = 1500; // Must be connected 1.5s before we trust it
const DISCONNECT_GRACE_MS = 4000; // Grace period before showing "disconnected"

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
  const realStatusRef = useRef<SseConnectionStatus>("reconnecting");
  const wasEverConnectedRef = useRef(false);

  // ── Helpers ──
  const clearAllTimers = useCallback(() => {
    if (reconnectTimerRef.current) { clearTimeout(reconnectTimerRef.current); reconnectTimerRef.current = null; }
    if (staleTimerRef.current) { clearTimeout(staleTimerRef.current); staleTimerRef.current = null; }
    if (graceTimerRef.current) { clearTimeout(graceTimerRef.current); graceTimerRef.current = null; }
    if (stableTimerRef.current) { clearTimeout(stableTimerRef.current); stableTimerRef.current = null; }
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

  const transitionTo = useCallback((newStatus: SseConnectionStatus) => {
    if (!mountedRef.current) return;
    realStatusRef.current = newStatus;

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
    }
  }, []);

  const scheduleReconnect = useCallback(() => {
    if (reconnectTimerRef.current) { clearTimeout(reconnectTimerRef.current); reconnectTimerRef.current = null; }
    const delay = getReconnectDelay();
    console.log(`[SSE-Provider] Scheduling reconnect in ${Math.round(delay)}ms (attempt ${reconnectCountRef.current + 1})`);
    reconnectTimerRef.current = setTimeout(() => {
      if (mountedRef.current) connect();
    }, delay);
  }, []);

  const onEvent = useCallback(() => {
    setLastEventTime(Date.now());
    resetStaleTimer();
    if (realStatusRef.current !== "connected") {
      transitionTo("connected");
    }
  }, []);

  const connect = useCallback(() => {
    if (!mountedRef.current) return;

    // Close existing connection
    if (esRef.current) {
      esRef.current.close();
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
        resetStaleTimer();
      };

      es.addEventListener("connected", () => {
        if (!mountedRef.current) return;
        onEvent();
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
          transitionTo("reconnecting");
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

    return () => {
      mountedRef.current = false;
      clearAllTimers();
      if (esRef.current) {
        esRef.current.close();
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
