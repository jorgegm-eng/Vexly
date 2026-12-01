import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  variant = "tonal",
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  variant?: "tonal" | "tonalLow" | "glass" | "hero";
}) {
  const styles = {
    tonal:
      "bg-surface-container-lowest border border-outline-variant/50 text-on-surface",
    tonalLow:
      "bg-surface-container-low border border-outline-variant/40 text-on-surface",
    glass: "glass-surface text-on-surface",
    hero: "glass-hero text-white",
  };

  return (
    <div
      className={cn("rounded-[20px] p-5", styles[variant], className)}
      {...props}
    />
  );
}

export function Badge({
  className,
  variant = "tonal",
  shape = "pill",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  variant?:
    | "tonal"
    | "primary"
    | "accent"
    | "success"
    | "warning"
    | "error"
    | "onHero";
  shape?: "pill" | "rounded";
}) {
  const styles = {
    tonal: "bg-surface-container text-on-surface-variant",
    primary: "bg-secondary-container text-on-secondary-container",
    accent: "bg-accent-container text-on-accent-container",
    success: "bg-success-container text-on-success-container",
    warning: "bg-warning-container text-on-warning-container",
    error: "bg-error-container text-on-error-container",
    onHero: "bg-white/18 text-white border border-white/25 backdrop-blur-md",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold leading-4 tracking-[0.2px]",
        shape === "pill" ? "rounded-full" : "rounded-[12px]",
        styles[variant],
        className
      )}
      {...props}
    />
  );
}

export function ProgressBar({
  value,
  max = 100,
  tone = "primary",
  className,
}: {
  value: number;
  max?: number;
  tone?: "primary" | "accent" | "onHero";
  className?: string;
}) {
  const pct = Math.min(100, Math.max(0, Math.round((value / max) * 100)));

  const trackStyles = {
    primary: "bg-surface-container-high",
    accent: "bg-accent-container",
    onHero: "bg-white/20",
  };

  const fillStyles = {
    primary: "bg-primary",
    accent: "bg-accent",
    onHero: "bg-[#00E5CC]",
  };

  return (
    <div
      className={cn(
        "h-2 w-full overflow-hidden rounded-full",
        trackStyles[tone],
        className
      )}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn(
          "h-full rounded-full transition-all duration-[240ms] ease-[cubic-bezier(0.2,0,0,1)]",
          fillStyles[tone]
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
