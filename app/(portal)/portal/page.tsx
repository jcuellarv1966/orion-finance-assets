import { redirect } from "next/navigation";
import { getVerifiedClaims } from "@/lib/auth/claims";
import { destinoPorRol } from "@/lib/auth/redirect";

export const dynamic = "force-dynamic";

/** Destino por defecto del callback cuando no se indicó un `next` explícito. */
export default async function PortalIndex() {
  const claims = await getVerifiedClaims();
  redirect(destinoPorRol(claims?.role));
}
