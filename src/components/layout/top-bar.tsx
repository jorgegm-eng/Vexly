import { Flame, User } from "lucide-react";
import Link from "next/link";

export function TopBar({
  streak = 0,
  avatarUrl,
}: {
  streak?: number;
  avatarUrl?: string | null;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-outline-variant/40 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[480px] items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icon.svg"
            alt="Logo de Vexly"
            width={36}
            height={36}
            className="h-9 w-9 rounded-[12px] shadow-[0_6px_16px_-6px_rgba(0,40,194,0.45)]"
          />
          <span className="font-display text-xl font-bold tracking-[-0.25px] text-on-surface">
            Vexly
          </span>
        </Link>

        <div className="flex items-center gap-2.5">
          <Link
            href="/calendar"
            aria-label={`Racha actual: ${streak} días`}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-accent-container px-3 font-mono text-[13px] font-bold tabular-nums text-on-accent-container transition-transform duration-[120ms] ease-out active:scale-[0.96]"
          >
            <Flame className="h-4 w-4 text-accent fill-accent" />
            <span>{streak}</span>
          </Link>

          <Link
            href="/profile"
            aria-label="Perfil y ajustes"
            className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-outline-variant/60 bg-surface-container-lowest text-on-surface-variant transition-colors duration-[120ms] ease-out hover:bg-surface-container-low hover:text-on-surface active:scale-[0.96]"
          >
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt="Tu perfil"
                width={36}
                height={36}
                className="h-full w-full object-cover"
              />
            ) : (
              <User className="h-4 w-4" />
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
