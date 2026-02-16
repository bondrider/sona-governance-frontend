import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

/**
 * V0.2.36 — Document Download Fix Tests
 * 
 * Tests that the reports.generate endpoint returns both pdfUrl and markdownContent
 * so the frontend can use markdownContent for direct download instead of window.open.
 * 
 * The frontend fix replaces window.open(pdfUrl, '_blank') with:
 * 1. Direct Blob download from markdownContent (preferred)
 * 2. Fetch from pdfUrl + Blob download (fallback)
 */

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user",
    email: "test@example.com",
    name: "Test User",
    loginMethod: "manus",
    role: "admin",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };
  return {
    user,
    req: {} as any,
    res: {
      clearCookie: () => {},
    } as any,
  };
}

describe("Document Download Fix (V0.2.36)", () => {
  it("reports.generate returns markdownContent for direct download", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Call reports.generate with minimal data
    const result = await caller.reports.generate({
      sprintId: "S1",
      reportType: "detailed",
      sprintData: {
        id: "DOC-TEST",
        name: "Test Document",
        focus: "Test document for download fix",
        status: "current",
        progress: 0,
        horizon: 1,
        priority: "medium",
        tasks: [],
        gapsResolved: [],
        dependencies: [],
      },
      allSprintsData: [],
      gapsData: [],
    });

    // The result must have markdownContent for the frontend to download directly
    expect(result).toBeDefined();
    expect(result.markdownContent).toBeDefined();
    expect(typeof result.markdownContent).toBe("string");
    expect(result.markdownContent.length).toBeGreaterThan(0);

    // pdfUrl should also be present (S3 upload)
    expect(result.pdfUrl).toBeDefined();
    expect(typeof result.pdfUrl).toBe("string");
  }, 60000); // LLM call can take up to 60s

  it("reports.types returns available report types", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const types = await caller.reports.types();
    expect(types).toBeDefined();
    expect(Array.isArray(types)).toBe(true);
    expect(types.length).toBeGreaterThan(0);

    // Check that 'detailed' type exists (used by document download)
    const detailed = types.find((t: any) => t.id === "detailed");
    expect(detailed).toBeDefined();
    expect(detailed?.title).toBe("Detailed Report");
  });

  it("documents.list returns documents with description and aiSummary fields", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const docs = await caller.documents.list({});
    expect(docs).toBeDefined();
    expect(Array.isArray(docs)).toBe(true);

    // Each document should have the fields needed for direct download
    if (docs.length > 0) {
      const doc = docs[0];
      expect(doc).toHaveProperty("title");
      expect(doc).toHaveProperty("description");
      expect(doc).toHaveProperty("documentType");
      expect(doc).toHaveProperty("status");
      expect(doc).toHaveProperty("externalId");
      expect(doc).toHaveProperty("createdAt");
      // aiSummary may be null but the field should exist
      expect("aiSummary" in doc).toBe(true);
    }
  });
});
