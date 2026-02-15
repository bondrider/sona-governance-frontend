/**
 * useAsyncJob — DB-backed async job hook for long-running LLM calls.
 *
 * V0.2.14: DB-BACKED ASYNC — definitive solution for Manus.space proxy timeout.
 *
 * Flow:
 * 1. submit() calls the mutation which returns { jobId } in <2s (within proxy timeout)
 * 2. The hook polls trpc.jobs.poll every 3s to check job status in the DB
 * 3. When status is 'completed', extracts the result
 * 4. When status is 'failed', shows the error
 *
 * Why this works:
 * - Submit response is <2s (well within 30s proxy timeout)
 * - Poll requests are <1s (simple DB read)
 * - LLM runs in server background, writes result to DB when done
 * - Jobs survive server restarts (persisted in MySQL)
 *
 * Usage:
 *   const job = useAsyncJob<ResultType>();
 *   job.submit(() => trpc.aiInsights.analyze.mutateAsync({ focusArea: 'all' }));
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
];

const POLL_INTERVAL = 3000; // 3 seconds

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

  const utils = trpc.useUtils();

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
    if (progressTimerRef.current) clearInterval(progressTimerRef.current);

    progressTimerRef.current = setInterval(() => {
      progressIndexRef.current = Math.min(
        progressIndexRef.current + 1,
        PROGRESS_MESSAGES.length - 1
      );
      setState((prev) => ({
        ...prev,
        progress: PROGRESS_MESSAGES[progressIndexRef.current],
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
          setState({
            data: null,
            isLoading: false,
            error: result.error || "Analysis failed. Please try again.",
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
          errorMessage.includes("504")
        ) {
          errorMessage =
            "The server is temporarily busy. Please try again in 30 seconds.";
        } else if (errorMessage.includes("Rate exceeded")) {
          errorMessage =
            "Rate limit reached. Please wait 30 seconds and try again.";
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
