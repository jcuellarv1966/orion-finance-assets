import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "./cn";

type Variante = "primary" | "secondary" | "ghost";
type Tamano = "sm" | "md";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variante;
  size?: Tamano;
  icon?: ReactNode;
}

const variantes: Record<Variante, string> = {
  primary:
    "bg-orion text-white hover:bg-orion-dark focus-visible:outline-orion",
  secondary:
    "bg-white text-orion border border-line hover:border-orion hover:bg-orion-soft",
  ghost: "bg-transparent text-orion hover:bg-orion-soft",
};

const tamanos: Record<Tamano, string> = {
  sm: "min-h-9 px-3 py-1.5 text-sm gap-1.5",
  md: "min-h-11 px-5 py-2.5 text-base gap-2",
};

/** Botón base del sistema visual ORIÓN. */
export function Button({
  variant = "primary",
  size = "md",
  icon,
  className,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center rounded-[var(--radius-control)] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        variantes[variant],
        tamanos[size],
        className,
      )}
      {...props}
    >
      {icon ? <span aria-hidden="true">{icon}</span> : null}
      {children}
    </button>
  );
}
