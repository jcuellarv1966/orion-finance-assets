"use client";

/** S13 · Navegación pública: menú móvil colapsable + estado activo (UX-09/10). */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { cn } from "@/components/ui/cn";

const ENLACES = [
  { href: "/", label: "Inicio" },
  { href: "/institucional", label: "Institucional" },
  { href: "/educacion", label: "Educación" },
  { href: "/seminarios", label: "Seminarios" },
  { href: "/legal", label: "Legal" },
];

export function MainNav() {
  const [abierto, setAbierto] = useState(false);
  const ruta = usePathname();
  const botonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const alPulsar = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") {
        setAbierto(false);
        botonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", alPulsar);
    return () => document.removeEventListener("keydown", alPulsar);
  }, [abierto]);

  const claseEnlace = (activo: boolean) =>
    cn(
      "inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors",
      activo
        ? "bg-orion-soft text-orion-dark"
        : "text-ink-muted hover:bg-orion-soft hover:text-orion",
    );

  return (
    <div className="flex w-full items-center justify-end gap-3 md:w-auto">
      <button
        ref={botonRef}
        type="button"
        aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
        aria-expanded={abierto}
        aria-controls="menu-principal"
        onClick={() => setAbierto((valor) => !valor)}
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[var(--radius-control)] border border-line bg-white text-orion md:hidden"
      >
        {abierto ? (
          <X size={20} aria-hidden="true" />
        ) : (
          <Menu size={20} aria-hidden="true" />
        )}
      </button>

      <nav
        id="menu-principal"
        aria-label="Navegación principal"
        className={cn(
          "w-full flex-col gap-1 rounded-xl border border-line bg-white p-3 md:flex md:w-auto md:flex-row md:items-center md:gap-1 md:border-0 md:p-0",
          abierto ? "flex" : "hidden",
        )}
      >
        {ENLACES.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={ruta === href ? "page" : undefined}
            onClick={() => setAbierto(false)}
            className={claseEnlace(ruta === href)}
          >
            {label}
          </Link>
        ))}
        <Link
          href="/login"
          aria-current={ruta === "/login" ? "page" : undefined}
          onClick={() => setAbierto(false)}
          className={cn(
            "inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-orion underline underline-offset-4 hover:bg-orion-soft",
            ruta === "/login" && "bg-orion-soft",
          )}
        >
          Acceso clientes
        </Link>
      </nav>
    </div>
  );
}
