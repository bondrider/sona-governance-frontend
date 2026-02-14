#!/bin/bash
# Batch migration: replace sprints.ts imports in all remaining page files

# BucketList.tsx — uses sprints for dropdown
sed -i 's|import { sprints } from "@/lib/sprints";|import { useSprintData } from "@/hooks/useSprintData";|' client/src/pages/BucketList.tsx

# PromptHistory.tsx — uses sprints.find
sed -i 's|import { sprints } from "@/lib/sprints";|import { useSprintData } from "@/hooks/useSprintData";|' client/src/pages/PromptHistory.tsx

# SprintRebalancing.tsx — uses sprints for analysis
sed -i 's|import { sprints } from "@/lib/sprints";|import { useSprintData } from "@/hooks/useSprintData";|' client/src/pages/SprintRebalancing.tsx

# VersionCompare.tsx — uses sprints for snapshot
sed -i 's|import { sprints } from "@/lib/sprints";|import { useSprintData } from "@/hooks/useSprintData";|' client/src/pages/VersionCompare.tsx

# Versions.tsx — uses sprints for linked sprints
sed -i 's|import { sprints } from "@/lib/sprints";|import { useSprintData } from "@/hooks/useSprintData";|' client/src/pages/Versions.tsx

# ContextKeeper.tsx — uses sprints + getTotalMetrics
sed -i 's|import { sprints, getTotalMetrics } from "@/lib/sprints";|import { useSprintData } from "@/hooks/useSprintData";|' client/src/pages/ContextKeeper.tsx

# SprintDetail.tsx — uses sprints + getSprintDependencies + types
sed -i 's|import { sprints, getSprintDependencies, type Sprint, type Task } from "@/lib/sprints";|import { useSprintData, type Sprint, type Task } from "@/hooks/useSprintData";|' client/src/pages/SprintDetail.tsx
sed -i 's|import { sprints as allSprintsData } from "@/lib/sprints";||' client/src/pages/SprintDetail.tsx

echo "Page imports migrated. Now need to add hook calls inside each component."
