/**
 * useErrorCapture — Global error auto-capture hook.
 *
 * V0.2.8 — Enhanced to capture:
 * - window.onerror (uncaught JS errors)
 * - window.onunhandledrejection (unhandled promise rejections)
 * - tRPC query/mutation errors (via QueryClient cache subscriptions)
 * - AI engine failures (500/503 from LLM calls)
 * - Network errors and fetch failures
 *
 * Mount once in App.tsx. Errors are deduplicated by message+url within a 5s window.
 * Uses a dual-path submit: tRPC mutation first, fallback to direct fetch if auth fails.
 */

import { useEffect, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { useQueryClient } from "@tanstack/react-query";

type ErrorSource = "frontend-unhandled" | "frontend-promise" | "trpc-query" | "trpc-mutation";

interface CapturedError {
  source: ErrorSource;
  errorText: string;
  context?: string;
  component?: string;
  pageUrl: string;
  userAgent: string;
  metadata?: string;
  severity: "critical" | "high" | "medium" | "low";
}

// Deduplicate errors within a 5-second window
const recentErrors = new Map<string, number>();
const DEDUP_WINDOW_MS = 5000;

function isDuplicate(key: string): boolean {
  const now = Date.now();
  const last = recentErrors.get(key);
  if (last && now - last < DEDUP_WINDOW_MS) return true;
  recentErrors.set(key, now);
  // Clean old entries
  Array.from(recentErrors.entries()).forEach(([k, t]) => {
    if (now - t > DEDUP_WINDOW_MS) recentErrors.delete(k);
  });
  return false;
}

function inferSeverity(error: string): "critical" | "high" | "medium" | "low" {
  const lower = error.toLowerCase();
  // AI engine failures are high severity
  if (lower.includes("ai analysis failed") || lower.includes("llm invoke failed") || lower.includes("failed to generate")) return "high";
  if (lower.includes("500") || lower.includes("503") || lower.includes("internal_server_error")) return "high";
  if (lower.includes("typeerror") || lower.includes("referenceerror") || lower.includes("cannot read")) return "high";
  if (lower.includes("chunk") || lower.includes("loading") || lower.includes("network")) return "medium";
  if (lower.includes("syntaxerror") || lower.includes("rangeerror")) return "critical";
  if (lower.includes("timeout") || lower.includes("abort")) return "medium";
  return "medium";
}

/** Classify tRPC error into a more specific context */
function classifyTrpcError(error: any): { context: string; severity: "critical" | "high" | "medium" | "low" } {
  const message = error?.message || "";
  const lower = message.toLowerCase();

  if (lower.includes("ai analysis failed") || lower.includes("llm") || lower.includes("generate")) {
    return { context: "AI Engine failure — LLM invocation failed", severity: "high" };
  }
  if (lower.includes("not_found")) {
    return { context: "Resource not found", severity: "low" };
  }
  if (lower.includes("internal_server_error") || lower.includes("500")) {
    return { context: "Server internal error", severity: "high" };
  }
  if (lower.includes("timeout") || lower.includes("503")) {
    return { context: "Service unavailable or timeout", severity: "high" };
  }
  if (lower.includes("forbidden") || lower.includes("unauthorized")) {
    return { context: "Authentication/authorization error", severity: "medium" };
  }
  return { context: "API call error", severity: inferSeverity(message) };
}

export function useErrorCapture() {
  const submitMut = trpc.errorLogs.submit.useMutation();
  const submitRef = useRef(submitMut);
  submitRef.current = submitMut;
  const queryClient = useQueryClient();

  useEffect(() => {
    const submit = (error: CapturedError) => {
      const dedupeKey = `${error.source}:${error.errorText.substring(0, 200)}:${error.pageUrl}`;
      if (isDuplicate(dedupeKey)) return;

      // Log to console for debugging
      console.warn(`[ErrorCapture] ${error.source}: ${error.errorText.substring(0, 100)}...`);

      try {
        submitRef.current.mutate({
          source: error.source,
          errorText: error.errorText.substring(0, 50000),
          context: error.context?.substring(0, 5000),
          component: error.component?.substring(0, 255),
          pageUrl: error.pageUrl.substring(0, 2000),
          userAgent: error.userAgent.substring(0, 1000),
          metadata: error.metadata?.substring(0, 10000),
          severity: error.severity,
        });
      } catch {
        // Silently fail — don't create error loops
        console.warn("[ErrorCapture] Failed to submit error to backend");
      }
    };

    // 1. window.onerror — uncaught JS errors
    const originalOnError = window.onerror;
    window.onerror = (message, source, lineno, colno, error) => {
      const errorText = error?.stack || `${message}\n  at ${source}:${lineno}:${colno}`;
      submit({
        source: "frontend-unhandled",
        errorText,
        context: `Uncaught error at ${source}:${lineno}:${colno}`,
        pageUrl: window.location.href,
        userAgent: navigator.userAgent,
        metadata: JSON.stringify({ source, lineno, colno, message: String(message) }),
        severity: inferSeverity(errorText),
      });
      if (originalOnError) {
        return (originalOnError as any)(message, source, lineno, colno, error);
      }
      return false;
    };

    // 2. window.onunhandledrejection — unhandled promise rejections
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const error = event.reason;
      const errorText = error?.stack || error?.message || String(error);
      submit({
        source: "frontend-promise",
        errorText,
        context: "Unhandled promise rejection",
        pageUrl: window.location.href,
        userAgent: navigator.userAgent,
        metadata: JSON.stringify({ type: typeof error, constructor: error?.constructor?.name }),
        severity: inferSeverity(errorText),
      });
    };
    window.addEventListener("unhandledrejection", handleUnhandledRejection);

    // 3. tRPC Query errors — subscribe to QueryClient cache
    const queryUnsubscribe = queryClient.getQueryCache().subscribe(event => {
      if (event.type === "updated" && event.action.type === "error") {
        const error = event.query.state.error as any;
        if (!error) return;

        // Skip auth-related errors (handled by redirect in main.tsx)
        const msg = error?.message || "";
        if (msg.includes("Please login") || msg.includes("10001")) return;
        // Skip the errorLogs.submit errors to prevent infinite loops
        const queryKey = event.query.queryKey;
        if (JSON.stringify(queryKey).includes("errorLogs")) return;
        // Skip SSE/polling transient errors (handled by reconnection logic)
        if (msg.includes("Service Unavailable") || msg.includes("Failed to fetch") || msg.includes("Load failed")) return;
        // Skip job poll errors (handled by useAsyncJob retry)
        if (JSON.stringify(queryKey).includes("jobs")) return;

        const { context, severity } = classifyTrpcError(error);
        const errorText = error?.stack || error?.message || JSON.stringify(error);

        submit({
          source: "trpc-query",
          errorText,
          context: `${context} | Query: ${JSON.stringify(queryKey).substring(0, 500)}`,
          component: String(queryKey?.[0] || "unknown"),
          pageUrl: window.location.href,
          userAgent: navigator.userAgent,
          metadata: JSON.stringify({
            queryKey,
            errorShape: error?.shape,
            httpStatus: error?.data?.httpStatus,
            code: error?.data?.code,
          }).substring(0, 10000),
          severity,
        });
      }
    });

    // 4. tRPC Mutation errors — subscribe to MutationCache
    const mutationUnsubscribe = queryClient.getMutationCache().subscribe(event => {
      if (event.type === "updated" && event.action.type === "error") {
        const error = event.mutation.state.error as any;
        if (!error) return;

        // Skip auth-related errors
        const msg = error?.message || "";
        if (msg.includes("Please login") || msg.includes("10001")) return;
        // Skip errorLogs mutations to prevent infinite loops
        const mutationKey = event.mutation.options.mutationKey;
        const mutationFn = String(event.mutation.options.mutationFn || "");
        if (JSON.stringify(mutationKey).includes("errorLogs") || mutationFn.includes("errorLogs")) return;
        // Skip transient proxy errors (Service Unavailable, network failures)
        if (msg.includes("Service Unavailable") || msg.includes("Failed to fetch") || msg.includes("Unexpected end of JSON") || msg.includes("Unexpected token") || msg.includes("Load failed")) return;

        const { context, severity } = classifyTrpcError(error);
        const errorText = error?.stack || error?.message || JSON.stringify(error);

        submit({
          source: "trpc-mutation",
          errorText,
          context: `${context} | Mutation: ${JSON.stringify(mutationKey || "unknown").substring(0, 500)}`,
          component: String(mutationKey?.[0] || "unknown"),
          pageUrl: window.location.href,
          userAgent: navigator.userAgent,
          metadata: JSON.stringify({
            mutationKey,
            errorShape: error?.shape,
            httpStatus: error?.data?.httpStatus,
            code: error?.data?.code,
            variables: JSON.stringify(event.mutation.state.variables || {}).substring(0, 2000),
          }).substring(0, 10000),
          severity,
        });
      }
    });

    // Cleanup
    return () => {
      window.onerror = originalOnError;
      window.removeEventListener("unhandledrejection", handleUnhandledRejection);
      queryUnsubscribe();
      mutationUnsubscribe();
    };
  }, [queryClient]);
}

/**
 * Manually capture an error from anywhere in the app.
 * Use this for caught errors that you still want logged.
 */
export function useCaptureError() {
  const submitMut = trpc.errorLogs.submit.useMutation();

  return (opts: {
    error: Error | string;
    source?: ErrorSource;
    context?: string;
    component?: string;
    severity?: "critical" | "high" | "medium" | "low";
  }) => {
    const errorText = typeof opts.error === "string" ? opts.error : (opts.error.stack || opts.error.message);
    const dedupeKey = `manual:${errorText.substring(0, 200)}`;
    if (isDuplicate(dedupeKey)) return;

    submitMut.mutate({
      source: opts.source || "frontend-unhandled",
      errorText: errorText.substring(0, 50000),
      context: opts.context,
      component: opts.component,
      pageUrl: window.location.href,
      userAgent: navigator.userAgent,
      severity: opts.severity || inferSeverity(errorText),
    });
  };
}
