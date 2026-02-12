import { int, json, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * AI Insights History — persists each AEGIS-1 analysis run for tracking evolution over time.
 */
export const aiInsightsHistory = mysqlTable("ai_insights_history", {
  id: int("id").autoincrement().primaryKey(),
  analysisType: varchar("analysisType", { length: 64 }).notNull(), // 'full' | 'sprint' | 'evolution' | 'objectives'
  healthScore: int("healthScore"), // 0-100
  riskLevel: varchar("riskLevel", { length: 32 }), // 'low' | 'medium' | 'high' | 'critical'
  insightsCount: int("insightsCount").default(0),
  newTasksProposed: int("newTasksProposed").default(0),
  payload: json("payload"), // Full JSON response from LLM
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  createdBy: varchar("createdBy", { length: 64 }), // openId of user who triggered
});

export type AIInsightsHistory = typeof aiInsightsHistory.$inferSelect;
export type InsertAIInsightsHistory = typeof aiInsightsHistory.$inferInsert;

/**
 * Strategic Objectives — user-defined and AI-inferred objectives for gap analysis.
 */
export const objectives = mysqlTable("objectives", {
  id: int("id").autoincrement().primaryKey(),
  externalId: varchar("externalId", { length: 64 }).notNull().unique(), // e.g. 'USR-1234' or 'AI-OBJ-1'
  title: varchar("title", { length: 500 }).notNull(),
  description: text("description"),
  category: varchar("category", { length: 64 }).notNull(), // technical, product, governance, innovation, quality
  priority: varchar("priority", { length: 32 }).default("medium"), // critical, high, medium, low
  isUserDefined: int("isUserDefined").default(1), // 1 = user, 0 = AI-inferred
  alignedSprints: json("alignedSprints"), // JSON array of sprint IDs
  completionEstimate: int("completionEstimate").default(0), // 0-100
  gaps: json("gaps"), // JSON array of gap objects
  status: varchar("status", { length: 32 }).default("active"), // active, archived
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  createdBy: varchar("createdBy", { length: 64 }),
});

export type Objective = typeof objectives.$inferSelect;
export type InsertObjective = typeof objectives.$inferInsert;
