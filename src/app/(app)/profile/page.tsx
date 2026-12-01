import { Globe, LogIn, Target } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/card";

export default function ProfilePage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-display text-[30px] font-bold leading-[36px] tracking-[-0.5px] text-on-surface">
          Perfil y ajustes
        </h1>
        <p className="text-sm leading-5 text-on-surface-variant">
          Configura tu meta diaria y preferencias de estudio.
        </p>
      </header>

      <Card variant="tonal" className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-secondary-container text-primary">
              <Target className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[16px] font-semibold leading-[22px] text-on-surface">
                Objetivo diario
              </p>
              <p className="text-xs text-on-surface-variant">
                Tareas para completar la misión
              </p>
            </div>
          </div>
          <Badge variant="primary" className="font-mono tabular-nums">
            5 tareas
          </Badge>
        </div>

        <div className="h-px bg-outline-variant/40" />

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-accent-container text-on-accent-container">
              <Globe className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[16px] font-semibold leading-[22px] text-on-surface">
                Zona horaria
              </p>
              <p className="text-xs text-on-surface-variant">
                Usada para misiones y rachas
              </p>
            </div>
          </div>
          <Badge variant="tonal" shape="rounded" className="font-mono">
            Europe/Madrid
          </Badge>
        </div>
      </Card>

      <Link
        href="/login"
        className={buttonVariants({
          variant: "outline",
          size: "lg",
          className: "w-full",
        })}
      >
        <LogIn className="h-4 w-4" />
        Iniciar sesión o cambiar cuenta
      </Link>
    </div>
  );
}
