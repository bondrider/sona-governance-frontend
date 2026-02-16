# ST1 Sprint Prompt Triage Analysis

## Already Completed (skip):
- **ST1-T46**: L2M Decomposition — completed in V0.2.43 (server/leastToMostSC.ts)
- **ST1-T47**: Self-Consistency Voting — completed in V0.2.43 (server/leastToMostSC.ts)
- **ST1-T44**: Prompt feedback tracking — already exists (promptFeedback table, db.ts:982+, promptEvolution.ts)
- **ST1-T50**: GitHub webhook — already exists (server/githubWebhook.ts, githubWebhook.test.ts)
- **ST1-T8**: Apply Rebalancing — already exists (routers.ts:2186, SprintRebalancing.tsx:85)
- **ST1-APPROVAL**: Blocking gate — requires user sign-off (will present at end)

## Partially Done (needs completion):
- **ST1-T48**: getSprintSummary still used in 15+ places in routers.ts — needs migration to buildStructuredContext
- **ST1-T42**: Prompt-to-Manus button — check if already on AI insight cards

## Needs Implementation:
- **ST1-T32**: GitHub Action version-bump.yml — new file needed
- **ST1-T41**: Tech debt instruction in prompt templates — DB update needed
- **ST1-T49**: Dependency adjacency list + critical path — new module needed
- **ST1-T9**: Cross-action Dependency Resolver — new feature needed
