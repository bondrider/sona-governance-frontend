/**
 * ConnectionStatusIndicator — Real-time connection status indicator.
 *
 * V0.2.18: STABILIZATION — Now consumes the shared SseContext instead of
 * creating its own EventSource. This eliminates the dual-connection problem
 * that caused SSE instability (green/yellow/red flickering).
 *
 * Shows a small coloured dot with tooltip:
 *   - Green pulsing dot = connected (SSE stream active)
 *   - Red dot = disconnected (after grace period)
 *   - Yellow pulsing dot = reconnecting
 *
 * Sprint: S10 — Quality, Observability & Hardening
 */

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Wifi, WifiOff } from "lucide-react";
import { useSseConnection } from "@/contexts/SseContext";

export function WsStatusIndicator() {
  const { connectionStatus, reconnectAttempts } = useSseConnection();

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

  const config = statusConfig[connectionStatus];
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
