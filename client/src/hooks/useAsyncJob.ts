/**
 * useAsyncJob — React hook for the async job polling pattern.
 *
 * Solves the Manus.space proxy 30s timeout by:
 * 1. Submitting a mutation that returns a jobId instantly (<2s)
 * 2. Polling the jobs.poll query every 3s until completed/failed
 * 3. Listening for SSE "job-completed" events for instant notification
 *
 * Usage:
 *   const { submit, data, isLoading, error, progress, reset } = useAsyncJob<ResultType>();
 *   submit(() => trpc.aiInsights.analyze.mutate({ focusArea: 'all' }));
 *
 * Sprint: S10 — Quality, Observability & Hardening
 * V0.2.11: Async job pattern for proxy timeout resilience
 */

import { useState, useCallback, useRef, useEffect } from "react";
import { trpc } from "@/lib/trpc";

const POLL_INTERVAL_MS = 3000; // Poll every 3 seconds

interface AsyncJobState<T> {
  /** The final result data (null until job completes) */
  data: T | null;
  /** True while job is pending/processing */
  isLoading: boolean;
  /** Error message if job failed */
  error: string | null;
  /** Progress message from the server */
  progress: string | null;
  /** Current job ID */
  jobId: string | null;
  /** Current job status */
  status: "idle" | "submitting" | "pending" | "processing" | "completed" | "failed";
}

interface UseAsyncJobReturn<T> extends AsyncJobState<T> {
  /** Submit a mutation that returns { jobId, status: 'submitted' } */
  submit: (mutationFn: () => Promise<{ jobId: string; status: string }>) => void;
  /** Reset state to idle */
  reset: () => void;
}

export function useAsyncJob<T = any>(): UseAsyncJobReturn<T> {
  const [state, setState] = useState<AsyncJobState<T>>({
    data: null,
    isLoading: false,
    error: null,
    progress: null,
    jobId: null,
    status: "idle",
  });

  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const jobIdRef = useRef<string | null>(null);
  const trpcUtils = trpc.useUtils();

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };
  }, []);

  // Listen for SSE job-completed events for instant notification
  useEffect(() => {
    const handleSSE = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data);
        if (data.jobId && data.jobId === jobIdRef.current) {
          // Job completed via SSE — trigger immediate poll
          pollJobResult(data.jobId);
        }
      } catch {
        // Ignore parse errors
      }
    };

    // Try to listen on the existing SSE connection
    // The SSE EventSource is managed globally; we listen for custom events
    if (typeof window !== "undefined") {
      window.addEventListener("sona-job-completed", handleSSE as any);
    }

    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("sona-job-completed", handleSSE as any);
      }
    };
  }, []);

  const pollJobResult = useCallback(
    async (jobId: string) => {
      try {
        const result = await trpcUtils.jobs.poll.fetch({ jobId });

        if (!result || result.status === "not_found") {
          setState((prev) => ({
            ...prev,
            isLoading: false,
            error: "Job not found or expired. Please try again.",
            status: "failed",
          }));
          if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current);
            pollIntervalRef.current = null;
          }
          return;
        }

        if (result.status === "completed") {
          setState((prev) => ({
            ...prev,
            data: result.result as T,
            isLoading: false,
            error: null,
            progress: "Completed",
            status: "completed",
          }));
          if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current);
            pollIntervalRef.current = null;
          }
          return;
        }

        if (result.status === "failed") {
          setState((prev) => ({
            ...prev,
            isLoading: false,
            error: result.error || "Job failed. Please try again.",
            progress: null,
            status: "failed",
          }));
          if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current);
            pollIntervalRef.current = null;
          }
          return;
        }

        // Still processing — update progress
        setState((prev) => ({
          ...prev,
          progress: result.progress || "Processing...",
          status: result.status as any,
        }));
      } catch (err: any) {
        console.warn("[useAsyncJob] Poll error:", err.message);
        // Don't stop polling on transient errors — the proxy might have hiccupped
      }
    },
    [trpcUtils]
  );

  const startPolling = useCallback(
    (jobId: string) => {
      // Clear any existing poll
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }

      // Start polling
      pollIntervalRef.current = setInterval(() => {
        pollJobResult(jobId);
      }, POLL_INTERVAL_MS);

      // Also do an immediate first poll after a short delay
      setTimeout(() => pollJobResult(jobId), 1000);
    },
    [pollJobResult]
  );

  const submit = useCallback(
    async (mutationFn: () => Promise<{ jobId: string; status: string }>) => {
      // Clear previous state
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }

      setState({
        data: null,
        isLoading: true,
        error: null,
        progress: "Submitting request...",
        jobId: null,
        status: "submitting",
      });

      try {
        const response = await mutationFn();

        if (!response?.jobId) {
          throw new Error("Server did not return a job ID");
        }

        jobIdRef.current = response.jobId;

        setState((prev) => ({
          ...prev,
          jobId: response.jobId,
          progress: "Request submitted. Processing...",
          status: "pending",
        }));

        // Start polling for result
        startPolling(response.jobId);
      } catch (err: any) {
        setState({
          data: null,
          isLoading: false,
          error: err.message || "Failed to submit request",
          progress: null,
          jobId: null,
          status: "failed",
        });
      }
    },
    [startPolling]
  );

  const reset = useCallback(() => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
    jobIdRef.current = null;
    setState({
      data: null,
      isLoading: false,
      error: null,
      progress: null,
      jobId: null,
      status: "idle",
    });
  }, []);

  return {
    ...state,
    submit,
    reset,
  };
}
