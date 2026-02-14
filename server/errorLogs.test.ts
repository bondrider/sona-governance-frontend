import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): { ctx: TrpcContext } {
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

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };

  return { ctx };
}

describe("errorLogs router — V0.2.8 enhancements", () => {
  it("has submit procedure defined", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    expect(caller.errorLogs.submit).toBeDefined();
  });

  it("has delete procedure defined", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    expect(caller.errorLogs.delete).toBeDefined();
  });

  it("has archive procedure defined", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    expect(caller.errorLogs.archive).toBeDefined();
  });

  it("has analyze procedure defined", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    expect(caller.errorLogs.analyze).toBeDefined();
  });

  it("has list procedure defined", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    expect(caller.errorLogs.list).toBeDefined();
  });

  it("has getById procedure defined", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    expect(caller.errorLogs.getById).toBeDefined();
  });

  it("has updateStatus procedure defined", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    expect(caller.errorLogs.updateStatus).toBeDefined();
  });

  it("has stats procedure defined", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    expect(caller.errorLogs.stats).toBeDefined();
  });
});

describe("errorLogs — input validation", () => {
  it("rejects submit with empty errorText", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    await expect(
      caller.errorLogs.submit({ errorText: "", severity: "medium" })
    ).rejects.toThrow();
  });

  it("rejects submit with invalid severity", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    await expect(
      caller.errorLogs.submit({ errorText: "test error", severity: "invalid" as any })
    ).rejects.toThrow();
  });

  it("rejects updateStatus with invalid status", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    await expect(
      caller.errorLogs.updateStatus({ id: 1, status: "invalid" as any })
    ).rejects.toThrow();
  });
});
