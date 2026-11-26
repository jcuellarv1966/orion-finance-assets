import type { ReactNode } from "react";
import { Card } from "./Card";

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
}

/** Estado vacío con orientación y acción opcional (S14 · UX-21). */
export function EmptyState({
  title,
  description,
  icon,
  action,
}: EmptyStateProps) {
  return (
    <Card className="flex flex-col items-center gap-3 py-10 text-center">
      {icon ? (
        <span
          aria-hidden="true"
          className="flex h-12 w-12 items-center justify-center rounded-xl bg-orion-soft text-orion"
        >
          {icon}
        </span>
      ) : null}
      <h2 className="text-lg font-semibold text-orion-dark">{title}</h2>
      {description ? (
        <p className="max-w-md text-sm leading-6 text-ink-muted">{description}</p>
      ) : null}
      {action}
    </Card>
  );
}
