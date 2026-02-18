/**
 * useAsyncJob — DB-backed async job hook for long-running LLM calls.
 *
 * V0.2.19: AI ERROR CAPTURE — Added:
 *   - Automatic error log submission when AI jobs fail (submit error, poll timeout, server failure)
 *   - Tagged as "AI Engine" source for easy filtering in Error Log
 *   - Includes jobId, elapsed time, and error details in metadata
 *
 * V0.2.18: STABILIZATION — Added:
 *   - SSE event listener for instant job completion (no more waiting for poll)
 *   - Better error messages for proxy timeouts and rate limits
 *   - Timeout display: shows elapsed time after 30s
 *   - Max poll duration: gives up after 360s with clear error
 *   - Handles "failed" status from server (job timed out on server side)
 *
 * Flow:
 * 1. submit() calls the mutation which returns { jobId } in <2s
 * 2. SSE "job-completed" event triggers immediate poll (instant result)
 * 3. Fallback: polls trpc.jobs.poll every 3s if SSE missed the event
 * 4. Hard timeout at 360s with user-friendly error
 *
 * Sprint: ST3 — AI Engine Resilience & Proxy Timeout Fix
 */

import { useState, useCallback, useRef, useEffect } from "react";
import { trpc } from "@/lib/trpc";

interface AsyncJobState<T> {
  data: T | null;
  isLoading: boolean;
  error: string | null;
  progress: string | null;
  jobId: string | null;
  status: "idle" | "submitting" | "processing" | "completed" | "failed";
}

interface UseAsyncJobReturn<T> extends AsyncJobState<T> {
  submit: (mutationFn: () => Promise<{ jobId: string }>) => void;
  reset: () => void;
}

const PROGRESS_MESSAGES = [
  "Submitting to AEGIS-1...",
  "Calling AEGIS-1 LLM engine...",
  "Applying neuroscience, CAS theory, cybernetics...",
  "Analyzing sprint data across 8 scientific disciplines...",
  "Almost there — synthesizing insights...",
  "Finalizing analysis — this can take up to 2 minutes...",
  "Still working — complex analysis takes time...",
  "Server is processing — please wait...",
];

const POLL_INTERVAL = 3000; // 3 seconds
const MAX_POLL_DURATION = 360_000; // 360s (6min) — matches server's 300s job timeout + buffer

export function useAsyncJob<T = any>(): UseAsyncJobReturn<T> {
  const [state, setState] = useState<AsyncJobState<T>>({
    data: null,
    isLoading: false,
    error: null,
    progress: null,
    jobId: null,
    status: "idle",
  });

  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const progressIndexRef = useRef(0);
  const abortRef = useRef(false);
  const jobIdRef = useRef<string | null>(null);
  const startTimeRef = useRef<number>(0);

  const utils = trpc.useUtils();

  // V0.2.19: Error log submission for AI failures
  const submitErrorMut = trpc.errorLogs.submit.useMutation();
  const submitErrorRef = useRef(submitErrorMut);
  submitErrorRef.current = submitErrorMut;

  /**
   * V0.2.19: Report AI job failure to the error log.
   * This ensures all AI failures are visible in the Error Diagnostic Engine.
   */
  const reportAIError = useCallback((opts: {
    errorText: string;
    context: string;
    jobId?: string | null;
    elapsed?: number;
    severity?: "critical" | "high" | "medium" | "low";
  }) => {
    try {
      submitErrorRef.current.mutate({
        source: "trpc-mutation",
        errorText: opts.errorText.substring(0, 50000),
        context: `AI Engine failure: ${opts.context}`.substring(0, 5000),
        component: "AIInsightsPanel",
        pageUrl: window.location.href,
        userAgent: navigator.userAgent,
        metadata: JSON.stringify({
          jobId: opts.jobId,
          elapsedSeconds: opts.elapsed,
          type: "ai-engine-failure",
          timestamp: new Date().toISOString(),
        }).substring(0, 10000),
        severity: opts.severity || "high",
      });
    } catch {
      // Silently fail — don't create error loops
      console.warn("[useAsyncJob] Failed to report AI error to error log");
    }
  }, []);

  // ── SSE Event Listener ──
  // Listen for "quantum-job-completed" events dispatched by SseContext
  useEffect(() => {
    const handler = (event: Event) => {
      try {
        const data = typeof (event as MessageEvent).data === "string"
          ? JSON.parse((event as MessageEvent).data)
          : (event as MessageEvent).data;

        // Only react if this event is for our current job
        if (data?.jobId && data.jobId === jobIdRef.current) {
          console.log("[useAsyncJob] SSE notification for our job:", data.jobId, data.status);
          // Trigger an immediate poll to get the full result
          if (pollTimerRef.current) {
            clearTimeout(pollTimerRef.current);
            pollTimerRef.current = null;
          }
          pollJob(data.jobId);
        }
      } catch {
        // Ignore parse errors
      }
    };

    window.addEventListener("quantum-job-completed", handler);
    return () => window.removeEventListener("quantum-job-completed", handler);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      abortRef.current = true;
      if (pollTimerRef.current) {
        clearTimeout(pollTimerRef.current);
        pollTimerRef.current = null;
      }
      if (progressTimerRef.current) {
        clearInterval(progressTimerRef.current);
        progressTimerRef.current = null;
      }
    };
  }, []);

  const startProgressMessages = useCallback(() => {
    progressIndexRef.current = 0;
    startTimeRef.current = Date.now();
    if (progressTimerRef.current) clearInterval(progressTimerRef.current);

    progressTimerRef.current = setInterval(() => {
      progressIndexRef.current = Math.min(
        progressIndexRef.current + 1,
        PROGRESS_MESSAGES.length - 1
      );

      const elapsed = Math.round((Date.now() - startTimeRef.current) / 1000);
      const baseMsg = PROGRESS_MESSAGES[progressIndexRef.current];
      const timeInfo = elapsed > 30 ? ` (${elapsed}s elapsed)` : "";

      setState((prev) => ({
        ...prev,
        progress: baseMsg + timeInfo,
      }));
    }, 8000);
  }, []);

  const stopTimers = useCallback(() => {
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
    if (pollTimerRef.current) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const pollJob = useCallback(
    async (jobId: string) => {
      if (abortRef.current) return;

      // Check if we've exceeded max poll duration
      const elapsed = Date.now() - startTimeRef.current;
      if (elapsed > MAX_POLL_DURATION) {
        stopTimers();
        const errorMsg = "Analysis timed out after 6 minutes. The server may be under heavy load. Please try again.";
        setState({
          data: null,
          isLoading: false,
          error: errorMsg,
          progress: null,
          jobId,
          status: "failed",
        });
        // V0.2.19: Report timeout to error log
        reportAIError({
          errorText: `AI Analysis timed out — frontend poll exceeded ${MAX_POLL_DURATION / 1000}s limit`,
          context: "Frontend poll timeout — job may still be running on server",
          jobId,
          elapsed: Math.round(elapsed / 1000),
          severity: "high",
        });
        return;
      }

      try {
        const result = await utils.jobs.poll.fetch({ jobId });

        if (abortRef.current) return;

        if (result.status === "completed" && result.result) {
          stopTimers();
          setState({
            data: result.result as T,
            isLoading: false,
            error: null,
            progress: "Analysis complete",
            jobId,
            status: "completed",
          });
        } else if (result.status === "failed") {
          stopTimers();
          const rawError = result.error || "Analysis failed. Please try again.";
          let errorMsg = rawError;
          // Make timeout errors more user-friendly
          if (rawError.includes("[Timeout]") || rawError.includes("timed out")) {
            errorMsg = "The AI analysis took too long and was cancelled. This can happen with complex analyses. Please try again.";
          }
          setState({
            data: null,
            isLoading: false,
            error: errorMsg,
            progress: null,
            jobId,
            status: "failed",
          });
          // V0.2.19: Report server-side job failure to error log
          reportAIError({
            errorText: `AI Job failed: ${rawError}`,
            context: `Server-side job failure after ${Math.round(elapsed / 1000)}s`,
            jobId,
            elapsed: Math.round(elapsed / 1000),
            severity: rawError.includes("timed out") ? "high" : "critical",
          });
        } else if (result.status === "not_found") {
          stopTimers();
          setState({
            data: null,
            isLoading: false,
            error: "Job not found or expired. Please try again.",
            progress: null,
            jobId,
            status: "failed",
          });
          // V0.2.19: Report missing job to error log
          reportAIError({
            errorText: `AI Job not found: ${jobId}`,
            context: "Job disappeared from database — possible server restart or cleanup",
            jobId,
            elapsed: Math.round(elapsed / 1000),
            severity: "medium",
          });
        } else {
          // Still pending or processing — update progress from server if available
          if (result.progress) {
            setState((prev) => ({
              ...prev,
              progress: result.progress || prev.progress,
              status: "processing",
            }));
          }
          // Schedule next poll
          pollTimerRef.current = setTimeout(() => pollJob(jobId), POLL_INTERVAL);
        }
      } catch (err: any) {
        if (abortRef.current) return;

        // Network error during poll — retry silently (the job is still running on server)
        console.warn("[useAsyncJob] Poll error, retrying:", err.message);
        pollTimerRef.current = setTimeout(() => pollJob(jobId), POLL_INTERVAL * 2);
      }
    },
    [utils, stopTimers, reportAIError]
  );

  const submit = useCallback(
    async (mutationFn: () => Promise<{ jobId: string }>) => {
      abortRef.current = false;
      stopTimers();
      jobIdRef.current = null;

      setState({
        data: null,
        isLoading: true,
        error: null,
        progress: PROGRESS_MESSAGES[0],
        jobId: null,
        status: "submitting",
      });

      startProgressMessages();

      try {
        // Step 1: Submit the job — returns { jobId } in <2s
        const { jobId } = await mutationFn();

        if (abortRef.current) return;

        jobIdRef.current = jobId;
        setState((prev) => ({
          ...prev,
          jobId,
          status: "processing",
          progress: "Job submitted — waiting for AEGIS-1...",
        }));

        // Step 2: Start polling the DB for results
        // SSE will also trigger immediate poll when the job completes
        pollTimerRef.current = setTimeout(() => pollJob(jobId), POLL_INTERVAL);
      } catch (err: any) {
        if (abortRef.current) return;

        stopTimers();

        let errorMessage = err.message || "Failed to submit analysis. Please try again.";
        const rawError = errorMessage;

        // Detect proxy timeout errors on the submit call itself
        if (
          errorMessage.includes("Service Unavailable") ||
          errorMessage.includes("502") ||
          errorMessage.includes("503") ||
          errorMessage.includes("504") ||
          errorMessage.includes("Unexpected end of JSON") ||
          errorMessage.includes("Unexpected token")
        ) {
          errorMessage =
            "The server is temporarily busy. Please try again in 30 seconds.";
        } else if (errorMessage.includes("Rate exceeded")) {
          errorMessage =
            "Rate limit reached. Please wait 30 seconds and try again.";
        } else if (errorMessage.includes("Failed to execute 'json'")) {
          errorMessage =
            "Server returned an invalid response. Please try again.";
        }

        setState({
          data: null,
          isLoading: false,
          error: errorMessage,
          progress: null,
          jobId: null,
          status: "failed",
        });

        // V0.2.19: Report submit failure to error log
        reportAIError({
          errorText: `AI Job submit failed: ${rawError}`,
          context: "Failed to submit AI analysis job — possible proxy/server issue",
          jobId: null,
          elapsed: Math.round((Date.now() - startTimeRef.current) / 1000),
          severity: "high",
        });
      }
    },
    [startProgressMessages, stopTimers, pollJob, reportAIError]
  );

  const reset = useCallback(() => {
    abortRef.current = true;
    stopTimers();
    jobIdRef.current = null;
    setState({
      data: null,
      isLoading: false,
      error: null,
      progress: null,
      jobId: null,
      status: "idle",
    });
  }, [stopTimers]);

  return {
    ...state,
    submit,
    reset,
  };
}
