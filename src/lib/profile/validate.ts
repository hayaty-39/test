import type { Dictionary } from "@/i18n/dictionaries";
import { LEVELS, LINK_KEYS, SKILL_TYPES, STATUSES, type ProfileInput, type ProfileSkill } from "./types";
import { ownAvatar, toWebUrl } from "./urls";

export type ProfileError = keyof Dictionary["profile"]["errors"];
type Result = { value: ProfileInput } | { error: ProfileError };

const UUID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i;
const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const oneOf = <T extends string>(list: readonly T[], value: unknown): value is T =>
  list.includes(value as T);

/** Server actions are public endpoints: treat the payload as unknown. */
export function validateProfile(payload: unknown, userId: string): Result {
  if (!payload || typeof payload !== "object") return { error: "generic" };
  const raw = payload as Record<string, unknown>;

  const full_name = text(raw.full_name);
  if (!full_name || full_name.length > 120) return { error: "name" };

  const role = text(raw.role);
  if (!role || role.length > 80) return { error: "role" };

  const bio = text(raw.bio);
  if (bio.length > 600) return { error: "bio" };

  if (!oneOf(STATUSES, raw.availability_status)) return { error: "generic" };

  const avatar_url = raw.avatar_url === null ? null : ownAvatar(raw.avatar_url, userId);
  if (raw.avatar_url !== null && !avatar_url) return { error: "avatar" };

  if (!Array.isArray(raw.interests)) return { error: "interests" };
  const interests = [...new Set(raw.interests.map(text).filter(Boolean))];
  if (interests.length > 12 || interests.some((item) => item.length > 30)) return { error: "interests" };

  const links = (raw.social_links ?? {}) as Record<string, unknown>;
  const social_links: ProfileInput["social_links"] = {};
  for (const key of LINK_KEYS) {
    if (!text(links[key])) continue;
    const url = toWebUrl(links[key]);
    if (!url) return { error: "links" };
    social_links[key] = url;
  }

  if (!Array.isArray(raw.skills)) return { error: "skills" };
  const skills: ProfileSkill[] = [];
  for (const item of raw.skills as Record<string, unknown>[]) {
    const { skill_id, skill_type, proficiency } = item ?? {};
    if (typeof skill_id !== "string" || !UUID.test(skill_id)) return { error: "skills" };
    if (!oneOf(SKILL_TYPES, skill_type) || !oneOf(LEVELS, proficiency)) return { error: "skills" };
    skills.push({ skill_id, skill_type, proficiency });
  }
  const unique = new Set(skills.map((skill) => skill.skill_id)).size === skills.length;
  const withinLimit = SKILL_TYPES.every(
    (type) => skills.filter((skill) => skill.skill_type === type).length <= 20,
  );
  if (!unique || !withinLimit) return { error: "skills" };

  return {
    value: {
      full_name,
      avatar_url,
      role,
      bio,
      availability_status: raw.availability_status,
      interests,
      social_links,
      skills,
    },
  };
}
