/**
 * useAgentWebSocket — Real-time Agent Health via shared SSE connection.
 *
 * V0.2.18: STABILIZATION — Now consumes the shared SseContext instead of
 * creating its own EventSource. This eliminates the dual-connection problem.
 *
 * Falls back to tRPC polling if SSE is disconnected for >30s.
 *
 * Sprint: S10 — Quality, Observability & Hardening
 */

import { useEffect, useState, useCallback } from "react";
import { trpc } from "@/lib/trpc";
import { useSseConnection, type SseConnectionStatus } from "@/contexts/SseContext";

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

/** After this many ms disconnected, fall back to polling */
const POLLING_FALLBACK_MS = 30_000;

function sseStatusToMode(status: SseConnectionStatus): ConnectionMode {
  if (status === "connected") return "sse";
  if (status === "reconnecting") return "connecting";
  return "connecting"; // disconnected also starts as "connecting" until polling kicks in
}

export function useAgentWebSocket(): UseAgentWebSocketReturn {
  const { connectionStatus, healthData: sseHealthData } = useSseConnection();
  const [localHealthData, setLocalHealthData] = useState<AgentHealthData | null>(null);
  const [connectionMode, setConnectionMode] = useState<ConnectionMode>("connecting");
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [usePolling, setUsePolling] = useState(false);

  // Track how long we've been disconnected
  useEffect(() => {
    const status = connectionStatus; // capture for closure
    if (status === "connected") {
      setUsePolling(false);
      setConnectionMode("sse");
      return;
    }

    // Start a timer — if still disconnected after POLLING_FALLBACK_MS, switch to polling
    const timer = setTimeout(() => {
      setUsePolling(true);
      setConnectionMode("polling");
    }, POLLING_FALLBACK_MS);

    setConnectionMode(sseStatusToMode(status));

    return () => clearTimeout(timer);
  }, [connectionStatus]);

  // Update local health data from SSE context
  useEffect(() => {
    if (sseHealthData) {
      setLocalHealthData(sseHealthData);
      setLastRefresh(new Date());
    }
  }, [sseHealthData]);

  // tRPC fallback query — only enabled when polling
  const fallbackQuery = trpc.agents.health.useQuery(undefined, {
    enabled: usePolling,
    refetchInterval: usePolling ? 30000 : false,
    staleTime: 10000,
  });

  // When fallback data arrives, update state
  useEffect(() => {
    if (usePolling && fallbackQuery.data) {
      setLocalHealthData(fallbackQuery.data as AgentHealthData);
      setLastRefresh(new Date());
    }
  }, [usePolling, fallbackQuery.data]);

  const manualRefresh = useCallback(() => {
    if (usePolling) {
      fallbackQuery.refetch();
    }
  }, [usePolling, fallbackQuery]);

  const isLoading = connectionMode === "connecting" && !localHealthData;

  return {
    healthData: localHealthData,
    connectionMode,
    isLoading,
    lastRefresh,
    manualRefresh,
  };
}
