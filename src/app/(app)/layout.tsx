import { eq } from "drizzle-orm";
import { BottomNav } from "@/components/layout/bottom-nav";
import { TopBar } from "@/components/layout/top-bar";
import { getDb } from "@/db";
import { profiles } from "@/db/schema";
import { computeEffectiveStreak } from "@/lib/gamification/engine";
import { createClient } from "@/lib/supabase/server";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let streak = 0;
  let avatarUrl: string | null = null;

  try {
    const supabase = await createClient();
    const user = supabase ? (await supabase.auth.getUser()).data.user : null;

    if (user && process.env.DATABASE_URL) {
      const db = getDb();
      const [profile] = await db
        .select({
          currentStreak: profiles.currentStreak,
          lastCompletedDate: profiles.lastCompletedDate,
          timezone: profiles.timezone,
          avatarUrl: profiles.avatarUrl,
        })
        .from(profiles)
        .where(eq(profiles.id, user.id))
        .limit(1);

      if (profile) {
        streak = computeEffectiveStreak(profile);
        avatarUrl = profile.avatarUrl;
      }
    }
  } catch {
    // Mantiene valores por defecto si no hay conexión
  }

  return (
    <div className="min-h-dvh">
      <TopBar streak={streak} avatarUrl={avatarUrl} />
      <main className="animate-surface-enter mx-auto w-full max-w-[480px] px-5 pt-5 pb-28">
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
