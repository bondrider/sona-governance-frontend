/**
 * WsStatusIndicator — Real-time WebSocket connection status indicator.
 *
 * Shows a small coloured dot with tooltip:
 *   - Green pulsing dot = connected
 *   - Red dot = disconnected
 *   - Yellow pulsing dot = reconnecting
 *
 * IMPORTANT: Uses /api/ws path because the Manus hosting proxy only
 * forwards /api/* requests to the Node.js server. Non-API paths are
 * served as static HTML by Cloudflare, which breaks WebSocket upgrades.
 *
 * Sprint: ST4 — Collaboration & Notifications
 * Sprint: S10 — Quality, Observability & Hardening
 */

import { useEffect, useRef, useState } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Wifi, WifiOff } from "lucide-react";

type WsStatus = "connected" | "disconnected" | "reconnecting";

export function WsStatusIndicator() {
  const [status, setStatus] = useState<WsStatus>("reconnecting");
  const wsRef = useRef<WebSocket | null>(null);
  const mountedRef = useRef(true);
  const retryRef = useRef(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    mountedRef.current = true;

    function connect() {
      if (!mountedRef.current) return;

      // CRITICAL: Use /api/ws path — Manus proxy only forwards /api/* to Node.js
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}/api/ws`;

      setStatus("reconnecting");

      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          if (!mountedRef.current) return;
          setStatus("connected");
          retryRef.current = 0;
        };

        ws.onclose = () => {
          if (!mountedRef.current) return;
          wsRef.current = null;
          setStatus("disconnected");

          // Auto-reconnect with exponential backoff (max 30s)
          const delay = Math.min(3000 * Math.pow(1.5, retryRef.current), 30000);
          retryRef.current++;
          retryTimerRef.current = setTimeout(() => {
            if (mountedRef.current) {
              setStatus("reconnecting");
              connect();
            }
          }, delay);
        };

        ws.onerror = () => {
          // onclose will fire after onerror
        };

        // Keep-alive: listen for any message to confirm connection is alive
        ws.onmessage = () => {
          if (!mountedRef.current) return;
          if (status !== "connected") setStatus("connected");
        };
      } catch {
        setStatus("disconnected");
      }
    }

    connect();

    return () => {
      mountedRef.current = false;
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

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

  const config = statusConfig[status];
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
