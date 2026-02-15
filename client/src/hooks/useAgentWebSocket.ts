/**
 * useAgentWebSocket — Real-time Agent Health via SSE (Server-Sent Events)
 *
 * V0.2.10: Switched from WebSocket to SSE for production compatibility.
 * SSE uses standard HTTP and works through all reverse proxies.
 *
 * Strategy: SSE-first with automatic tRPC polling fallback.
 * - Connects to /api/sse on mount
 * - Receives server-pushed health data every 30s via SSE
 * - Falls back to tRPC polling if SSE fails after 3 retries
 * - Exposes connection status for UI indicator
 *
 * Sprint: S10 — Quality, Observability & Hardening
 */

import { useEffect, useRef, useState, useCallback } from "react";
import { trpc } from "@/lib/trpc";

export type ConnectionMode = "sse" | "websocket" | "polling" | "connecting";

interface AgentHealthData {
  status: string;
  timestamp: number;
  error?: string;
  components?: Record<string, any>;
  [key: string]: any;
}

interface UseAgentWebSocketReturn {
  healthData: AgentHealthData | null;
  connectionMode: ConnectionMode;
  isLoading: boolean;
  lastRefresh: Date;
  manualRefresh: () => void;
}

const MAX_RETRIES = 3;

export function useAgentWebSocket(): UseAgentWebSocketReturn {
  const [healthData, setHealthData] = useState<AgentHealthData | null>(null);
  const [connectionMode, setConnectionMode] = useState<ConnectionMode>("connecting");
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const esRef = useRef<EventSource | null>(null);
  const retriesRef = useRef(0);
  const mountedRef = useRef(true);

  // tRPC fallback query — only enabled when SSE is not connected
  const fallbackQuery = trpc.agents.health.useQuery(undefined, {
    enabled: connectionMode === "polling",
    refetchInterval: connectionMode === "polling" ? 30000 : false,
    staleTime: 10000,
  });

  // When fallback data arrives, update state
  useEffect(() => {
    if (connectionMode === "polling" && fallbackQuery.data) {
      setHealthData(fallbackQuery.data as AgentHealthData);
      setLastRefresh(new Date());
    }
  }, [connectionMode, fallbackQuery.data]);

  const connectSSE = useCallback(() => {
    if (!mountedRef.current) return;

    // Close existing connection
    if (esRef.current) {
      esRef.current.close();
      esRef.current = null;
    }

    setConnectionMode("connecting");

    try {
      const sseUrl = `${window.location.origin}/api/sse`;
      const es = new EventSource(sseUrl);
      esRef.current = es;

      es.onopen = () => {
        if (!mountedRef.current) return;
        console.log("[SSE] Connected to agent health stream");
        setConnectionMode("sse");
        retriesRef.current = 0;
      };

      // Listen for agent-health events
      es.addEventListener("agent-health", (event) => {
        if (!mountedRef.current) return;
        try {
          const data = JSON.parse(event.data);
          setHealthData(data);
          setLastRefresh(new Date());
          // Ensure we're showing SSE mode
          if (connectionMode !== "sse") {
            setConnectionMode("sse");
          }
        } catch (err) {
          console.warn("[SSE] Failed to parse agent-health:", err);
        }
      });

      // Listen for connected event
      es.addEventListener("connected", () => {
        if (!mountedRef.current) return;
        setConnectionMode("sse");
        retriesRef.current = 0;
      });

      es.onerror = () => {
        if (!mountedRef.current) return;

        if (es.readyState === EventSource.CLOSED) {
          // EventSource gave up — handle manually
          console.log("[SSE] Connection closed");
          esRef.current = null;

          if (retriesRef.current < MAX_RETRIES) {
            retriesRef.current++;
            console.log(`[SSE] Retry ${retriesRef.current}/${MAX_RETRIES} in 5s`);
            setTimeout(connectSSE, 5000);
          } else {
            console.log("[SSE] Max retries reached, falling back to tRPC polling");
            setConnectionMode("polling");
          }
        }
        // If readyState is CONNECTING, EventSource is auto-reconnecting — do nothing
      };
    } catch (err) {
      console.warn("[SSE] Failed to create EventSource:", err);
      setConnectionMode("polling");
    }
  }, []);

  // Connect on mount, cleanup on unmount
  useEffect(() => {
    mountedRef.current = true;
    connectSSE();

    return () => {
      mountedRef.current = false;
      if (esRef.current) {
        esRef.current.close();
        esRef.current = null;
      }
    };
  }, [connectSSE]);

  const manualRefresh = useCallback(() => {
    if (connectionMode === "polling") {
      fallbackQuery.refetch();
    }
    // For SSE mode, reconnect if the connection is dead
    if (connectionMode === "sse" && esRef.current?.readyState === EventSource.CLOSED) {
      retriesRef.current = 0;
      connectSSE();
    }
  }, [connectionMode, fallbackQuery, connectSSE]);

  const isLoading = connectionMode === "connecting" && !healthData;

  return {
    healthData,
    connectionMode,
    isLoading,
    lastRefresh,
    manualRefresh,
  };
}
