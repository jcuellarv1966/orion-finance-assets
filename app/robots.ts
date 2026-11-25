import type { MetadataRoute } from "next";

/** S3-11 · indexación pública sin exponer zonas autenticadas ni APIs. */
export function baseUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "http://127.0.0.1:3000").replace(/\/$/, "");
}

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/login",
        "/mfa",
        "/auth/",
        "/portal/",
        "/intranet/",
        "/extranet/",
        "/api/",
      ],
    },
    sitemap: `${baseUrl()}/sitemap.xml`,
  };
}
