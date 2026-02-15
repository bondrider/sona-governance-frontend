/**
 * useAsyncJob — DB-backed async job hook for long-running LLM calls.
 *
 * V0.2.18: STABILIZATION — Added:
 *   - SSE event listener for instant job completion (no more waiting for poll)
 *   - Better error messages for proxy timeouts and rate limits
 *   - Timeout display: shows elapsed time after 30s
 *   - Max poll duration: gives up after 150s with clear error
 *   - Handles "failed" status from server (job timed out on server side)
 *
 * Flow:
 * 1. submit() calls the mutation which returns { jobId } in <2s
 * 2. SSE "job-completed" event triggers immediate poll (instant result)
 * 3. Fallback: polls trpc.jobs.poll every 3s if SSE missed the event
 * 4. Hard timeout at 150s with user-friendly error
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
  "LLM is processing your request...",
  "Applying neuroscience, CAS theory, cybernetics...",
  "Analyzing sprint data across 8 scientific disciplines...",
  "Almost there — synthesizing insights...",
  "Finalizing analysis — this can take up to 60 seconds...",
  "Still working — complex analysis takes time...",
  "Server is processing — please wait...",
];

const POLL_INTERVAL = 3000; // 3 seconds
const MAX_POLL_DURATION = 150_000; // 150s — give up after this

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

  // ── SSE Event Listener ──
  // Listen for "sona-job-completed" events dispatched by SseContext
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

    window.addEventListener("sona-job-completed", handler);
    return () => window.removeEventListener("sona-job-completed", handler);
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
        setState({
          data: null,
          isLoading: false,
          error: "Analysis timed out after 2.5 minutes. The server may be under heavy load. Please try again.",
          progress: null,
          jobId,
          status: "failed",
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
          let errorMsg = result.error || "Analysis failed. Please try again.";
          // Make timeout errors more user-friendly
          if (errorMsg.includes("[Timeout]") || errorMsg.includes("timed out")) {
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
    [utils, stopTimers]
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
      }
    },
    [startProgressMessages, stopTimers, pollJob]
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
