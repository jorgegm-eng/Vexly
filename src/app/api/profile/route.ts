import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { dailyMissions, profiles } from "@/db/schema";
import { ensureProfile, getLocalDateString } from "@/lib/gamification/engine";
import { createClient } from "@/lib/supabase/server";

const UpdateProfileSchema = z.object({
  displayName: z.string().trim().min(1).max(60).optional(),
  avatarUrl: z
    .string()
    .url()
    .refine(
      (url) => url.startsWith("https://api.dicebear.com/") || url.startsWith("https://"),
      "URL de avatar no válida"
    )
    .nullable()
    .optional(),
  dailyGoalTasks: z.number().int().min(1).max(30).optional(),
  timezone: z.string().min(2).max(80).optional(),
});

export async function PATCH(request: Request) {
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
    const parsed = UpdateProfileSchema.safeParse(bodyJson);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Ajustes de perfil inválidos." },
        { status: 400 }
      );
    }

    const db = getDb();
    const current = await ensureProfile(user.id);

    const nextDisplayName =
      parsed.data.displayName !== undefined
        ? parsed.data.displayName
        : current.displayName;
    const nextAvatarUrl =
      parsed.data.avatarUrl !== undefined
        ? parsed.data.avatarUrl
        : current.avatarUrl;
    const nextGoal = parsed.data.dailyGoalTasks ?? current.dailyGoalTasks;
    const nextTz = parsed.data.timezone ?? current.timezone;

    const [updated] = await db
      .update(profiles)
      .set({
        displayName: nextDisplayName,
        avatarUrl: nextAvatarUrl,
        dailyGoalTasks: nextGoal,
        timezone: nextTz,
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, user.id))
      .returning();

    // Si cambió el objetivo diario, actualizamos la misión de hoy si sigue pendiente
    if (parsed.data.dailyGoalTasks !== undefined) {
      const todayIso = getLocalDateString(nextTz);
      await db
        .update(dailyMissions)
        .set({
          targetCount: nextGoal,
          title: `Completa ${nextGoal} ${nextGoal === 1 ? "tarea" : "tareas"} hoy`,
        })
        .where(
          and(
            eq(dailyMissions.userId, user.id),
            eq(dailyMissions.missionDate, todayIso),
            eq(dailyMissions.status, "pending")
          )
        );
    }

    return NextResponse.json({ profile: updated });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "No se pudieron guardar los ajustes.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
