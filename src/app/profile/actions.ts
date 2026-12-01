"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import type { ProfileSkill } from "@/lib/profile/types";
import { validateProfile, type ProfileError } from "@/lib/profile/validate";
import { createClient } from "@/lib/supabase/server";

type Result = { error: ProfileError };

/** Applies only differences: deleting a skill also discards its endorsements. */
async function syncSkills(supabase: SupabaseClient, userId: string, wanted: ProfileSkill[]) {
  const { data, error } = await supabase
    .from("user_skills")
    .select("id, skill_id, skill_type, proficiency")
    .eq("user_id", userId);
  if (error) return false;

  const current = data as (ProfileSkill & { id: string })[];
  const same = (a: ProfileSkill, b: ProfileSkill) =>
    a.skill_id === b.skill_id && a.skill_type === b.skill_type;

  const removed = current.filter((row) => !wanted.some((skill) => same(row, skill)));
  const added = wanted.filter((skill) => !current.some((row) => same(row, skill)));
  const changed = wanted.flatMap((skill) => {
    const row = current.find((item) => same(item, skill));
    return row && row.proficiency !== skill.proficiency ? [{ id: row.id, proficiency: skill.proficiency }] : [];
  });

  if (removed.length) {
    const ids = removed.map((row) => row.id);
    if ((await supabase.from("user_skills").delete().in("id", ids)).error) return false;
  }
  if (added.length) {
    const rows = added.map((skill) => ({ ...skill, user_id: userId }));
    if ((await supabase.from("user_skills").insert(rows)).error) return false;
  }
  for (const { id, proficiency } of changed) {
    if ((await supabase.from("user_skills").update({ proficiency }).eq("id", id)).error) return false;
  }
  return true;
}

/** Best effort: a leftover file is harmless and is retried on the next save. */
async function pruneAvatars(supabase: SupabaseClient, userId: string, keep: string | null) {
  const bucket = supabase.storage.from("avatars");
  const { data } = await bucket.list(userId);
  const stale = (data ?? []).map((file) => file.name).filter((name) => !keep?.endsWith(`/${name}`));
  if (stale.length) await bucket.remove(stale.map((name) => `${userId}/${name}`));
}

export async function saveProfile(payload: unknown): Promise<Result> {
  const user = await requireUser();
  const result = validateProfile(payload, user.id);
  if ("error" in result) return result;

  const { skills, ...fields } = result.value;
  const supabase = await createClient();

  const updated = await supabase.from("profiles").update(fields).eq("id", user.id).select("id");
  if (updated.error) return { error: "generic" };
  if (updated.data.length === 0) {
    const { error } = await supabase.from("profiles").insert({ id: user.id, ...fields });
    if (error) return { error: "generic" };
  }

  if (!(await syncSkills(supabase, user.id, skills))) return { error: "generic" };
  await pruneAvatars(supabase, user.id, fields.avatar_url);

  revalidatePath("/profile", "layout");
  // The flag lets the profile page celebrate a confirmed save (VOIDY's green aura).
  redirect("/profile?saved=1");
}

export async function deleteProfile(): Promise<Result> {
  const user = await requireUser();
  const supabase = await createClient();

  const { data, error } = await supabase.from("profiles").delete().eq("id", user.id).select("id");
  if (error || data.length === 0) return { error: "generic" };

  await pruneAvatars(supabase, user.id, null);
  await supabase.auth.signOut({ scope: "local" });
  revalidatePath("/", "layout");
  redirect("/");
}
