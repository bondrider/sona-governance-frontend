# V0.2.19 LLM Pipeline Analysis

## Root Cause: Timeout Chain Conflict

The LLM calls never complete because of a cascading timeout conflict:

1. **fetch timeout**: 90s per attempt (line 360 of llm.ts)
2. **Retry logic**: MAX_RETRIES=3, so up to 4 attempts
3. **Backoff delays**: 2s → 4s → 8s between retries (with jitter)
4. **Total worst case**: 90s + 2s + 90s + 4s + 90s + 8s + 90s = ~374s
5. **Job timeout**: 120s (dbJobQueue.ts line 46)

**The job timeout (120s) kills the job DURING the first retry!**
- Attempt 1: 0-90s (timeout or slow response)
- Backoff: 90-92s
- Attempt 2 starts at ~92s
- Job timeout fires at 120s → kills everything at attempt 2 (~28s into it)

## Solution

1. **Reduce MAX_RETRIES to 1** (2 total attempts) — complex JSON schema prompts should not be retried 3 times
2. **Increase fetch timeout to 120s** — gemini-2.5-flash with strict JSON schema can take 60-90s
3. **Increase job timeout to 300s** (5min) — accommodate 2 attempts + backoff
4. **Add logging** — log when job starts LLM call and when it returns
5. **Simplify the prompt** — reduce SPRINT_SUMMARY and schema complexity where possible
