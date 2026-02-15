/**
 * Tests for the Async Job Queue — the core pattern that solves
 * the Manus.space proxy 30s timeout for LLM calls.
 *
 * Sprint: S10 — Quality, Observability & Hardening
 */

import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the SSE broadcastEvent before importing the module
vi.mock("./sseServer", () => ({
  broadcastEvent: vi.fn(),
}));

import { createJob, getJob, getActiveJobs, getQueueStats } from "./asyncJobQueue";
import { broadcastEvent } from "./sseServer";

describe("asyncJobQueue", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("createJob", () => {
    it("should return a job ID immediately", () => {
      const jobId = createJob("test.immediate", async () => {
        return { result: "ok" };
      });

      expect(jobId).toBeTruthy();
      expect(typeof jobId).toBe("string");
      expect(jobId.startsWith("job_")).toBe(true);
    });

    it("should create a job with pending/processing status", () => {
      const jobId = createJob("test.status", async () => {
        // Simulate a slow LLM call
        await new Promise((resolve) => setTimeout(resolve, 100));
        return { data: "test" };
      });

      const job = getJob(jobId);
      expect(job).not.toBeNull();
      // Job should be pending or processing (processing starts immediately)
      expect(["pending", "processing"]).toContain(job!.status);
      expect(job!.type).toBe("test.status");
      expect(job!.result).toBeNull();
      expect(job!.error).toBeNull();
    });

    it("should generate unique job IDs", () => {
      const ids = new Set<string>();
      for (let i = 0; i < 50; i++) {
        const id = createJob(`test.unique.${i}`, async () => "ok");
        ids.add(id);
      }
      expect(ids.size).toBe(50);
    });
  });

  describe("job lifecycle — success", () => {
    it("should complete a job and store the result", async () => {
      const expectedResult = {
        overallAssessment: "Test assessment",
        riskScore: 42,
        generatedAt: "2026-02-15T00:00:00Z",
      };

      const jobId = createJob("test.success", async () => {
        await new Promise((resolve) => setTimeout(resolve, 50));
        return expectedResult;
      });

      // Wait for the job to complete
      await new Promise((resolve) => setTimeout(resolve, 200));

      const job = getJob(jobId);
      expect(job).not.toBeNull();
      expect(job!.status).toBe("completed");
      expect(job!.result).toEqual(expectedResult);
      expect(job!.error).toBeNull();
      expect(job!.completedAt).toBeGreaterThan(0);
      expect(job!.startedAt).toBeGreaterThan(0);
    });

    it("should broadcast SSE event on completion", async () => {
      const jobId = createJob("test.sse", async () => {
        return { data: "done" };
      });

      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(broadcastEvent).toHaveBeenCalledWith(
        "job-completed",
        expect.objectContaining({
          jobId,
          type: "test.sse",
          status: "completed",
        })
      );
    });
  });

  describe("job lifecycle — failure", () => {
    it("should mark a job as failed when the processor throws", async () => {
      const jobId = createJob("test.failure", async () => {
        throw new Error("LLM service unavailable");
      });

      await new Promise((resolve) => setTimeout(resolve, 100));

      const job = getJob(jobId);
      expect(job).not.toBeNull();
      expect(job!.status).toBe("failed");
      expect(job!.error).toBe("LLM service unavailable");
      expect(job!.result).toBeNull();
    });

    it("should broadcast SSE event on failure", async () => {
      const jobId = createJob("test.sse.fail", async () => {
        throw new Error("Timeout");
      });

      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(broadcastEvent).toHaveBeenCalledWith(
        "job-completed",
        expect.objectContaining({
          jobId,
          type: "test.sse.fail",
          status: "failed",
          error: "Timeout",
        })
      );
    });
  });

  describe("getJob", () => {
    it("should return null for non-existent job", () => {
      const job = getJob("non_existent_job_id");
      expect(job).toBeNull();
    });

    it("should return a copy of the job (not a reference)", async () => {
      const jobId = createJob("test.copy", async () => "result");
      await new Promise((resolve) => setTimeout(resolve, 100));

      const job1 = getJob(jobId);
      const job2 = getJob(jobId);

      expect(job1).toEqual(job2);
      expect(job1).not.toBe(job2); // Different object references
    });
  });

  describe("getActiveJobs", () => {
    it("should return all active jobs", () => {
      // Create a few jobs
      createJob("test.active.1", async () => {
        await new Promise((resolve) => setTimeout(resolve, 500));
        return "a";
      });
      createJob("test.active.2", async () => {
        await new Promise((resolve) => setTimeout(resolve, 500));
        return "b";
      });

      const active = getActiveJobs();
      // Should contain at least the 2 we just created
      const ourJobs = active.filter((j) =>
        j.type.startsWith("test.active.")
      );
      expect(ourJobs.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe("getQueueStats", () => {
    it("should return queue statistics", () => {
      const stats = getQueueStats();
      expect(stats).toHaveProperty("total");
      expect(stats).toHaveProperty("pending");
      expect(stats).toHaveProperty("processing");
      expect(stats).toHaveProperty("completed");
      expect(stats).toHaveProperty("failed");
      expect(typeof stats.total).toBe("number");
      expect(stats.total).toBeGreaterThanOrEqual(0);
    });
  });

  describe("response time guarantee", () => {
    it("should return jobId in under 10ms (no HTTP blocking)", () => {
      const start = performance.now();

      const jobId = createJob("test.speed", async () => {
        // Simulate a 30s LLM call
        await new Promise((resolve) => setTimeout(resolve, 30000));
        return { data: "slow" };
      });

      const elapsed = performance.now() - start;

      expect(jobId).toBeTruthy();
      // The createJob call should return in under 10ms
      // (the actual LLM processing happens in the background)
      expect(elapsed).toBeLessThan(10);
    });
  });
});
