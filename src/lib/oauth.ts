import { supabaseEnv } from "./supabase/env";

export const OAUTH_PROVIDERS = ["google", "github"] as const;
export type OAuthProvider = (typeof OAUTH_PROVIDERS)[number];

/** Providers switched on in Supabase, so the UI never offers a dead button. */
export async function enabledProviders(): Promise<OAuthProvider[]> {
  const { url, key } = supabaseEnv();
  try {
    const response = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: key },
      next: { revalidate: 300 },
    });
    if (!response.ok) return [];
    const { external } = (await response.json()) as { external?: Record<string, boolean> };
    return OAUTH_PROVIDERS.filter((provider) => external?.[provider]);
  } catch {
    return [];
  }
}
