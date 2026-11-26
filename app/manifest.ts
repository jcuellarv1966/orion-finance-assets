import type { MetadataRoute } from "next";

/** S16 · Manifiesto PWA básico para el portal ORIÓN. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ORIÓN · Gestión de Inversiones y Patrimonio",
    short_name: "ORIÓN",
    description:
      "Plataforma institucional de gestión de inversiones y patrimonio. Nuevo Chimbote, Perú.",
    start_url: "/",
    display: "standalone",
    background_color: "#eef1f5",
    theme_color: "#0047ab",
    lang: "es",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/logo.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
