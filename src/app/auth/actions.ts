"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Dictionary } from "@/i18n/dictionaries";
import { safeNext } from "@/lib/auth";
import { OAUTH_PROVIDERS } from "@/lib/oauth";
import { createClient } from "@/lib/supabase/server";

export type AuthError = keyof Dictionary["auth"]["errors"];
export type AuthState = { error?: AuthError; sent?: boolean; email?: string };

const KNOWN_ERRORS: Record<string, AuthError> = {
  invalid_credentials: "credentials",
  email_not_confirmed: "unconfirmed",
  weak_password: "password",
  email_address_invalid: "email",
  validation_failed: "email",
  user_already_exists: "exists",
  email_exists: "exists",
  signup_disabled: "disabled",
  over_email_send_rate_limit: "rate",
  over_request_rate_limit: "rate",
};

const toError = (code?: string): AuthError => KNOWN_ERRORS[code ?? ""] ?? "generic";

function readCredentials(form: FormData) {
  return {
    email: String(form.get("email") ?? "").trim(),
    password: String(form.get("password") ?? ""),
  };
}

async function callbackUrl(next: string) {
  const list = await headers();
  const origin = list.get("origin") ?? `https://${list.get("host")}`;
  return `${origin}/auth/callback?next=${encodeURIComponent(next)}`;
}

export async function logIn(_: AuthState, form: FormData): Promise<AuthState> {
  const { email, password } = readCredentials(form);
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: toError(error.code), email };

  revalidatePath("/", "layout");
  redirect(safeNext(form.get("next")));
}

export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  const { email, password } = readCredentials(form);
  if (password.length < 8) return { error: "password", email };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: await callbackUrl("/profile/edit") },
  });
  if (error) return { error: toError(error.code), email };
  // No session means Supabase is waiting for the address to be confirmed.
  if (!data.session) return { sent: true, email };

  revalidatePath("/", "layout");
  redirect("/profile/edit");
}

export async function logInWithProvider(form: FormData) {
  const provider = OAUTH_PROVIDERS.find((name) => name === form.get("provider"));
  if (!provider) redirect("/login?error=generic");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: await callbackUrl(safeNext(form.get("next"))) },
  });
  redirect(error || !data.url ? "/login?error=generic" : data.url);
}

export async function logOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  revalidatePath("/", "layout");
  redirect("/");
}
