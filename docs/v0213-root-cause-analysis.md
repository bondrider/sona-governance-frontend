# V0.2.13 Root Cause Analysis — "Job not found or expired"

## Problem Chain

1. User clicks "Run Analysis" → frontend calls `trpc.aiInsights.analyze.mutate()`
2. Server creates in-memory job, returns `{ jobId, status: 'submitted' }` in <2s ✓
3. Server starts LLM processing in background ✓
4. **BUT**: On production deploy, the server RESTARTS → all in-memory jobs are LOST
5. Frontend polls `jobs.poll({ jobId })` → server returns `not_found`
6. User sees "Job not found or expired. Please try again."

## Root Cause

The async job queue uses an in-memory `Map<string, Job>`. When the production server
restarts (deploy, crash, scaling), all jobs are permanently lost. The frontend has a
jobId that no longer exists on the server.

## Why Version Badge Shows V0.2.10-α

The version badge is hardcoded in the frontend code. If the user published V0.2.12
but the version string in the code still says V0.2.10-α, it means:
- Either the version constant was not updated in the code
- Or the publish didn't include the latest checkpoint

## Definitive Solution: ELIMINATE the Async Job Queue

The async job pattern was the WRONG abstraction for this problem. Here's why:

### The Real Problem
The Manus.space proxy has a ~30s timeout. LLM calls take 10-60s.
The proxy kills the HTTP connection before the server responds.

### Why Async Jobs Don't Work
- In-memory jobs are lost on deploy/restart
- DB-backed jobs add complexity and still have race conditions
- The polling pattern adds 3s latency per poll cycle
- The whole pattern is over-engineered for this use case

### The Breakthrough Solution: Direct LLM Call + Resilient Frontend

Inspired by:
- **Linus Torvalds**: "Keep it simple, stupid" — the simplest solution that works
- **Rich Harris (Svelte)**: "Less code is better code"
- **Vercel AI SDK**: Just call the API and handle errors gracefully

**Strategy**: Keep the LLM calls synchronous on the server, but make the frontend
completely resilient to proxy timeouts:

1. **Server-side**: Keep mutations synchronous (simpler, no job queue needed)
2. **Frontend**: The `resilientFetch` wrapper already retries on 502/503/504
3. **Key insight**: The proxy timeout returns 503, but the LLM call CONTINUES on the server
4. **Solution**: After a proxy timeout (503), DON'T retry the mutation — instead, 
   show a user-friendly message and let them retry manually
5. **For long operations**: Use a simple timeout extension on the server side

### Alternative: Server-Side Timeout Extension
Express can set a longer response timeout per-route to keep the connection alive:
```ts
// Extend timeout for LLM routes
app.use('/api/trpc', (req, res, next) => {
  res.setTimeout(120000); // 2 minutes
  next();
});
```

BUT: This won't work if the PROXY (not Express) is the one timing out.

### Final Strategy: Hybrid Approach
1. Keep async jobs but back them with the DATABASE (not memory)
2. This survives server restarts
3. The polling pattern works correctly
4. Clean up old jobs with a cron

OR even simpler:
1. Remove async job pattern entirely
2. Make mutations synchronous again
3. Frontend resilientFetch handles proxy errors gracefully
4. Show "Analysis may take up to 60 seconds" message
5. If proxy times out, show "Analysis is processing, please refresh in 30 seconds"
