import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getVerifiedClaims } from "@/lib/auth/claims";
import { safeNextPath } from "@/lib/auth/redirect";
import { hasVerifiedTotpFactor } from "@/lib/auth/mfa";
import { MfaChallenge } from "./mfa-challenge";
import { MfaEnroll } from "./mfa-enroll";

export const metadata: Metadata = { title: "Verificación en dos pasos" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ next?: string }> };

export default async function MfaPage({ searchParams }: Props) {
  const params = await searchParams;
  const next = safeNextPath(params.next, "/portal");
  const claims = await getVerifiedClaims();

  if (!claims) redirect("/login");
  if (claims.aal === "aal2") redirect(next);

  const supabase = await createClient();
  const { data } = await supabase.auth.mfa.listFactors();
  const factores = (data?.totp ?? []).map((factor) => ({
    id: factor.id,
    factor_type: factor.factor_type,
    status: factor.status,
  }));

  return hasVerifiedTotpFactor(factores) ? (
    <MfaChallenge
      factorId={factores.find((f) => f.status === "verified")!.id}
      next={next}
    />
  ) : (
    <MfaEnroll next={next} />
  );
}
