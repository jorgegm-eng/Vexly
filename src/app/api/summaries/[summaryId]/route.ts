import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { summaries } from "@/db/schema";
import { recordStudyActivity } from "@/lib/gamification/engine";
import { createClient } from "@/lib/supabase/server";

const PatchSummarySchema = z.object({
  isReviewed: z.boolean().optional(),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ summaryId: string }> }
) {
  try {
    const { summaryId } = await context.params;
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
    const parsed = PatchSummarySchema.safeParse(bodyJson);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos de actualización inválidos." },
        { status: 400 }
      );
    }

    const db = getDb();
    const [existing] = await db
      .select({ isReviewed: summaries.isReviewed })
      .from(summaries)
      .where(and(eq(summaries.id, summaryId), eq(summaries.userId, user.id)))
      .limit(1);

    if (!existing) {
      return NextResponse.json(
        { error: "Resumen no encontrado." },
        { status: 404 }
      );
    }

    const updateData: Partial<typeof summaries.$inferInsert> = {};
    if (typeof parsed.data.isReviewed === "boolean") {
      updateData.isReviewed = parsed.data.isReviewed;
    }
    if (parsed.data.scheduledDate !== undefined) {
      updateData.scheduledDate = parsed.data.scheduledDate;
      updateData.planGranularity = "day";
    }

    const [updated] = await db
      .update(summaries)
      .set(updateData)
      .where(and(eq(summaries.id, summaryId), eq(summaries.userId, user.id)))
      .returning();

    // Si acaba de marcarse como repasado, cuenta como actividad para la misión diaria
    if (parsed.data.isReviewed === true && !existing.isReviewed) {
      await recordStudyActivity(user.id, { tasksDelta: 1, minutesDelta: 3 });
    }

    return NextResponse.json({ summary: updated });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "No se pudo actualizar el resumen.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ summaryId: string }> }
) {
  try {
    const { summaryId } = await context.params;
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

    const db = getDb();
    await db
      .delete(summaries)
      .where(and(eq(summaries.id, summaryId), eq(summaries.userId, user.id)));

    return NextResponse.json({ deleted: true });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "No se pudo eliminar el resumen.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
