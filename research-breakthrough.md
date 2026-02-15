# Breakthrough Research — Solving All Production Errors

## Inspiration: 3 Breakthrough Patterns Combined

### 1. Vercel AI SDK — "Never Wait, Always Stream" (Guillermo Rauch)
The Vercel AI SDK solved the exact same problem: proxy timeouts killing LLM responses.
Their solution: `transfer-encoding: chunked` — send the first byte immediately, then stream.
The proxy sees an active connection and doesn't timeout.

### 2. tRPC v11 — httpBatchStreamLink + AsyncGenerators
tRPC v11 natively supports streaming mutations via `httpBatchStreamLink`.
Procedures can be AsyncGenerators that yield data progressively.
Response uses `content-type: application/jsonl` with chunked transfer encoding.
KEY INSIGHT: The proxy sees chunked data flowing and NEVER times out.

### 3. Netflix Hystrix — Circuit Breaker + Retry with Backoff (Martin Fowler)
For non-streaming calls (auth.me, simple queries), use:
- retryLink with exponential backoff for transient proxy errors
- Custom fetch wrapper that detects non-JSON proxy responses and retries
- Circuit breaker pattern to avoid hammering a failing service

## The Combined Solution (Multi-Layer Defense)

### Layer 1: Custom Fetch Wrapper (catches ALL proxy errors)
Wrap the tRPC fetch to detect non-JSON responses ("Service Unavailable", "Rate exceeded")
and convert them to proper TRPCClientErrors that the retry system can handle.

### Layer 2: retryLink (handles transient errors)
Add tRPC retryLink with exponential backoff for:
- Rate limit errors (retry after delay)
- Truncated JSON (retry immediately)
- Service unavailable (retry with backoff)

### Layer 3: Async Job Queue (for LLM mutations — already implemented)
Keep the async job pattern for LLM calls that genuinely take 10-60s.

### Layer 4: SSE Resilience (for connection indicator)
Make SSE auto-reconnect with exponential backoff and show "reconnecting" state.

## Files to Modify
1. client/src/main.tsx — Add retryLink + custom fetch wrapper
2. client/src/hooks/useAsyncJob.ts — Already done
3. client/src/components/WsStatusIndicator.tsx — SSE reconnection
4. server/routers.ts — Convert remaining LLM mutations to async
