import type { Level, SkillType, Status } from "@/lib/profile/types";

export type MemberSkill = {
  skill_id: string;
  name: string;
  category: string;
  skill_type: SkillType;
  proficiency: Level;
  is_verified: boolean;
};

/** One participant as the discovery page sees them. */
export type Member = {
  id: string;
  full_name: string;
  avatar_url: string | null;
  role: string;
  availability_status: Status;
  interests: string[];
  skills: MemberSkill[];
};

export type Filters = {
  query: string;
  role: string;
  category: string;
  level: Level | "";
  statuses: Status[];
};

export const EMPTY_FILTERS: Filters = { query: "", role: "", category: "", level: "", statuses: [] };
