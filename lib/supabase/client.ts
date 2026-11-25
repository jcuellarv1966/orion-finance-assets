import { createBrowserClient } from "@supabase/ssr";
import { readPublicEnv } from "@/lib/env";

/** Cliente para Client Components. createBrowserClient ya aplica singleton. */
export function createClient() {
  const { url, publishableKey } = readPublicEnv();
  return createBrowserClient(url, publishableKey);
}
