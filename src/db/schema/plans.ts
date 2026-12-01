import {
  boolean,
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { dayStatusEnum, planDifficultyEnum, planStatusEnum } from "./enums";
import { documents } from "./documents";
import { profiles } from "./users";

export const studyPlans = pgTable(
  "study_plans",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    difficulty: planDifficultyEnum("difficulty")
      .notNull()
      .default("intermediate"),
    startDate: date("start_date").notNull(),
    targetEndDate: date("target_end_date").notNull(),
    totalEstimatedMinutes: integer("total_estimated_minutes").notNull(),
    status: planStatusEnum("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("idx_plans_user_status").on(table.userId, table.status)]
);

export const studyPlanDays = pgTable(
  "study_plan_days",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    planId: uuid("plan_id")
      .notNull()
      .references(() => studyPlans.id, { onDelete: "cascade" }),
    dayNumber: integer("day_number").notNull(),
    scheduledDate: date("scheduled_date").notNull(),
    focusTitle: text("focus_title").notNull(),
    estimatedMinutes: integer("estimated_minutes").notNull().default(20),
    status: dayStatusEnum("status").notNull().default("pending"),
    tasksGenerated: boolean("tasks_generated").notNull().default(false),
  },
  (table) => [
    index("idx_plan_days_plan_date").on(table.planId, table.scheduledDate),
  ]
);

export type StudyPlan = typeof studyPlans.$inferSelect;
export type StudyPlanDay = typeof studyPlanDays.$inferSelect;
