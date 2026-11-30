import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "./supabase/server";

export const getUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user;
});

export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

/** Only same-site paths are allowed as post-login destinations. */
export function safeNext(value: unknown) {
  if (typeof value !== "string" || !/^\/(?![/\\])[\w\-/]*$/.test(value)) return "/profile";
  return value;
}
