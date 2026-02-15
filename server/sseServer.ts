/**
 * SSE Server — Server-Sent Events for real-time updates.
 *
 * Replaces WebSocket for production compatibility. SSE uses standard HTTP,
 * works through ALL reverse proxies (Cloudflare, Nginx, Manus.space),
 * and has built-in auto-reconnection in the browser's EventSource API.
 *
 * Channels:
 *   - agent-health: Railway deployment health data (polled every 30s)
 *   - notification: Real-time comment/task events
 *
 * Sprint: S10 — Quality, Observability & Hardening
 * V0.2.10: Replace WS with SSE for production stability
 */

import type { Express, Request, Response } from "express";
import { setJobBroadcastFn, startJobCleanupInterval } from "./dbJobQueue";

// ── Types ──
export interface SseNotification {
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

// ── State ──
const clients: Set<Response> = new Set();
let healthInterval: ReturnType<typeof setInterval> | null = null;
let lastHealthData: any = null;

const RAILWAY_HEALTH_URL = "https://web-production-d93a.up.railway.app/api/health";
const POLL_INTERVAL_MS = 30_000; // 30 seconds
const HEARTBEAT_INTERVAL_MS = 10_000; // 10s heartbeat — must be < proxy idle timeout (~30-40s)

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
 * Send an SSE event to a single client
 */
function sendEvent(res: Response, event: string, data: any): boolean {
  try {
    res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
    return true;
  } catch {
    return false;
  }
}

/**
 * Broadcast an event to all connected SSE clients
 */
export function broadcastEvent(event: string, data: any) {
  const dead: Response[] = [];

  clients.forEach((client) => {
    if (!sendEvent(client, event, data)) {
      dead.push(client);
    }
  });

  // Clean up dead connections
  dead.forEach((client) => {
    clients.delete(client);
  });

  if (clients.size > 0) {
    console.log(`[SSE] Broadcast ${event} to ${clients.size} client(s)`);
  }
}

/**
 * Broadcast health data to all connected SSE clients
 */
function broadcastHealth(data: any) {
  broadcastEvent("agent-health", data);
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

  console.log(`[SSE] Health polling started (interval: ${POLL_INTERVAL_MS / 1000}s)`);
}

/**
 * Register SSE endpoint on the Express app.
 *
 * GET /api/sse — establishes an SSE connection.
 * Headers ensure the connection stays open through proxies:
 *   - Content-Type: text/event-stream
 *   - Cache-Control: no-cache (prevents proxy caching)
 *   - X-Accel-Buffering: no (disables Nginx buffering)
 *   - Connection: keep-alive
 */
export function initSseServer(app: Express): void {
  app.get("/api/sse", (req: Request, res: Response) => {
    // Set SSE headers — critical for proxy compatibility
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no", // Nginx/proxy: don't buffer
      "Access-Control-Allow-Origin": "*",
    });

    // Flush headers immediately
    res.flushHeaders();

    // Tell browser to reconnect after 5s if connection drops
    res.write(`retry: 5000\n\n`);

    // Send initial connection event
    sendEvent(res, "connected", { timestamp: Date.now() });

    // Send last known health data immediately
    if (lastHealthData) {
      sendEvent(res, "agent-health", lastHealthData);
    }

    // Register client
    clients.add(res);
    console.log(`[SSE] Client connected (total: ${clients.size})`);

    // Heartbeat to keep connection alive through proxies
    // V0.2.19: Send as named event so client can react (not just SSE comment)
    const heartbeat = setInterval(() => {
      try {
        // Send both a comment (for proxy keep-alive) and a named event (for client detection)
        res.write(`:heartbeat ${Date.now()}\n\n`);
        sendEvent(res, "heartbeat", { ts: Date.now() });
      } catch {
        clearInterval(heartbeat);
        clients.delete(res);
      }
    }, HEARTBEAT_INTERVAL_MS);

    // Clean up on disconnect
    req.on("close", () => {
      clearInterval(heartbeat);
      clients.delete(res);
      console.log(`[SSE] Client disconnected (total: ${clients.size})`);
    });
  });

  // V0.2.19: Keep-alive ping endpoint — client can call this to verify server is alive
  app.get("/api/sse/ping", (_req: Request, res: Response) => {
    res.json({ ok: true, ts: Date.now(), clients: clients.size });
  });

  // Start health polling
  startHealthPolling();

  // Wire up job completion broadcast so dbJobQueue can notify SSE clients
  setJobBroadcastFn(broadcastEvent);

  // Start periodic stale job cleanup
  startJobCleanupInterval();

  console.log("[SSE] Server initialized (endpoint: /api/sse)");
}

/**
 * Get the last known health data (for tRPC fallback)
 */
export function getLastHealthData(): any {
  return lastHealthData;
}

/**
 * Broadcast a real-time notification to all connected SSE clients.
 * Called from tRPC mutations (comments, task status) to push instant updates.
 *
 * Architecture: Fire-and-forget — notification delivery is best-effort.
 * Clients that miss a notification will catch up via tRPC query invalidation.
 */
export function broadcastNotification(notification: SseNotification): void {
  broadcastEvent("notification", notification);
}

/**
 * Get the number of connected SSE clients (for monitoring)
 */
export function getSseClientCount(): number {
  return clients.size;
}
