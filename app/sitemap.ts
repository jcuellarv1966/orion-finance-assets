import type { MetadataRoute } from "next";
import { baseUrl } from "./robots";

/** S3-11 · solo páginas públicas: nunca login, portal, intranet ni extranet. */
const PUBLICAS = ["/", "/institucional", "/educacion", "/seminarios", "/legal"];
const ACTUALIZADO = new Date("2026-11-24T00:00:00.000Z");

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLICAS.map((ruta) => ({
    url: `${baseUrl()}${ruta}`,
    lastModified: ACTUALIZADO,
    changeFrequency: ruta === "/seminarios" ? "weekly" : "monthly",
    priority: ruta === "/" ? 1 : 0.7,
  }));
}
