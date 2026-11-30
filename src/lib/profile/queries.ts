import { createClient } from "@/lib/supabase/server";
import type { Profile, Skill } from "./types";

export async function getProfile(id: string): Promise<Profile | null> {
  const supabase = await createClient();
  const [profile, skills] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, avatar_url, role, bio, availability_status, interests, social_links")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("user_skills")
      .select("skill_id, skill_type, proficiency, is_verified, skills(name)")
      .eq("user_id", id),
  ]);
  if (profile.error) throw profile.error;
  if (skills.error) throw skills.error;
  if (!profile.data) return null;

  type Row = Omit<Profile["skills"][number], "name"> & { skills: { name: string } };
  const rows = skills.data as unknown as Row[];
  return {
    ...(profile.data as Omit<Profile, "skills">),
    skills: rows
      .map(({ skills: skill, ...row }) => ({ ...row, name: skill.name }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  };
}

export async function getSkillCatalog(): Promise<Skill[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("skills").select("id, name, category").order("name");
  if (error) throw error;
  return data;
}
