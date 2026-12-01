import {
  boolean,
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { missionStatusEnum, missionTypeEnum } from "./enums";
import { profiles } from "./users";

export const dailyMissions = pgTable(
  "daily_missions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    missionDate: date("mission_date").notNull(),
    title: text("title").notNull(),
    missionType: missionTypeEnum("mission_type")
      .notNull()
      .default("complete_tasks"),
    targetCount: integer("target_count").notNull().default(5),
    currentCount: integer("current_count").notNull().default(0),
    status: missionStatusEnum("status").notNull().default("pending"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("uq_missions_user_date").on(table.userId, table.missionDate),
    index("idx_missions_user_date").on(table.userId, table.missionDate),
  ]
);

export const streakLogs = pgTable(
  "streak_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    activityDate: date("activity_date").notNull(),
    missionCompleted: boolean("mission_completed").notNull().default(false),
    tasksCompleted: integer("tasks_completed").notNull().default(0),
    studyMinutes: integer("study_minutes").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_streak_logs_user_date").on(table.userId, table.activityDate),
    index("idx_streak_logs_user_date").on(table.userId, table.activityDate),
  ]
);

export type DailyMission = typeof dailyMissions.$inferSelect;
export type StreakLog = typeof streakLogs.$inferSelect;
