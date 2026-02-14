/**
 * WebSocket Server — Real-time Agent Health Broadcasting
 *
 * Architecture inspired by:
 * - Von Neumann: Event-driven architecture with minimal state
 * - Shannon: Efficient binary framing for low-latency updates
 * - Dijkstra: Clean separation of concerns (polling ↔ broadcasting)
 *
 * Sprint: S10 — Quality, Observability & Hardening
 *
 * The server polls Railway /api/health every 30s and broadcasts
 * the result to all connected WebSocket clients. This eliminates
 * N×30s HTTP requests (one per browser tab) and replaces them
 * with 1 server-side poll + N WebSocket pushes.
 */

import { WebSocketServer, WebSocket } from "ws";
import type { Server as HttpServer } from "http";

let wss: WebSocketServer | null = null;
let healthInterval: ReturnType<typeof setInterval> | null = null;
let lastHealthData: any = null;

// ── Notification types for real-time events ──
export interface WsNotification {
  type: 'comment-created' | 'comment-deleted' | 'task-status-changed';
  payload: {
    sprintId: string;
    taskId?: string;
    userName?: string;
    content?: string;
    newStatus?: string;
    previousStatus?: string;
    timestamp: number;
  };
}

const RAILWAY_HEALTH_URL = "https://web-production-d93a.up.railway.app/api/health";
const POLL_INTERVAL_MS = 30_000; // 30 seconds

/**
 * Fetch health data from Railway deployment
 */
async function fetchRailwayHealth(): Promise<any> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);

    const res = await fetch(RAILWAY_HEALTH_URL, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    clearTimeout(timeout);

    if (!res.ok) {
      return {
        status: "error",
        error: `HTTP ${res.status}: ${res.statusText}`,
        timestamp: Date.now(),
      };
    }

    const data = await res.json();
    return {
      ...data,
      status: data.status || "ok",
      timestamp: Date.now(),
    };
  } catch (err: any) {
    return {
      status: "error",
      error: err.message || "Connection failed",
      timestamp: Date.now(),
    };
  }
}

/**
 * Broadcast health data to all connected WebSocket clients
 */
function broadcastHealth(data: any) {
  if (!wss) return;

  const payload = JSON.stringify({ type: "agent-health", data });
  let sent = 0;

  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
      sent++;
    }
  });

  if (sent > 0) {
    console.log(`[WS] Broadcast agent-health to ${sent} client(s)`);
  }
}

/**
 * Initialize WebSocket server on the existing HTTP server.
 * Uses path /ws to avoid conflicts with tRPC and Vite HMR.
 */
export function initWebSocketServer(httpServer: HttpServer): WebSocketServer {
  wss = new WebSocketServer({
    server: httpServer,
    path: "/ws",
  });

  console.log("[WS] WebSocket server initialized on /ws");

  wss.on("connection", (ws) => {
    console.log(`[WS] Client connected (total: ${wss!.clients.size})`);

    // Send last known health data immediately on connect
    if (lastHealthData) {
      ws.send(JSON.stringify({ type: "agent-health", data: lastHealthData }));
    }

    ws.on("close", () => {
      console.log(`[WS] Client disconnected (total: ${wss!.clients.size})`);
    });

    ws.on("error", (err) => {
      console.warn("[WS] Client error:", err.message);
    });

    // Handle ping/pong for keepalive
    ws.on("pong", () => {
      (ws as any).isAlive = true;
    });
  });

  // Keepalive: ping all clients every 30s, terminate dead connections
  const keepaliveInterval = setInterval(() => {
    wss!.clients.forEach((ws) => {
      if ((ws as any).isAlive === false) {
        return ws.terminate();
      }
      (ws as any).isAlive = false;
      ws.ping();
    });
  }, 30_000);

  wss.on("close", () => {
    clearInterval(keepaliveInterval);
    if (healthInterval) clearInterval(healthInterval);
  });

  // Start server-side health polling
  startHealthPolling();

  return wss;
}

/**
 * Start polling Railway health endpoint and broadcasting results
 */
async function startHealthPolling() {
  // Fetch immediately on startup
  lastHealthData = await fetchRailwayHealth();
  broadcastHealth(lastHealthData);

  // Then poll every 30s
  healthInterval = setInterval(async () => {
    lastHealthData = await fetchRailwayHealth();
    broadcastHealth(lastHealthData);
  }, POLL_INTERVAL_MS);

  console.log(`[WS] Health polling started (interval: ${POLL_INTERVAL_MS / 1000}s)`);
}

/**
 * Get the current WebSocket server instance
 */
export function getWss(): WebSocketServer | null {
  return wss;
}

/**
 * Get the last known health data (for tRPC fallback)
 */
export function getLastHealthData(): any {
  return lastHealthData;
}

/**
 * Broadcast a real-time notification to all connected WebSocket clients.
 * Called from tRPC mutations (comments, task status) to push instant updates.
 *
 * Architecture: Fire-and-forget — notification delivery is best-effort.
 * Clients that miss a notification will catch up via tRPC query invalidation.
 */
export function broadcastNotification(notification: WsNotification): void {
  if (!wss) return;

  const payload = JSON.stringify({ type: 'notification', data: notification });
  let sent = 0;

  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
      sent++;
    }
  });

  if (sent > 0) {
    console.log(`[WS] Broadcast notification (${notification.type}) to ${sent} client(s)`);
  }
}
