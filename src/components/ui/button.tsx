import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold tracking-[0.1px] transition-all duration-[120ms] ease-out active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 min-h-11 px-5 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-on-primary shadow-[0_6px_18px_-6px_rgba(0,40,194,0.45)] hover:opacity-95",
        tonal:
          "bg-secondary-container text-on-secondary-container hover:opacity-90",
        accent:
          "bg-accent text-on-accent shadow-[0_6px_18px_-6px_rgba(0,168,150,0.45)] hover:opacity-95",
        onHero:
          "bg-white text-[#0028C2] shadow-[0_6px_18px_-6px_rgba(0,0,0,0.18)] hover:bg-white/95",
        glass:
          "glass-surface text-on-surface hover:opacity-95",
        outline:
          "border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low",
        ghost:
          "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface",
        destructive: "bg-error text-on-error hover:opacity-95",
      },
      size: {
        default: "h-11 px-5",
        sm: "h-9 min-h-9 px-3.5 text-xs",
        lg: "h-12 px-6 text-[15px]",
        icon: "h-11 w-11 px-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = "Button";
