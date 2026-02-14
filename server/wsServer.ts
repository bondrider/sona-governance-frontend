/**
 * WebSocket Server — Agent Health Monitoring + Real-time Notifications
 *
 * Uses `noServer` mode with manual upgrade routing to avoid conflicts
 * with Vite HMR WebSocket (which also listens on the same HTTP server).
 *
 * Upgrade routing:
 *   - Requests to /api/ws → our custom WebSocket server (production-compatible)
 *   - All other upgrade requests → passed through to Vite HMR
 *
 * IMPORTANT: The path MUST be under /api/ because the Manus hosting proxy
 * only forwards /api/* requests to the Node.js server. Non-API paths are
 * served as static HTML by Cloudflare, which breaks WebSocket upgrades.
 *
 * Sprint: S10 — Quality, Observability & Hardening
 */

import { WebSocketServer, WebSocket } from "ws";
import type { Server as HttpServer, IncomingMessage } from "http";
import type { Duplex } from "stream";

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
 *
 * Uses `noServer` mode + manual `upgrade` event routing so that:
 *   - Requests with URL path `/api/ws` are handled by our WS server
 *   - All other upgrade requests (e.g., Vite HMR on `/__vite_hmr` or `/`) pass through untouched
 *
 * This eliminates the "failed to connect to websocket" Vite HMR error
 * that occurs when two WebSocketServer instances both attach to the
 * same HTTP server via the `server` option.
 */
export function initWebSocketServer(httpServer: HttpServer): WebSocketServer {
  // Create WS server in noServer mode — we handle upgrades manually
  wss = new WebSocketServer({ noServer: true });

  console.log("[WS] WebSocket server initialized (noServer mode, path: /api/ws)");

  // Route upgrade requests: /api/ws → our server, everything else → Vite HMR
  // MUST use /api/ws path for production compatibility (Manus proxy only forwards /api/* to Node.js)
  httpServer.on("upgrade", (request: IncomingMessage, socket: Duplex, head: Buffer) => {
    const url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);

    if (url.pathname === "/api/ws") {
      wss!.handleUpgrade(request, socket, head, (ws) => {
        wss!.emit("connection", ws, request);
      });
    }
    // If not /ws, do nothing — let Vite's internal WS server handle it
  });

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
 * Get the WebSocket server instance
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
