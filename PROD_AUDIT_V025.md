# Production Audit V0.2.5 — 14/02/2026

## Production URL: https://sonasprint-znpjsfms.manus.space/

## Critical Findings

### 1. DATA NOT LOADING — 0 sprints, 0 tasks, 0%
- Version badge shows V0.2.4-α (correct — latest deploy)
- BUT all KPIs show 0: 0 sprints, 0 tasks, 0%, 0 horizons
- The sprint data is STATIC in sprints.ts — it should show 20 sprints, 113 tasks
- This means the useSprintData() hook is NOT returning the static data
- ROOT CAUSE: The useSprintData hook likely fetches from tRPC (DB) but the DB has no sprint data
- The sprints.ts static data is imported in some places but useSprintData() may override it

### 2. WebSocket shows "reconnecting" (yellow dot) — expected in production (different WS path)

### 3. User shows "Sign In" — user is NOT authenticated (login may have failed or session expired)

### 4. Header IS present with hamburger, WS indicator, NotificationBell — but only on Home page

### 5. Versions shows 5, Documents shows 10 — these are working (static data)

## Action Items
- Fix useSprintData to properly return static sprint data when DB has no data
- Make header persistent across ALL pages
- Fix prompt visibility/copy
- Add AI doc generation
- Add error log viewer
