import { pgEnum } from "drizzle-orm/pg-core";

export const documentStatusEnum = pgEnum("document_status", [
  "uploading",
  "processing",
  "ready",
  "failed",
]);

export const summaryLengthEnum = pgEnum("summary_length", [
  "brief",
  "medium",
  "detailed",
]);

export const planGranularityEnum = pgEnum("plan_granularity", ["day", "week"]);

export const planDifficultyEnum = pgEnum("plan_difficulty", [
  "beginner",
  "intermediate",
  "advanced",
]);

export const planStatusEnum = pgEnum("plan_status", [
  "active",
  "completed",
  "paused",
  "archived",
]);

export const dayStatusEnum = pgEnum("day_status", [
  "pending",
  "in_progress",
  "completed",
]);

export const taskTypeEnum = pgEnum("task_type", [
  "flashcard",
  "short_answer",
  "true_false",
  "multiple_choice",
]);

export const taskStatusEnum = pgEnum("task_status", [
  "pending",
  "completed",
  "needs_review",
]);

export const missionTypeEnum = pgEnum("mission_type", [
  "complete_tasks",
  "review_cards",
  "complete_plan_day",
  "review_summary",
]);

export const missionStatusEnum = pgEnum("mission_status", [
  "pending",
  "completed",
]);
