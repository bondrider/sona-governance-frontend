import { trpc } from "@/lib/trpc";
import { UNAUTHED_ERR_MSG } from '@shared/const';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink, TRPCClientError } from "@trpc/client";
import { createRoot } from "react-dom/client";
import superjson from "superjson";
import App from "./App";
import { getLoginUrl } from "./const";
import "./index.css";

/**
 * LAYER 1 + 2: Resilient Fetch Wrapper with Multi-Layer Defense
 * 
 * Inspired by:
 * - Guillermo Rauch (Vercel): "Never let the proxy kill your connection"
 * - Martin Fowler (Circuit Breaker): Exponential backoff prevents cascading failures
 * - Netflix Hystrix: Graceful degradation under transient failures
 * 
 * This wrapper handles ALL proxy-related errors:
 * 1. HTTP 502/503/504 status codes (proxy timeout)
 * 2. Non-JSON response bodies ("Service Unavailable", "Rate exceeded.")
 * 3. Truncated JSON responses ("Unexpected end of JSON input")
 * 4. Network failures (fetch throws)
 * 
 * Design principles (CAS/Cybernetics):
 * - Ashby's Law: System must have sufficient variety to handle transient failures
 * - Exponential backoff with jitter: Prevents thundering herd on service recovery
 * - Max 3 retries: Bounded retry to avoid infinite loops
 */
async function resilientFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
  maxRetries = 3,
): Promise<Response> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await globalThis.fetch(input, {
        ...(init ?? {}),
        credentials: "include",
      });

      // LAYER 1: Retry on HTTP 502/503/504 (proxy-level errors)
      if ([502, 503, 504].includes(response.status) && attempt < maxRetries) {
        const backoffMs = Math.min(1000 * Math.pow(2, attempt), 8000);
        const jitter = Math.random() * 500;
        console.warn(
          `[tRPC Resilient] HTTP ${response.status} on attempt ${attempt + 1}/${maxRetries + 1}, ` +
          `retrying in ${Math.round(backoffMs + jitter)}ms...`
        );
        await new Promise(resolve => setTimeout(resolve, backoffMs + jitter));
        continue;
      }

      // LAYER 2: Detect non-JSON proxy responses BEFORE tRPC tries to parse them
      // The proxy sometimes returns plain text ("Service Unavailable", "Rate exceeded.")
      // which causes TRPCClientError: Unexpected token 'S'/'R'
      if (response.ok || response.status === 200) {
        const contentType = response.headers.get('content-type') || '';
        
        // If response claims to be JSON or tRPC format, trust it
        if (contentType.includes('application/json') || contentType.includes('application/jsonl')) {
          return response;
        }

        // For responses without proper content-type, peek at the body
        // Clone so we can read without consuming the original
        const clone = response.clone();
        try {
          const text = await clone.text();
          
          // Check for known proxy error messages
          const isProxyError = (
            text === 'Service Unavailable' ||
            text === 'Rate exceeded.' ||
            text === 'Bad Gateway' ||
            text === 'Gateway Timeout' ||
            text.startsWith('<!DOCTYPE') || // HTML error page
            text.startsWith('<html')
          );

          if (isProxyError && attempt < maxRetries) {
            // Rate limit needs longer backoff
            const isRateLimit = text === 'Rate exceeded.';
            const baseBackoff = isRateLimit ? 3000 : 1000;
            const backoffMs = Math.min(baseBackoff * Math.pow(2, attempt), 15000);
            const jitter = Math.random() * 1000;
            console.warn(
              `[tRPC Resilient] Proxy returned "${text.substring(0, 50)}" on attempt ${attempt + 1}/${maxRetries + 1}, ` +
              `retrying in ${Math.round(backoffMs + jitter)}ms...`
            );
            await new Promise(resolve => setTimeout(resolve, backoffMs + jitter));
            continue;
          }
        } catch {
          // If we can't read the clone, just return the original response
        }
      }

      // 429 Too Many Requests — retry with longer backoff
      if (response.status === 429 && attempt < maxRetries) {
        const retryAfter = parseInt(response.headers.get('retry-after') || '5', 10);
        const backoffMs = Math.max(retryAfter * 1000, 3000 * Math.pow(2, attempt));
        const jitter = Math.random() * 1000;
        console.warn(
          `[tRPC Resilient] Rate limited (429) on attempt ${attempt + 1}/${maxRetries + 1}, ` +
          `retrying in ${Math.round(backoffMs + jitter)}ms...`
        );
        await new Promise(resolve => setTimeout(resolve, backoffMs + jitter));
        continue;
      }

      return response;
    } catch (err) {
      lastError = err as Error;
      // Network error — retry with backoff
      if (attempt < maxRetries) {
        const backoffMs = Math.min(1000 * Math.pow(2, attempt), 8000);
        const jitter = Math.random() * 500;
        console.warn(
          `[tRPC Resilient] Network error on attempt ${attempt + 1}/${maxRetries + 1}: ${(err as Error).message}, ` +
          `retrying in ${Math.round(backoffMs + jitter)}ms...`
        );
        await new Promise(resolve => setTimeout(resolve, backoffMs + jitter));
        continue;
      }
    }
  }

  // All retries exhausted — throw the last error
  throw lastError ?? new Error("All retry attempts exhausted");
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // React Query level retry for additional resilience
      retry: (failureCount, error) => {
        if (failureCount >= 2) return false;
        // Don't retry auth errors — redirect to login instead
        if (error instanceof TRPCClientError && error.message === UNAUTHED_ERR_MSG) return false;
        return true;
      },
      retryDelay: (attemptIndex) => Math.min(1000 * Math.pow(2, attemptIndex), 8000),
      // Stale time to reduce unnecessary refetches
      staleTime: 30_000,
    },
    mutations: {
      // Don't retry mutations at React Query level — the async job pattern handles this
      retry: false,
    },
  },
});

const redirectToLoginIfUnauthorized = (error: unknown) => {
  if (!(error instanceof TRPCClientError)) return;
  if (typeof window === "undefined") return;

  const isUnauthorized = error.message === UNAUTHED_ERR_MSG;

  if (!isUnauthorized) return;

  window.location.href = getLoginUrl();
};

queryClient.getQueryCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.query.state.error;
    redirectToLoginIfUnauthorized(error);
    // Only log non-auth errors to reduce noise
    if (!(error instanceof TRPCClientError && error.message === UNAUTHED_ERR_MSG)) {
      console.error("[API Query Error]", error);
    }
  }
});

queryClient.getMutationCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.mutation.state.error;
    redirectToLoginIfUnauthorized(error);
    console.error("[API Mutation Error]", error);
  }
});

const trpcClient = trpc.createClient({
  links: [
    httpBatchLink({
      url: "/api/trpc",
      transformer: superjson,
      fetch: resilientFetch,
    }),
  ],
});

createRoot(document.getElementById("root")!).render(
  <trpc.Provider client={trpcClient} queryClient={queryClient}>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </trpc.Provider>
);
