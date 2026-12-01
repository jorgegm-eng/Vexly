import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { taskStatusEnum, taskTypeEnum } from "./enums";
import { documentSections } from "./documents";
import { studyPlanDays } from "./plans";
import { profiles } from "./users";

export type FlashcardPayload = {
  front: string;
  back: string;
  hint?: string;
  keyPoints: string[];
};

export type TrueFalsePayload = {
  statement: string;
  correctAnswer: boolean;
  explanation: string;
};

export type MultipleChoicePayload = {
  question: string;
  options: Array<{ id: "a" | "b" | "c" | "d"; text: string }>;
  correctOptionId: "a" | "b" | "c" | "d";
  explanation: string;
};

export type ShortAnswerPayload = {
  question: string;
  referenceAnswer: string;
  rubricPoints: string[];
};

export type StudyTaskPayload =
  | FlashcardPayload
  | TrueFalsePayload
  | MultipleChoicePayload
  | ShortAnswerPayload;

export const studyTasks = pgTable(
  "study_tasks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    planDayId: uuid("plan_day_id")
      .notNull()
      .references(() => studyPlanDays.id, { onDelete: "cascade" }),
    sectionId: uuid("section_id").references(() => documentSections.id, {
      onDelete: "set null",
    }),
    orderIndex: integer("order_index").notNull(),
    taskType: taskTypeEnum("task_type").notNull(),
    payload: jsonb("payload").$type<StudyTaskPayload>().notNull(),
    status: taskStatusEnum("status").notNull().default("pending"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [
    index("idx_tasks_day_order").on(table.planDayId, table.orderIndex),
  ]
);

export const taskAttempts = pgTable(
  "task_attempts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    taskId: uuid("task_id")
      .notNull()
      .references(() => studyTasks.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    userAnswer: jsonb("user_answer").notNull(),
    isCorrect: boolean("is_correct").notNull(),
    score: integer("score"),
    aiFeedback: text("ai_feedback"),
    durationSeconds: integer("duration_seconds"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_attempts_task_created").on(table.taskId, table.createdAt),
  ]
);

export type StudyTask = typeof studyTasks.$inferSelect;
export type TaskAttempt = typeof taskAttempts.$inferSelect;
