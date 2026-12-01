import { Home } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/card";

export default function NotFoundPage() {
  return (
    <main className="animate-surface-enter mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-center px-5 py-10">
      <Card variant="glass" className="space-y-5 text-center">
        <div className="flex justify-center">
          <Badge variant="primary" className="font-mono text-sm">
            404
          </Badge>
        </div>
        <div className="space-y-1.5">
          <h1 className="font-display text-[26px] font-bold leading-[32px] text-on-surface">
            Página no encontrada
          </h1>
          <p className="text-sm leading-5 text-on-surface-variant">
            Este enlace no existe o el temario fue eliminado.
          </p>
        </div>
        <Link
          href="/"
          className={buttonVariants({ size: "lg", className: "w-full" })}
        >
          <Home className="h-4 w-4" />
          Volver a Hoy
        </Link>
      </Card>
    </main>
  );
}
