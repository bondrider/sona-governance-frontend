/**
 * SONA Sprint Tracker — Sprint & Task Seed Script
 * 
 * Syncs ALL sprints and tasks from the canonical sprints.ts (SSOT)
 * into the sprints_dynamic and tasks_dynamic database tables.
 * 
 * This script is idempotent: it uses INSERT ... ON DUPLICATE KEY UPDATE
 * to upsert all records, ensuring the DB always matches sprints.ts.
 * 
 * Run via: tRPC seed.sprints mutation
 */

import { getDb } from "./db";
import { sprintsDynamic, tasksDynamic } from "../drizzle/schema";
import { staticSprints } from "@shared/sprintSeedData";
import { sql } from "drizzle-orm";

export async function seedSprintsToDatabase(): Promise<{
  sprintsUpserted: number;
  tasksUpserted: number;
  totalSprints: number;
  totalTasks: number;
}> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  let sprintsUpserted = 0;
  let tasksUpserted = 0;

  for (const sprint of staticSprints) {
    // Upsert sprint — column names use camelCase as defined in Drizzle schema
    await db.insert(sprintsDynamic).values({
      sprintId: sprint.id,
      name: sprint.name,
      focus: sprint.focus,
      gapsResolved: sprint.gapsResolved,
      status: sprint.status,
      startDate: sprint.startDate ?? null,
      endDate: sprint.endDate ?? null,
      progress: sprint.progress,
      horizon: sprint.horizon,
      priority: sprint.priority,
      dependencies: sprint.dependencies ?? [],
      productLine: sprint.productLine,
    }).onDuplicateKeyUpdate({
      set: {
        name: sql`VALUES(name)`,
        focus: sql`VALUES(focus)`,
        productLine: sql`VALUES(productLine)`,
        horizon: sql`VALUES(horizon)`,
        priority: sql`VALUES(priority)`,
        status: sql`VALUES(status)`,
        startDate: sql`VALUES(startDate)`,
        endDate: sql`VALUES(endDate)`,
        progress: sql`VALUES(progress)`,
        gapsResolved: sql`VALUES(gapsResolved)`,
        dependencies: sql`VALUES(dependencies)`,
      },
    });
    sprintsUpserted++;

    // Upsert all tasks for this sprint
    for (const task of sprint.tasks) {
      await db.insert(tasksDynamic).values({
        taskId: task.id,
        sprintId: sprint.id,
        title: task.title,
        status: task.status,
        assignee: task.assignee ?? null,
        source: task.source ?? null,
      }).onDuplicateKeyUpdate({
        set: {
          title: sql`VALUES(title)`,
          status: sql`VALUES(status)`,
          assignee: sql`VALUES(assignee)`,
          source: sql`VALUES(source)`,
        },
      });
      tasksUpserted++;
    }
  }

  const totalTasks = staticSprints.reduce((sum, s) => sum + s.tasks.length, 0);

  console.log(`[Seed] Synced ${sprintsUpserted} sprints, ${tasksUpserted} tasks (${totalTasks} total in SSOT)`);

  return {
    sprintsUpserted,
    tasksUpserted,
    totalSprints: staticSprints.length,
    totalTasks,
  };
}
