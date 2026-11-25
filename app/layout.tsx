import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ORIÓN · Gestión de Inversiones y Patrimonio",
    template: "%s · ORIÓN",
  },
  description:
    "Plataforma institucional de gestión de inversiones y patrimonio. Nuevo Chimbote, Perú.",
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-PE">
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
