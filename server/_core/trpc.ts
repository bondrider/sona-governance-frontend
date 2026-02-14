import { NOT_ADMIN_ERR_MSG, UNAUTHED_ERR_MSG } from '@shared/const';
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import type { TrpcContext } from "./context";

const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
});

export const router = t.router;

/**
 * Server-side error capture middleware.
 * Catches all tRPC procedure errors and logs them to the error_logs table.
 * Skips auth errors (UNAUTHORIZED/FORBIDDEN) and errors from errorLogs procedures themselves.
 */
const errorCapture = t.middleware(async (opts) => {
  const { ctx, next, path } = opts;
  try {
    return await next();
  } catch (error) {
    // Don't capture auth errors or errors from the error logging system itself
    const isAuthError = error instanceof TRPCError &&
      (error.code === "UNAUTHORIZED" || error.code === "FORBIDDEN");
    const isErrorLogPath = path.startsWith("errorLogs.");

    if (!isAuthError && !isErrorLogPath) {
      // Log asynchronously — don't block the error response
      captureServerError(error, path, ctx).catch(() => {
        // Silently fail — don't create error loops
      });
    }
    throw error;
  }
});

async function captureServerError(error: unknown, path: string, ctx: TrpcContext) {
  try {
    // Dynamic import to avoid circular dependencies
    const { createErrorLog } = await import("../db");

    const errorObj = error instanceof Error ? error : new Error(String(error));
    const isTRPCError = error instanceof TRPCError;

    const errorText = `[tRPC ${path}] ${errorObj.name}: ${errorObj.message}\n\nStack:\n${errorObj.stack || "No stack trace"}`;

    const severity = isTRPCError && (error.code === "INTERNAL_SERVER_ERROR" || error.code === "TIMEOUT")
      ? "critical" as const
      : isTRPCError && error.code === "BAD_REQUEST"
        ? "low" as const
        : "high" as const;

    await createErrorLog({
      userId: ctx.user?.id ?? 0,
      userName: ctx.user?.name ?? "System",
      source: "server-middleware",
      errorText: errorText.substring(0, 50000),
      context: `Server-side tRPC error in procedure: ${path}`,
      component: path,
      pageUrl: null,
      userAgent: null,
      metadata: JSON.stringify({
        trpcPath: path,
        trpcCode: isTRPCError ? error.code : "UNKNOWN",
        errorName: errorObj.name,
        timestamp: new Date().toISOString(),
      }),
      sprintId: null,
      taskId: null,
      severity,
      status: "new",
    });
  } catch {
    console.warn(`[ErrorCapture] Failed to log server error for ${path}`);
  }
}

export const publicProcedure = t.procedure.use(errorCapture);

const requireUser = t.middleware(async opts => {
  const { ctx, next } = opts;

  if (!ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  }

  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

export const protectedProcedure = t.procedure.use(errorCapture).use(requireUser);

export const adminProcedure = t.procedure.use(errorCapture).use(
  t.middleware(async opts => {
    const { ctx, next } = opts;

    if (!ctx.user || ctx.user.role !== 'admin') {
      throw new TRPCError({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
    }

    return next({
      ctx: {
        ...ctx,
        user: ctx.user,
      },
    });
  }),
);
