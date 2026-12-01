import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { documents, documentSections, summaries } from "@/db/schema";
import { generateStudySummary } from "@/lib/ai/generate-summary";
import { createClient } from "@/lib/supabase/server";
import { formatIsoDate } from "@/lib/utils/dates";

export const maxDuration = 60;

const CreateSummarySchema = z.object({
  documentId: z.string().uuid(),
  sectionId: z.string().uuid().nullable().optional(),
  lengthPreset: z.enum(["brief", "medium", "detailed"]).default("medium"),
  planGranularity: z.enum(["day", "week"]).default("day"),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  scheduledWeekOffset: z.number().int().min(0).max(12).optional(),
});

function getIsoWeekNumber(date: Date): number {
  const temp = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  );
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  return Math.ceil(((temp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

function getMondayOfOffsetWeek(offsetWeeks: number): Date {
  const now = new Date();
  const day = now.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMonday + offsetWeeks * 7);
  return monday;
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase no está configurado." },
        { status: 500 }
      );
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Debes iniciar sesión." },
        { status: 401 }
      );
    }

    const bodyJson = await request.json().catch(() => null);
    const parsed = CreateSummarySchema.safeParse(bodyJson);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Parámetros inválidos para generar el resumen." },
        { status: 400 }
      );
    }

    const {
      documentId,
      sectionId,
      lengthPreset,
      planGranularity,
      scheduledDate,
      scheduledWeekOffset,
    } = parsed.data;

    const db = getDb();
    const [doc] = await db
      .select()
      .from(documents)
      .where(and(eq(documents.id, documentId), eq(documents.userId, user.id)))
      .limit(1);

    if (!doc) {
      return NextResponse.json(
        { error: "Documento no encontrado." },
        { status: 404 }
      );
    }

    let sourceTitle = doc.title;
    let sourceContent = doc.extractedText ?? "";
    let resolvedSectionId: string | null = null;

    if (sectionId) {
      const [section] = await db
        .select()
        .from(documentSections)
        .where(
          and(
            eq(documentSections.id, sectionId),
            eq(documentSections.documentId, doc.id)
          )
        )
        .limit(1);

      if (!section) {
        return NextResponse.json(
          { error: "Sección del temario no encontrada." },
          { status: 404 }
        );
      }

      sourceTitle = `${section.orderIndex}. ${section.title}`;
      sourceContent = section.content;
      resolvedSectionId = section.id;
    }

    if (!sourceContent.trim()) {
      return NextResponse.json(
        { error: "No hay texto disponible para resumir." },
        { status: 400 }
      );
    }

    const contentMarkdown = await generateStudySummary({
      title: sourceTitle,
      content: sourceContent,
      lengthPreset,
    });

    let finalScheduledDate: string | null = null;
    let finalScheduledWeek: number | null = null;
    let finalScheduledWeekStart: string | null = null;

    if (planGranularity === "day") {
      finalScheduledDate = scheduledDate ?? formatIsoDate(new Date());
    } else {
      const monday = getMondayOfOffsetWeek(scheduledWeekOffset ?? 0);
      finalScheduledWeek = getIsoWeekNumber(monday);
      finalScheduledWeekStart = formatIsoDate(monday);
    }

    const [created] = await db
      .insert(summaries)
      .values({
        userId: user.id,
        documentId: doc.id,
        sectionId: resolvedSectionId,
        title: resolvedSectionId
          ? `Resumen · ${sourceTitle}`
          : `Resumen completo · ${doc.title}`,
        contentMarkdown,
        lengthPreset,
        planGranularity,
        scheduledDate: finalScheduledDate,
        scheduledWeek: finalScheduledWeek,
        scheduledWeekStart: finalScheduledWeekStart,
        isReviewed: false,
      })
      .returning();

    return NextResponse.json({ summary: created });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "No se pudo generar el resumen con IA.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
