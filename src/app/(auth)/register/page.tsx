"use client";

import { Sparkles } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const configured = isSupabaseConfigured();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!configured) {
      setError(
        "Configura NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY en .env.local para crear cuentas."
      );
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (authError) {
        setError(authError.message);
        return;
      }

      setSuccess(
        "Cuenta creada. Revisa tu correo para confirmar tu email o inicia sesión."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="animate-surface-enter mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-center px-5 py-10">
      <div className="mb-8 flex flex-col items-center text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-[18px] bg-gradient-to-br from-[#2D47D9] to-[#0028C2] text-white shadow-[0_12px_28px_-8px_rgba(0,40,194,0.45)]">
          <Sparkles className="h-7 w-7" />
        </div>
        <h1 className="font-display text-[30px] font-bold leading-[36px] tracking-[-0.5px] text-on-surface">
          Crea tu cuenta
        </h1>
        <p className="mt-1.5 text-sm leading-5 text-on-surface-variant">
          Empieza a estudiar con planes generados por IA
        </p>
      </div>

      <Card variant="glass" className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="name"
              className="block text-xs font-semibold tracking-[0.2px] text-on-surface-variant"
            >
              Nombre
            </label>
            <input
              id="name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tu nombre"
              className="h-12 w-full rounded-[16px] border border-outline-variant/70 bg-surface-container-lowest px-4 text-sm text-on-surface outline-none transition-colors duration-[120ms] focus:border-primary"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="email"
              className="block text-xs font-semibold tracking-[0.2px] text-on-surface-variant"
            >
              Correo electrónico
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@email.com"
              className="h-12 w-full rounded-[16px] border border-outline-variant/70 bg-surface-container-lowest px-4 text-sm text-on-surface outline-none transition-colors duration-[120ms] focus:border-primary"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="password"
              className="block text-xs font-semibold tracking-[0.2px] text-on-surface-variant"
            >
              Contraseña
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              className="h-12 w-full rounded-[16px] border border-outline-variant/70 bg-surface-container-lowest px-4 text-sm text-on-surface outline-none transition-colors duration-[120ms] focus:border-primary"
            />
          </div>

          {error && (
            <p className="rounded-[12px] bg-error-container px-3.5 py-2.5 text-xs font-medium text-on-error-container">
              {error}
            </p>
          )}

          {success && (
            <p className="rounded-[12px] bg-success-container px-3.5 py-2.5 text-xs font-medium text-on-success-container">
              {success}
            </p>
          )}

          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading ? "Creando cuenta..." : "Crear cuenta"}
          </Button>
        </form>
      </Card>

      <p className="mt-6 text-center text-sm text-on-surface-variant">
        ¿Ya tienes cuenta?{" "}
        <Link href="/login" className="font-semibold text-primary">
          Iniciar sesión
        </Link>
      </p>
    </main>
  );
}
