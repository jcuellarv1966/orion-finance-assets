"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { IconButton } from "./IconButton";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}

/** Diálogo accesible con Escape, foco inicial y retorno de foco (S15 · UX-28). */
export function Modal({ open, onClose, title, children, footer }: ModalProps) {
  const tituloId = useId();
  const dialogo = useRef<HTMLDivElement>(null);
  const anterior = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    anterior.current = document.activeElement as HTMLElement | null;
    dialogo.current?.querySelector<HTMLElement>("button, input, select, textarea, a[href]")?.focus();
    const alPulsar = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") onClose();
    };
    document.addEventListener("keydown", alPulsar);
    return () => {
      document.removeEventListener("keydown", alPulsar);
      anterior.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[rgba(11,31,58,0.6)]"
        onClick={onClose}
      />
      <div
        ref={dialogo}
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        className="relative w-full max-w-lg rounded-[var(--radius-card)] bg-white p-6 shadow-[var(--shadow-raised)]"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={tituloId} className="text-xl font-bold text-orion-dark">
            {title}
          </h2>
          <IconButton label="Cerrar diálogo" variant="ghost" onClick={onClose}>
            <X size={20} />
          </IconButton>
        </div>
        <div className="space-y-4 text-sm leading-6 text-ink-muted">{children}</div>
        {footer ? <div className="mt-6 flex flex-wrap gap-3">{footer}</div> : null}
      </div>
    </div>
  );
}
