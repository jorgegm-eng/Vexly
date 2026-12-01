"use client";

import { AlertTriangle, Home, RefreshCw } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="animate-surface-enter mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-center px-5 py-10">
      <Card variant="glass" className="space-y-5 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[16px] bg-error-container text-error">
          <AlertTriangle className="h-7 w-7" />
        </div>
        <div className="space-y-1.5">
          <h1 className="font-display text-[26px] font-bold leading-[32px] text-on-surface">
            Algo no salió como esperábamos
          </h1>
          <p className="text-sm leading-5 text-on-surface-variant">
            Ha ocurrido un error inesperado al cargar esta pantalla. Puedes
            reintentarlo ahora mismo.
          </p>
        </div>
        <div className="space-y-2.5">
          <Button size="lg" className="w-full" onClick={() => reset()}>
            <RefreshCw className="h-4 w-4" />
            Reintentar
          </Button>
          <Link
            href="/"
            className={buttonVariants({
              variant: "outline",
              size: "lg",
              className: "w-full",
            })}
          >
            <Home className="h-4 w-4" />
            Volver a Hoy
          </Link>
        </div>
      </Card>
    </main>
  );
}
