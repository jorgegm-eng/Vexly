"use client";

import { RefreshCw, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function OfflinePage() {
  return (
    <main className="animate-surface-enter mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-center px-5 py-10">
      <Card variant="glass" className="space-y-5 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[16px] bg-secondary-container text-primary">
          <WifiOff className="h-7 w-7" />
        </div>
        <div className="space-y-1.5">
          <h1 className="font-display text-[26px] font-bold leading-[32px] text-on-surface">
            Sin conexión a internet
          </h1>
          <p className="text-sm leading-5 text-on-surface-variant">
            Comprueba tu Wi-Fi o datos móviles para seguir sincronizando tu plan
            de estudio y tu racha.
          </p>
        </div>
        <Button
          type="button"
          size="lg"
          className="w-full"
          onClick={() => window.location.reload()}
        >
          <RefreshCw className="h-4 w-4" />
          Reintentar
        </Button>
      </Card>
    </main>
  );
}
