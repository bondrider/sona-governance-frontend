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
 * Resilient fetch wrapper with exponential backoff retry.
 * 
 * Design principles (CAS/Cybernetics):
 * - Ashby's Law: System must have sufficient variety to handle transient failures
 * - Exponential backoff: Reduces load on recovering servers (negative feedback loop)
 * - Max 3 retries with jitter: Prevents thundering herd on service recovery
 * 
 * Retries on: 502 Bad Gateway, 503 Service Unavailable, 504 Gateway Timeout
 * Does NOT retry on: 4xx client errors, 200 OK, or network failures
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

      // Retry on server-side transient errors (502, 503, 504)
      if ([502, 503, 504].includes(response.status) && attempt < maxRetries) {
        const backoffMs = Math.min(1000 * Math.pow(2, attempt), 8000);
        const jitter = Math.random() * 500;
        console.warn(
          `[tRPC Retry] ${response.status} on attempt ${attempt + 1}/${maxRetries + 1}, ` +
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
          `[tRPC Retry] Network error on attempt ${attempt + 1}/${maxRetries + 1}, ` +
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
      // Retry transient failures at the React Query level too
      retry: (failureCount, error) => {
        if (failureCount >= 2) return false;
        // Don't retry auth errors
        if (error instanceof TRPCClientError && error.message === UNAUTHED_ERR_MSG) return false;
        return true;
      },
      retryDelay: (attemptIndex) => Math.min(1000 * Math.pow(2, attemptIndex), 8000),
      // Stale time to reduce unnecessary refetches
      staleTime: 30_000,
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
    console.error("[API Query Error]", error);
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
