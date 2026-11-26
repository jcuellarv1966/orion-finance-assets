import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "./cn";

export interface IconButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Nombre accesible obligatorio: un icono solo no basta como etiqueta. */
  label: string;
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost";
}

const variantes = {
  primary: "bg-orion text-white hover:bg-orion-dark",
  secondary: "bg-white text-orion border border-line hover:bg-orion-soft",
  ghost: "bg-transparent text-orion hover:bg-orion-soft",
} as const;

/** Botón de solo icono con nombre accesible garantizado. */
export function IconButton({
  label,
  children,
  variant = "secondary",
  className,
  type = "button",
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        variantes[variant],
        className,
      )}
      {...props}
    >
      <span aria-hidden="true">{children}</span>
    </button>
  );
}
