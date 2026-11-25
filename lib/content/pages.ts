import { createClient } from "@/lib/supabase/server";

export type PaginaPublica = { title: string; body: string };

/** Lee contenido publicado desde content.vw_public_pages. La vista aplica
 *  security_invoker y solo expone páginas con published_at <= now(). */
export async function leerPagina(slug: string): Promise<PaginaPublica | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .schema("content")
    .from("vw_public_pages")
    .select("title, body")
    .eq("slug", slug)
    .maybeSingle();

  return data ? { title: data.title, body: data.body } : null;
}
