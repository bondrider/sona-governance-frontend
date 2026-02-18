/**
 * Tests for GitHub Webhook Handler
 * 
 * Tests:
 * 1. HMAC signature verification
 * 2. Task ID extraction from issue titles
 * 3. Sprint ID extraction from milestone titles
 * 4. Status mapping from issue actions
 * 5. Webhook secret is configured
 */

import { describe, it, expect } from "vitest";
import { createHmac } from "crypto";

// ── Helper functions (mirror the webhook module logic for unit testing) ──

function extractTaskId(issueTitle: string): string | null {
  const match = issueTitle.match(/^\[(S\d+-T\d+|ST\d+-T\d+)\]/);
  return match ? match[1] : null;
}

function extractSprintId(milestoneTitle: string): string | null {
  const match = milestoneTitle.match(/^(S\d+|ST\d+)\s*[—–-]/);
  return match ? match[1] : null;
}

function verifySignature(payload: string, signature: string | undefined, secret: string): boolean {
  if (!signature) return false;
  const expectedSig = `sha256=${createHmac("sha256", secret).update(payload).digest("hex")}`;
  try {
    const sigBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expectedSig);
    if (sigBuffer.length !== expectedBuffer.length) return false;
    return sigBuffer.equals(expectedBuffer);
  } catch {
    return false;
  }
}

function mapIssueActionToStatus(action: string, labels: Array<{ name: string }>): string | null {
  const STATUS_LABEL_MAP: Record<string, string> = {
    'status:pending': 'pending',
    'status:in-progress': 'in-progress',
    'status:completed': 'completed',
    'status:blocked': 'blocked',
  };

  switch (action) {
    case 'closed':
      return 'completed';
    case 'reopened':
      return 'in-progress';
    case 'labeled':
    case 'unlabeled':
      for (const label of labels) {
        if (STATUS_LABEL_MAP[label.name]) {
          return STATUS_LABEL_MAP[label.name];
        }
      }
      return null;
    default:
      return null;
  }
}

// ── Tests ──

describe("GitHub Webhook — Task ID Extraction", () => {
  it("extracts SONAMUSIC task IDs (S1-T1 pattern)", () => {
    expect(extractTaskId("[S1-T1] AI MoSCoW Generator")).toBe("S1-T1");
    expect(extractTaskId("[S5-T3] Some task title")).toBe("S5-T3");
    expect(extractTaskId("[S16-T12] Long sprint task")).toBe("S16-T12");
  });

  it("extracts Quantum Tracker task IDs (ST1-T1 pattern)", () => {
    expect(extractTaskId("[ST1-T1] AI MoSCoW Generator")).toBe("ST1-T1");
    expect(extractTaskId("[ST4-T12] GitHub Webhook")).toBe("ST4-T12");
  });

  it("returns null for non-matching titles", () => {
    expect(extractTaskId("Regular issue title")).toBeNull();
    expect(extractTaskId("Bug: something broke")).toBeNull();
    expect(extractTaskId("[FEAT] New feature")).toBeNull();
    expect(extractTaskId("")).toBeNull();
  });
});

describe("GitHub Webhook — Sprint ID Extraction", () => {
  it("extracts sprint IDs from milestone titles", () => {
    expect(extractSprintId("S1 — Core AI Engine")).toBe("S1");
    expect(extractSprintId("S16 — Evolution")).toBe("S16");
    expect(extractSprintId("ST1 — AI & Core")).toBe("ST1");
    expect(extractSprintId("ST4 — Collaboration")).toBe("ST4");
  });

  it("handles different dash types", () => {
    expect(extractSprintId("S1 - Core AI Engine")).toBe("S1");
    expect(extractSprintId("S1 – Core AI Engine")).toBe("S1");
    expect(extractSprintId("S1 — Core AI Engine")).toBe("S1");
  });

  it("returns null for non-matching titles", () => {
    expect(extractSprintId("Random milestone")).toBeNull();
    expect(extractSprintId("")).toBeNull();
  });
});

describe("GitHub Webhook — Status Mapping", () => {
  it("maps 'closed' action to 'completed'", () => {
    expect(mapIssueActionToStatus("closed", [])).toBe("completed");
  });

  it("maps 'reopened' action to 'in-progress'", () => {
    expect(mapIssueActionToStatus("reopened", [])).toBe("in-progress");
  });

  it("maps status labels correctly", () => {
    expect(mapIssueActionToStatus("labeled", [{ name: "status:blocked" }])).toBe("blocked");
    expect(mapIssueActionToStatus("labeled", [{ name: "status:in-progress" }])).toBe("in-progress");
    expect(mapIssueActionToStatus("labeled", [{ name: "status:pending" }])).toBe("pending");
  });

  it("returns null for unhandled actions", () => {
    expect(mapIssueActionToStatus("edited", [])).toBeNull();
    expect(mapIssueActionToStatus("assigned", [])).toBeNull();
  });

  it("returns null for non-status labels", () => {
    expect(mapIssueActionToStatus("labeled", [{ name: "priority:critical" }])).toBeNull();
    expect(mapIssueActionToStatus("labeled", [{ name: "bug" }])).toBeNull();
  });
});

describe("GitHub Webhook — HMAC Signature Verification", () => {
  const secret = process.env.GITHUB_WEBHOOK_SECRET || "test-secret";

  it("accepts valid signatures", () => {
    const payload = '{"action":"closed","issue":{"title":"[S1-T1] Test"}}';
    const sig = `sha256=${createHmac("sha256", secret).update(payload).digest("hex")}`;
    expect(verifySignature(payload, sig, secret)).toBe(true);
  });

  it("rejects invalid signatures", () => {
    const payload = '{"action":"closed"}';
    expect(verifySignature(payload, "sha256=invalid", secret)).toBe(false);
  });

  it("rejects missing signatures", () => {
    expect(verifySignature("{}", undefined, secret)).toBe(false);
  });

  it("rejects tampered payloads", () => {
    const originalPayload = '{"action":"closed"}';
    const sig = `sha256=${createHmac("sha256", secret).update(originalPayload).digest("hex")}`;
    const tamperedPayload = '{"action":"opened"}';
    expect(verifySignature(tamperedPayload, sig, secret)).toBe(false);
  });
});

describe("GitHub Webhook — Secret Configuration", () => {
  it("GITHUB_WEBHOOK_SECRET is configured in environment", () => {
    const secret = process.env.GITHUB_WEBHOOK_SECRET;
    expect(secret).toBeDefined();
    expect(secret!.length).toBeGreaterThan(16);
  });
});
