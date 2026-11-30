export const STATUSES = ["available", "open_to_help", "busy"] as const;
export const LEVELS = ["beginner", "intermediate", "expert"] as const;
export const SKILL_TYPES = ["offered", "needed"] as const;
export const LINK_KEYS = ["github", "linkedin", "x", "portfolio"] as const;

export type Status = (typeof STATUSES)[number];
export type Level = (typeof LEVELS)[number];
export type SkillType = (typeof SKILL_TYPES)[number];
export type LinkKey = (typeof LINK_KEYS)[number];

export type Skill = { id: string; name: string; category: string };

export type ProfileSkill = {
  skill_id: string;
  skill_type: SkillType;
  proficiency: Level;
};

/** Everything the profile form edits. */
export type ProfileInput = {
  full_name: string;
  avatar_url: string | null;
  role: string;
  bio: string;
  availability_status: Status;
  interests: string[];
  social_links: Partial<Record<LinkKey, string>>;
  skills: ProfileSkill[];
};

export type Profile = Omit<ProfileInput, "skills"> & {
  id: string;
  skills: (ProfileSkill & { name: string; is_verified: boolean })[];
};
