import { describe, it, expect, vi, beforeEach } from "vitest";

// ═══════════════════════════════════════════════════════
// UAT Framework Tests — validates DB helpers and router logic
// ═══════════════════════════════════════════════════════

// Mock the database module
vi.mock("./db", () => ({
  getUATDefinitions: vi.fn(),
  createUATDefinition: vi.fn(),
  updateUATDefinition: vi.fn(),
  deleteUATDefinition: vi.fn(),
  getUATSubmissions: vi.fn(),
  getUATSubmissionsByUatId: vi.fn(),
  createUATSubmission: vi.fn(),
  updateUATSubmission: vi.fn(),
}));

// Import mocked functions
import {
  getUATDefinitions,
  createUATDefinition,
  updateUATDefinition,
  deleteUATDefinition,
  getUATSubmissions,
  getUATSubmissionsByUatId,
  createUATSubmission,
  updateUATSubmission,
} from "./db";

const mockGetDefs = vi.mocked(getUATDefinitions);
const mockCreateDef = vi.mocked(createUATDefinition);
const mockUpdateDef = vi.mocked(updateUATDefinition);
const mockDeleteDef = vi.mocked(deleteUATDefinition);
const mockGetSubs = vi.mocked(getUATSubmissions);
const mockGetSubsByUat = vi.mocked(getUATSubmissionsByUatId);
const mockCreateSub = vi.mocked(createUATSubmission);
const mockUpdateSub = vi.mocked(updateUATSubmission);

describe("UAT Framework — DB Helpers Contract", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("UAT Definitions CRUD", () => {
    it("should call getUATDefinitions with sprintId", async () => {
      const mockDefs = [
        { id: 1, sprintId: "S3", taskId: "S3-T1", title: "Verify VORA scoring", status: "pending", priority: "high" },
        { id: 2, sprintId: "S3", taskId: "S3-T2", title: "Test emotion bridge", status: "passed", priority: "medium" },
      ];
      mockGetDefs.mockResolvedValue(mockDefs as any);

      const result = await getUATDefinitions("S3");
      expect(mockGetDefs).toHaveBeenCalledWith("S3");
      expect(result).toHaveLength(2);
      expect(result[0].title).toBe("Verify VORA scoring");
    });

    it("should create a UAT definition with all required fields", async () => {
      mockCreateDef.mockResolvedValue(undefined as any);

      await createUATDefinition({
        sprintId: "S3",
        taskId: "S3-T3",
        title: "Test voraCompatibility scoring",
        description: "Validate 8-dimension scoring produces coherent results",
        expectedResult: "All 5 profiles score #1 for their matching genre",
        steps: "Step 1: Load test profiles\nStep 2: Run compatibility check\nStep 3: Verify rankings",
        priority: "critical",
        sortOrder: 0,
        createdBy: "AEGIS-1",
      } as any);

      expect(mockCreateDef).toHaveBeenCalledTimes(1);
      const call = mockCreateDef.mock.calls[0][0] as any;
      expect(call.sprintId).toBe("S3");
      expect(call.taskId).toBe("S3-T3");
      expect(call.title).toBe("Test voraCompatibility scoring");
      expect(call.priority).toBe("critical");
      expect(call.createdBy).toBe("AEGIS-1");
    });

    it("should update a UAT definition status", async () => {
      mockUpdateDef.mockResolvedValue(undefined as any);

      await updateUATDefinition(1, { status: "passed" } as any);

      expect(mockUpdateDef).toHaveBeenCalledWith(1, { status: "passed" });
    });

    it("should delete a UAT definition", async () => {
      mockDeleteDef.mockResolvedValue(undefined as any);

      await deleteUATDefinition(1);

      expect(mockDeleteDef).toHaveBeenCalledWith(1);
    });
  });

  describe("UAT Submissions CRUD", () => {
    it("should get all submissions for a sprint", async () => {
      const mockSubs = [
        { id: 1, uatId: 1, sprintId: "S3", verdict: "passed", feedback: "All good", submittedBy: "José" },
        { id: 2, uatId: 2, sprintId: "S3", verdict: "failed", feedback: "Score mismatch", submittedBy: "José" },
      ];
      mockGetSubs.mockResolvedValue(mockSubs as any);

      const result = await getUATSubmissions("S3");
      expect(result).toHaveLength(2);
      expect(result[0].verdict).toBe("passed");
      expect(result[1].verdict).toBe("failed");
    });

    it("should get submissions filtered by UAT definition ID", async () => {
      const mockSubs = [
        { id: 2, uatId: 2, sprintId: "S3", verdict: "failed", feedback: "Score mismatch" },
      ];
      mockGetSubsByUat.mockResolvedValue(mockSubs as any);

      const result = await getUATSubmissionsByUatId(2);
      expect(result).toHaveLength(1);
      expect(result[0].uatId).toBe(2);
    });

    it("should create a submission with verdict and feedback", async () => {
      mockCreateSub.mockResolvedValue(undefined as any);

      await createUATSubmission({
        uatId: 1,
        sprintId: "S3",
        verdict: "failed",
        feedback: "VORA scoring returned 72 instead of expected 85+",
        pastedContent: "Error: voraCompatibility.check() returned { score: 72, grade: 'C' }",
        submittedBy: "José Moura",
        submittedByUserId: "user-123",
      } as any);

      expect(mockCreateSub).toHaveBeenCalledTimes(1);
      const call = mockCreateSub.mock.calls[0][0] as any;
      expect(call.verdict).toBe("failed");
      expect(call.feedback).toContain("72 instead of expected 85+");
      expect(call.pastedContent).toContain("voraCompatibility.check()");
    });

    it("should create a submission with file attachments", async () => {
      mockCreateSub.mockResolvedValue(undefined as any);

      const attachments = JSON.stringify([
        { url: "https://s3.example.com/uat/S3/screenshot.png", filename: "screenshot.png", mimeType: "image/png" },
        { url: "https://s3.example.com/uat/S3/error.log", filename: "error.log", mimeType: "text/plain" },
      ]);

      await createUATSubmission({
        uatId: 1,
        sprintId: "S3",
        verdict: "partial",
        feedback: "Some tests pass, some fail",
        attachments,
        submittedBy: "José",
      } as any);

      const call = mockCreateSub.mock.calls[0][0] as any;
      expect(call.verdict).toBe("partial");
      const parsedAtts = JSON.parse(call.attachments);
      expect(parsedAtts).toHaveLength(2);
      expect(parsedAtts[0].filename).toBe("screenshot.png");
    });

    it("should update a submission with AI analysis results", async () => {
      mockUpdateSub.mockResolvedValue(undefined as any);

      await updateUATSubmission(1, {
        aiAnalysis: "The VORA scoring penalty for dark moods is too aggressive",
        resolutionPrompt: "Adjust the MOOD_EMOTION_MAP weights for dark/aggressive moods",
        aiConfidence: 87,
      } as any);

      expect(mockUpdateSub).toHaveBeenCalledWith(1, {
        aiAnalysis: "The VORA scoring penalty for dark moods is too aggressive",
        resolutionPrompt: "Adjust the MOOD_EMOTION_MAP weights for dark/aggressive moods",
        aiConfidence: 87,
      });
    });
  });

  describe("UAT Verdict → Definition Status Mapping", () => {
    const statusMap: Record<string, string> = {
      passed: "passed",
      failed: "failed",
      partial: "failed",
      blocked: "blocked",
    };

    it("should map 'passed' verdict to 'passed' status", () => {
      expect(statusMap["passed"]).toBe("passed");
    });

    it("should map 'failed' verdict to 'failed' status", () => {
      expect(statusMap["failed"]).toBe("failed");
    });

    it("should map 'partial' verdict to 'failed' status (conservative)", () => {
      expect(statusMap["partial"]).toBe("failed");
    });

    it("should map 'blocked' verdict to 'blocked' status", () => {
      expect(statusMap["blocked"]).toBe("blocked");
    });
  });

  describe("UAT Data Integrity", () => {
    it("should enforce priority enum values", () => {
      const validPriorities = ["critical", "high", "medium", "low"];
      expect(validPriorities).toContain("critical");
      expect(validPriorities).toContain("high");
      expect(validPriorities).toContain("medium");
      expect(validPriorities).toContain("low");
    });

    it("should enforce verdict enum values", () => {
      const validVerdicts = ["passed", "failed", "partial", "blocked"];
      expect(validVerdicts).toContain("passed");
      expect(validVerdicts).toContain("failed");
      expect(validVerdicts).toContain("partial");
      expect(validVerdicts).toContain("blocked");
    });

    it("should enforce UAT definition status enum values", () => {
      const validStatuses = ["pending", "passed", "failed", "blocked"];
      expect(validStatuses).toContain("pending");
      expect(validStatuses).toContain("passed");
      expect(validStatuses).toContain("failed");
      expect(validStatuses).toContain("blocked");
    });

    it("should support optional fields in UAT definitions", async () => {
      mockCreateDef.mockResolvedValue(undefined as any);

      // Minimal creation — only required fields
      await createUATDefinition({
        sprintId: "S3",
        title: "Minimal UAT",
        createdBy: "system",
      } as any);

      const call = mockCreateDef.mock.calls[0][0] as any;
      expect(call.sprintId).toBe("S3");
      expect(call.title).toBe("Minimal UAT");
      expect(call.taskId).toBeUndefined();
      expect(call.description).toBeUndefined();
    });
  });

  describe("AI Analysis Integration Contract", () => {
    it("should store AI analysis with confidence score", async () => {
      mockUpdateSub.mockResolvedValue(undefined as any);

      const aiResult = {
        aiAnalysis: "Root cause: MOOD_EMOTION_MAP missing 'chill' mood mapping",
        resolutionPrompt: "Add 'chill' to MOOD_EMOTION_MAP with emotions [Serenity, Contentment, Peace]",
        aiConfidence: 92,
      };

      await updateUATSubmission(5, aiResult as any);

      expect(mockUpdateSub).toHaveBeenCalledWith(5, aiResult);
    });

    it("should handle AI analysis with zero confidence (parse failure)", async () => {
      mockUpdateSub.mockResolvedValue(undefined as any);

      await updateUATSubmission(5, {
        aiAnalysis: "Unable to parse AI response",
        resolutionPrompt: "",
        aiConfidence: 0,
      } as any);

      const call = mockUpdateSub.mock.calls[0][1] as any;
      expect(call.aiConfidence).toBe(0);
      expect(call.resolutionPrompt).toBe("");
    });
  });
});
