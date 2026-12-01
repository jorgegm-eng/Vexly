"use client";

import { motion } from "framer-motion";
import { BookOpen, CalendarDays, Flame, ListChecks } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Hoy", icon: Flame },
  { href: "/plans", label: "Plan", icon: ListChecks },
  { href: "/syllabus", label: "Temario", icon: BookOpen },
  { href: "/calendar", label: "Calendario", icon: CalendarDays },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegación principal"
      className="glass-dock fixed inset-x-0 bottom-0 z-40"
    >
      <div className="mx-auto grid h-[72px] max-w-[480px] grid-cols-4 items-center px-3 pb-safe">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive =
            href === "/" ? pathname === "/" : pathname.startsWith(href);

          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium leading-[14px] tracking-[0.25px] transition-colors duration-[120ms] ease-out active:scale-[0.95]",
                isActive
                  ? "font-semibold text-primary"
                  : "text-on-surface-variant hover:text-on-surface"
              )}
            >
              <span className="relative flex h-8 w-16 items-center justify-center">
                {isActive && (
                  <motion.span
                    layoutId="bottom-nav-pill"
                    transition={{
                      type: "spring",
                      stiffness: 420,
                      damping: 32,
                    }}
                    className="absolute inset-0 rounded-full bg-secondary-container"
                  />
                )}
                <Icon
                  className="relative z-10 h-5 w-5"
                  strokeWidth={isActive ? 2.3 : 1.9}
                />
              </span>
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
