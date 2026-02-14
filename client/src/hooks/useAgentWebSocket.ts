/**
 * useAgentWebSocket — Real-time Agent Health via WebSocket
 *
 * Strategy: WebSocket-first with automatic tRPC polling fallback.
 * - Connects to ws://host/ws on mount
 * - Receives server-pushed health data every 30s
 * - Falls back to tRPC polling if WS fails after 3 retries
 * - Exposes connection status for UI indicator
 *
 * Sprint: S10 — Quality, Observability & Hardening
 */

import { useEffect, useRef, useState, useCallback } from "react";
import { trpc } from "@/lib/trpc";

export type ConnectionMode = "websocket" | "polling" | "connecting";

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
const RETRY_DELAY_MS = 3000;

export function useAgentWebSocket(): UseAgentWebSocketReturn {
  const [healthData, setHealthData] = useState<AgentHealthData | null>(null);
  const [connectionMode, setConnectionMode] = useState<ConnectionMode>("connecting");
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const wsRef = useRef<WebSocket | null>(null);
  const retriesRef = useRef(0);
  const mountedRef = useRef(true);

  // tRPC fallback query — only enabled when WebSocket is not connected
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

  const connectWebSocket = useCallback(() => {
    if (!mountedRef.current) return;

    // Build WebSocket URL from current page origin
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    // CRITICAL: Use /api/ws — Manus proxy only forwards /api/* to Node.js server
    const wsUrl = `${protocol}//${window.location.host}/api/ws`;

    setConnectionMode("connecting");

    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!mountedRef.current) return;
        console.log("[WS] Connected to agent health stream");
        setConnectionMode("websocket");
        retriesRef.current = 0;
      };

      ws.onmessage = (event) => {
        if (!mountedRef.current) return;
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === "agent-health" && msg.data) {
            setHealthData(msg.data);
            setLastRefresh(new Date());
          }
        } catch (err) {
          console.warn("[WS] Failed to parse message:", err);
        }
      };

      ws.onclose = () => {
        if (!mountedRef.current) return;
        console.log("[WS] Connection closed");
        wsRef.current = null;

        if (retriesRef.current < MAX_RETRIES) {
          retriesRef.current++;
          console.log(`[WS] Retry ${retriesRef.current}/${MAX_RETRIES} in ${RETRY_DELAY_MS}ms`);
          setTimeout(connectWebSocket, RETRY_DELAY_MS);
        } else {
          console.log("[WS] Max retries reached, falling back to tRPC polling");
          setConnectionMode("polling");
        }
      };

      ws.onerror = (err) => {
        console.warn("[WS] Error:", err);
        // onclose will handle retry logic
      };
    } catch (err) {
      console.warn("[WS] Failed to create WebSocket:", err);
      setConnectionMode("polling");
    }
  }, []);

  // Connect on mount, cleanup on unmount
  useEffect(() => {
    mountedRef.current = true;
    connectWebSocket();

    return () => {
      mountedRef.current = false;
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [connectWebSocket]);

  const manualRefresh = useCallback(() => {
    if (connectionMode === "polling") {
      fallbackQuery.refetch();
    }
    // For WebSocket mode, the server pushes data — manual refresh reconnects if needed
    if (connectionMode === "websocket" && wsRef.current?.readyState !== WebSocket.OPEN) {
      retriesRef.current = 0;
      connectWebSocket();
    }
  }, [connectionMode, fallbackQuery, connectWebSocket]);

  const isLoading = connectionMode === "connecting" && !healthData;

  return {
    healthData,
    connectionMode,
    isLoading,
    lastRefresh,
    manualRefresh,
  };
}
