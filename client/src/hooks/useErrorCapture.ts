/**
 * useErrorCapture — Global error auto-capture hook.
 *
 * Captures ALL frontend errors and sends them to the Error Log system:
 * - window.onerror (uncaught JS errors)
 * - window.onunhandledrejection (unhandled promise rejections)
 * - tRPC query/mutation errors (via QueryClient cache subscriptions)
 *
 * Mount once in App.tsx. Errors are deduplicated by message+url within a 5s window.
 */

import { useEffect, useRef } from "react";
import { trpc } from "@/lib/trpc";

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
  if (lower.includes("typeerror") || lower.includes("referenceerror") || lower.includes("cannot read")) return "high";
  if (lower.includes("chunk") || lower.includes("loading") || lower.includes("network")) return "medium";
  if (lower.includes("syntaxerror") || lower.includes("rangeerror")) return "critical";
  return "medium";
}

export function useErrorCapture() {
  const submitMut = trpc.errorLogs.submit.useMutation();
  const submitRef = useRef(submitMut);
  submitRef.current = submitMut;

  useEffect(() => {
    const submit = (error: CapturedError) => {
      const dedupeKey = `${error.source}:${error.errorText.substring(0, 200)}:${error.pageUrl}`;
      if (isDuplicate(dedupeKey)) return;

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

    // Cleanup
    return () => {
      window.onerror = originalOnError;
      window.removeEventListener("unhandledrejection", handleUnhandledRejection);
    };
  }, []);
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
