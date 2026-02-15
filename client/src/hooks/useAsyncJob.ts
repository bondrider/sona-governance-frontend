/**
 * useAsyncJob — Resilient mutation wrapper for long-running LLM calls.
 *
 * V0.2.13: SIMPLIFIED — eliminated async job queue + polling pattern.
 * Root cause: in-memory job queue lost jobs on deploy restart → "Job not found"
 *
 * New approach (Linus Torvalds: "Keep it simple"):
 * 1. Calls the mutation directly (synchronous on server)
 * 2. The resilientFetch wrapper in main.tsx handles proxy 502/503/504 retries
 * 3. Shows progress messages during the wait
 * 4. If it fails, shows a clear error with retry button
 *
 * Usage:
 *   const job = useAsyncJob<ResultType>();
 *   job.submit(() => trpc.aiInsights.analyze.mutateAsync({ focusArea: 'all' }));
 */

import { useState, useCallback, useRef, useEffect } from "react";

interface AsyncJobState<T> {
  data: T | null;
  isLoading: boolean;
  error: string | null;
  progress: string | null;
  jobId: string | null;
  status: "idle" | "submitting" | "processing" | "completed" | "failed";
}

interface UseAsyncJobReturn<T> extends AsyncJobState<T> {
  submit: (mutationFn: () => Promise<T>) => void;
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

export function useAsyncJob<T = any>(): UseAsyncJobReturn<T> {
  const [state, setState] = useState<AsyncJobState<T>>({
    data: null,
    isLoading: false,
    error: null,
    progress: null,
    jobId: null,
    status: "idle",
  });

  const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const progressIndexRef = useRef(0);
  const abortRef = useRef(false);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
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
    }, 8000); // Update message every 8 seconds
  }, []);

  const stopProgressMessages = useCallback(() => {
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
  }, []);

  const submit = useCallback(
    async (mutationFn: () => Promise<T>) => {
      abortRef.current = false;
      stopProgressMessages();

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
        // Direct synchronous call — resilientFetch handles proxy retries
        const result = await mutationFn();

        if (abortRef.current) return;

        stopProgressMessages();
        setState({
          data: result,
          isLoading: false,
          error: null,
          progress: "Completed",
          jobId: null,
          status: "completed",
        });
      } catch (err: any) {
        if (abortRef.current) return;

        stopProgressMessages();

        // Parse error message for user-friendly display
        let errorMessage = err.message || "Analysis failed. Please try again.";

        // Detect proxy timeout errors
        if (
          errorMessage.includes("Service Unavailable") ||
          errorMessage.includes("502") ||
          errorMessage.includes("503") ||
          errorMessage.includes("504")
        ) {
          errorMessage =
            "The analysis server is temporarily busy. The proxy timed out. Please try again in 30 seconds.";
        } else if (errorMessage.includes("Rate exceeded")) {
          errorMessage =
            "Rate limit reached. Please wait 30 seconds and try again.";
        } else if (
          errorMessage.includes("Unexpected token") ||
          errorMessage.includes("Unexpected end of JSON")
        ) {
          errorMessage =
            "Connection interrupted during analysis. Please try again.";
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
    [startProgressMessages, stopProgressMessages]
  );

  const reset = useCallback(() => {
    abortRef.current = true;
    stopProgressMessages();
    setState({
      data: null,
      isLoading: false,
      error: null,
      progress: null,
      jobId: null,
      status: "idle",
    });
  }, [stopProgressMessages]);

  return {
    ...state,
    submit,
    reset,
  };
}
