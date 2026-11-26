import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { ToastProvider } from "@/components/ui/ToastProvider";
import "./globals.css";

/** S12 · Inter autohospedada por next/font; variable consumida en globals.css. */
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

/** SC 1.4.10 · Zoom permitido hasta 400 % (sin user-scalable/maximum-scale). */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ??
      "https://orion-web-0db515-62-72-8-25.sslip.io",
  ),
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
    <html lang="es" className={inter.variable}>
      <body className="min-h-dvh antialiased">
        <a
          href="#contenido-principal"
          className="sr-only focus-visible:fixed focus-visible:left-4 focus-visible:top-4 focus-visible:z-50 focus-visible:not-sr-only focus-visible:rounded-lg focus-visible:bg-orion focus-visible:px-4 focus-visible:py-2 focus-visible:text-sm focus-visible:font-semibold focus-visible:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orion"
        >
          Saltar al contenido principal
        </a>
        {children}
        <ToastProvider />
      </body>
    </html>
  );
}
