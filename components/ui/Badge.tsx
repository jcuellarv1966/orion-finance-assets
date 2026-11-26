import type { HTMLAttributes } from "react";
import { cn } from "./cn";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: "neutral" | "info" | "success" | "warning" | "danger";
}

const tonos = {
  neutral: "bg-slate-100 text-slate-700",
  info: "bg-orion-soft text-orion-dark",
  success: "bg-emerald-50 text-emerald-700",
  warning: "bg-amber-50 text-amber-800",
  danger: "bg-red-50 text-red-700",
} as const;

/** Etiqueta breve de estado, alineada con los helpers de lib/domain. */
export function Badge({
  tone = "neutral",
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex min-h-6 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        tonos[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
