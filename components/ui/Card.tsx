import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "./cn";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padded?: boolean;
  interactive?: boolean;
}

/** Tarjeta base con radio y elevación del sistema visual. */
export function Card({
  padded = true,
  interactive = false,
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "tarjeta-suave rounded-[var(--radius-card)] border border-line bg-white shadow-[var(--shadow-card)]",
        padded && "p-5",
        interactive &&
          "transition-[box-shadow,transform] hover:-translate-y-0.5 hover:shadow-[var(--shadow-raised)]",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export interface StatCardProps {
  label: string;
  value: ReactNode;
  hint?: string;
  icon?: ReactNode;
}

/** Tarjeta de indicador: etiqueta, valor y contexto en una sola jerarquía. */
export function StatCard({ label, value, hint, icon }: StatCardProps) {
  return (
    <Card className="flex items-start gap-4">
      {icon ? (
        <span
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orion-soft text-orion"
        >
          {icon}
        </span>
      ) : null}
      <div className="min-w-0">
        <p className="text-sm font-medium text-ink-muted">{label}</p>
        <p className="mt-1 text-2xl font-bold tracking-tight text-orion-dark">
          {value}
        </p>
        {hint ? <p className="mt-1 text-sm text-ink-muted">{hint}</p> : null}
      </div>
    </Card>
  );
}
