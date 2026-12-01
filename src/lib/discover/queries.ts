import { createClient } from "@/lib/supabase/server";
import type { Member, MemberSkill } from "./types";

type SkillRow = Omit<MemberSkill, "name" | "category"> & { user_id: string };

/** Everyone on the map, with their skills. RLS limits reads to signed-in users. */
export async function getMembers(): Promise<{ members: Member[]; categories: string[] }> {
  const supabase = await createClient();
  const [profiles, userSkills, catalog] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, avatar_url, role, availability_status, interests, created_at")
      .order("created_at"),
    supabase.from("user_skills").select("user_id, skill_id, skill_type, proficiency, is_verified"),
    supabase.from("skills").select("id, name, category"),
  ]);
  if (profiles.error) throw profiles.error;
  if (userSkills.error) throw userSkills.error;
  if (catalog.error) throw catalog.error;

  const skillsById = new Map(catalog.data.map((skill) => [skill.id, skill]));
  const byUser = new Map<string, MemberSkill[]>();
  for (const row of userSkills.data as SkillRow[]) {
    const skill = skillsById.get(row.skill_id);
    if (!skill) continue;
    const { user_id, ...rest } = row;
    const list = byUser.get(user_id) ?? [];
    list.push({ ...rest, name: skill.name, category: skill.category });
    byUser.set(user_id, list);
  }

  const members: Member[] = profiles.data.map(({ created_at: _created, ...profile }) => ({
    ...(profile as Omit<Member, "skills">),
    interests: profile.interests ?? [],
    skills: (byUser.get(profile.id) ?? []).sort(
      (a, b) => Number(b.is_verified) - Number(a.is_verified) || a.name.localeCompare(b.name),
    ),
  }));

  const categories = [...new Set(catalog.data.map((skill) => skill.category))].sort();
  return { members, categories };
}
