import { createAdminClient } from "@/lib/supabase/admin";

/** Bucket privado creado en el VPS vía Storage API (S4-02). */
export const DOCUMENTS_BUCKET = "orion-documents";

/**
 * Sube el archivo con la clave de servicio: el bucket no expone políticas
 * `storage.objects`, así que el acceso se concede solo desde Route Handlers
 * que verifican rol y RLS antes de entregar un enlace firmado.
 */
export async function subirArchivoDocumento(
  path: string,
  archivo: File,
): Promise<void> {
  const admin = createAdminClient();
  const contenido = Buffer.from(await archivo.arrayBuffer());
  const { error } = await admin.storage
    .from(DOCUMENTS_BUCKET)
    .upload(path, contenido, { contentType: archivo.type, upsert: false });

  if (error) {
    throw new Error(`No se pudo subir el archivo: ${error.message}`);
  }
}

export async function eliminarArchivoDocumento(path: string): Promise<void> {
  const admin = createAdminClient();
  await admin.storage.from(DOCUMENTS_BUCKET).remove([path]);
}

/** Enlace temporal al_archivo privado; nunca se exponen URLs publicas. */
export async function urlFirmadaDocumento(
  path: string,
  expiresIn = 3600,
): Promise<string> {
  const admin = createAdminClient();
  const { data, error } = await admin.storage
    .from(DOCUMENTS_BUCKET)
    .createSignedUrl(path, expiresIn);

  if (error || !data?.signedUrl) {
    throw new Error("No se pudo generar el enlace de descarga.");
  }
  return data.signedUrl;
}
