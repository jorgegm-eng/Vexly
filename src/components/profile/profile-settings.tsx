"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  ChevronDown,
  Globe,
  Loader2,
  LogOut,
  Pencil,
  Shuffle,
  Target,
  User,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  generateRandomAvatarUrl,
  PRESET_AVATARS,
} from "@/lib/profile/avatars";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const GOAL_OPTIONS = [3, 5, 8, 10] as const;

const TIMEZONE_OPTIONS = [
  { value: "Europe/Madrid", label: "España (Europe/Madrid)" },
  { value: "Atlantic/Canary", label: "Canarias (Atlantic/Canary)" },
  { value: "America/Mexico_City", label: "México (America/Mexico_City)" },
  { value: "America/Bogota", label: "Colombia / Perú (America/Bogota)" },
  { value: "America/Argentina/Buenos_Aires", label: "Argentina (Buenos Aires)" },
  { value: "America/Santiago", label: "Chile (America/Santiago)" },
  { value: "America/New_York", label: "EE. UU. Este (America/New_York)" },
  { value: "UTC", label: "UTC" },
] as const;

export function ProfileSettings({
  email,
  initialDisplayName,
  initialAvatarUrl,
  initialGoal,
  initialTimezone,
  statsSlot,
}: {
  email: string | null;
  initialDisplayName: string;
  initialAvatarUrl: string | null;
  initialGoal: number;
  initialTimezone: string;
  statsSlot?: ReactNode;
}) {
  const router = useRouter();
  const [editingProfile, setEditingProfile] = useState(false);
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialAvatarUrl);
  const [goal, setGoal] = useState(initialGoal);
  const [timezone, setTimezone] = useState(initialTimezone);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSave() {
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: displayName.trim() || "Estudiante",
          avatarUrl,
          dailyGoalTasks: goal,
          timezone,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "No se pudieron guardar los cambios.");
        return;
      }
      setSaved(true);
      router.refresh();
    } catch {
      setError("Error de conexión al guardar.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    if (!isSupabaseConfigured()) {
      router.push("/login");
      return;
    }
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Tarjeta Liquid Glass de identidad y avatar (desplegable) */}
      <Card variant="glass" className="space-y-0 overflow-hidden">
        <button
          type="button"
          onClick={() => setEditingProfile((prev) => !prev)}
          aria-expanded={editingProfile}
          className="flex w-full items-center justify-between gap-3 text-left cursor-pointer"
        >
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-primary/40 bg-secondary-container">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrl}
                  alt="Tu avatar"
                  width={64}
                  height={64}
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-7 w-7 text-primary" />
              )}
            </div>
            <div className="min-w-0 space-y-1">
              <p className="truncate font-display text-xl font-bold text-on-surface">
                {displayName || "Estudiante"}
              </p>
              {email && (
                <p className="truncate text-xs text-on-surface-variant">
                  {email}
                </p>
              )}
            </div>
          </div>

          <span className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-secondary-container px-3 text-xs font-semibold text-on-secondary-container transition-transform duration-[120ms] active:scale-95">
            <Pencil className="h-3.5 w-3.5" />
            <span>{editingProfile ? "Cerrar" : "Editar"}</span>
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 transition-transform duration-[200ms]",
                editingProfile && "rotate-180"
              )}
            />
          </span>
        </button>

        <AnimatePresence initial={false}>
          {editingProfile && (
            <motion.div
              key="profile-editor"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
              className="overflow-hidden"
            >
              <div className="mt-5 space-y-5 border-t border-outline-variant/40 pt-5">
                {/* Nombre visible */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="display-name"
                    className="block text-xs font-semibold text-on-surface-variant"
                  >
                    Nombre visible
                  </label>
                  <input
                    id="display-name"
                    type="text"
                    maxLength={60}
                    value={displayName}
                    onChange={(e) => {
                      setDisplayName(e.target.value);
                      setSaved(false);
                    }}
                    placeholder="Tu nombre"
                    className="h-11 w-full rounded-[14px] border border-outline-variant/70 bg-surface-container-lowest px-3.5 text-sm text-on-surface outline-none focus:border-primary"
                  />
                </div>

                {/* Galería de avatares predefinidos (DiceBear) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-on-surface-variant">
                      Elige tu avatar
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarUrl(generateRandomAvatarUrl());
                        setSaved(false);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-accent-container px-3 py-1 text-xs font-semibold text-on-accent-container transition-transform duration-[120ms] active:scale-95 cursor-pointer"
                    >
                      <Shuffle className="h-3.5 w-3.5" />
                      Sorpréndeme
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-2.5">
                    {PRESET_AVATARS.map((preset) => {
                      const selected = avatarUrl === preset.url;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setAvatarUrl(preset.url);
                            setSaved(false);
                          }}
                          title={preset.label}
                          className={cn(
                            "group flex aspect-square items-center justify-center overflow-hidden rounded-[16px] border p-1 transition-all duration-[120ms] ease-out active:scale-95 cursor-pointer",
                            selected
                              ? "border-primary bg-secondary-container ring-2 ring-primary/50"
                              : "border-outline-variant/50 bg-surface-container-lowest hover:border-primary/40"
                          )}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={preset.url}
                            alt={preset.label}
                            width={56}
                            height={56}
                            loading="lazy"
                            className="h-full w-full rounded-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>

      {statsSlot}

      {/* Ajustes de estudio */}
      <Card variant="tonal" className="space-y-5">
        <div className="space-y-2.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-secondary-container text-primary">
              <Target className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[16px] font-semibold leading-[22px] text-on-surface">
                Objetivo diario
              </p>
              <p className="text-xs text-on-surface-variant">
                Tareas necesarias para cumplir la misión diaria
              </p>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {GOAL_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setGoal(opt);
                  setSaved(false);
                }}
                className={cn(
                  "h-10 rounded-[12px] font-mono text-xs font-bold tabular-nums transition-all duration-[120ms] cursor-pointer",
                  goal === opt
                    ? "bg-primary text-on-primary shadow-[0_6px_16px_-6px_rgba(0,40,194,0.45)]"
                    : "border border-outline-variant/60 bg-surface-container-lowest text-on-surface-variant"
                )}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="h-px bg-outline-variant/40" />

        <div className="space-y-2.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-accent-container text-on-accent-container">
              <Globe className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[16px] font-semibold leading-[22px] text-on-surface">
                Zona horaria
              </p>
              <p className="text-xs text-on-surface-variant">
                Usada para reiniciar misiones y calcular tus rachas
              </p>
            </div>
          </div>

          <select
            value={timezone}
            onChange={(e) => {
              setTimezone(e.target.value);
              setSaved(false);
            }}
            className="h-11 w-full rounded-[14px] border border-outline-variant/70 bg-surface-container-lowest px-3.5 text-sm text-on-surface outline-none focus:border-primary"
          >
            {TIMEZONE_OPTIONS.map((tz) => (
              <option key={tz.value} value={tz.value}>
                {tz.label}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <p className="rounded-[12px] bg-error-container px-3.5 py-2.5 text-xs font-medium text-on-error-container">
            {error}
          </p>
        )}

        {saved && (
          <p className="flex items-center gap-1.5 rounded-[12px] bg-success-container px-3.5 py-2.5 text-xs font-semibold text-on-success-container">
            <CheckCircle2 className="h-4 w-4" />
            Perfil guardado correctamente.
          </p>
        )}

        <Button
          type="button"
          size="lg"
          className="w-full"
          disabled={saving}
          onClick={handleSave}
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Guardando...
            </>
          ) : (
            "Guardar cambios"
          )}
        </Button>
      </Card>

      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full"
        disabled={signingOut}
        onClick={handleSignOut}
      >
        <LogOut className="h-4 w-4" />
        {signingOut ? "Cerrando sesión..." : "Cerrar sesión"}
      </Button>
    </div>
  );
}
