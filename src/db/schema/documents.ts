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
import {
  documentStatusEnum,
  planGranularityEnum,
  summaryLengthEnum,
} from "./enums";
import { profiles } from "./users";

export const documents = pgTable(
  "documents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    fileName: text("file_name").notNull(),
    storagePath: text("storage_path").notNull(),
    fileSizeBytes: integer("file_size_bytes").notNull(),
    pageCount: integer("page_count"),
    extractedText: text("extracted_text"),
    status: documentStatusEnum("status").notNull().default("uploading"),
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("idx_documents_user_created").on(table.userId, table.createdAt)]
);

export const documentSections = pgTable(
  "document_sections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    orderIndex: integer("order_index").notNull(),
    title: text("title").notNull(),
    content: text("content").notNull(),
    pageStart: integer("page_start"),
    pageEnd: integer("page_end"),
    estimatedMinutes: integer("estimated_minutes").notNull().default(15),
    keyConcepts: text("key_concepts").array().notNull().default([]),
  },
  (table) => [
    index("idx_sections_doc_order").on(table.documentId, table.orderIndex),
  ]
);

export const summaries = pgTable(
  "summaries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    sectionId: uuid("section_id").references(() => documentSections.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    contentMarkdown: text("content_markdown").notNull(),
    lengthPreset: summaryLengthEnum("length_preset").notNull().default("medium"),
    planGranularity: planGranularityEnum("plan_granularity")
      .notNull()
      .default("day"),
    scheduledDate: date("scheduled_date"),
    scheduledWeek: integer("scheduled_week"),
    scheduledWeekStart: date("scheduled_week_start"),
    isReviewed: boolean("is_reviewed").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_summaries_user_schedule").on(table.userId, table.scheduledDate),
  ]
);

export type Document = typeof documents.$inferSelect;
export type DocumentSection = typeof documentSections.$inferSelect;
export type Summary = typeof summaries.$inferSelect;
