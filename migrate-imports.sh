#!/bin/bash
# Batch migration: replace sprints.ts type-only imports with shared types
# Components that only import types (Sprint, Task, SprintHorizon, ProductLine)

# RoadmapTimeline — type-only import
sed -i 's|import { Sprint } from "@/lib/sprints";|import type { Sprint } from "@/hooks/useSprintData";|' client/src/components/RoadmapTimeline.tsx

# SprintAIPopup — type-only import
sed -i 's|import { Sprint } from "@/lib/sprints";|import type { Sprint } from "@/hooks/useSprintData";|' client/src/components/SprintAIPopup.tsx

# SprintCard — type-only import
sed -i 's|import { Sprint } from "@/lib/sprints";|import type { Sprint } from "@/hooks/useSprintData";|' client/src/components/SprintCard.tsx

# SprintFilters — type-only import
sed -i 's|import { type SprintHorizon, type Sprint, type ProductLine } from "@/lib/sprints";|import type { SprintHorizon, Sprint, ProductLine } from "@/hooks/useSprintData";|' client/src/components/SprintFilters.tsx

echo "Type-only imports migrated."
