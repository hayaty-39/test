import { STATUSES, type Status } from "@/lib/profile/types";
import type { Member } from "./types";

export type SkillCount = { skill_id: string; name: string; count: number };

export type Pulse = {
  total: number;
  topSkills: SkillCount[];
  rareSkills: SkillCount[];
  statusCounts: Record<Status, number>;
  /** Share of members who can take on work now: available for a team or open for quick help. */
  availablePercent: number;
};

/** Community metrics over every member, independent of the active filters. */
export function computePulse(members: Member[]): Pulse {
  const counts = new Map<string, SkillCount>();
  for (const member of members) {
    for (const skill of member.skills) {
      if (skill.skill_type !== "offered") continue;
      const entry = counts.get(skill.skill_id) ?? { skill_id: skill.skill_id, name: skill.name, count: 0 };
      entry.count += 1;
      counts.set(skill.skill_id, entry);
    }
  }

  const ranked = [...counts.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const statusCounts = Object.fromEntries(STATUSES.map((status) => [status, 0])) as Record<Status, number>;
  for (const member of members) statusCounts[member.availability_status] += 1;

  const total = members.length;
  const ready = statusCounts.available + statusCounts.open_to_help;
  const topSkills = ranked.slice(0, 5);

  return {
    total,
    topSkills,
    // Held by only 1–2 people (PRD 4.3), rarest first. In a small cohort the
    // top five can themselves be that thin; a skill is never shown as both.
    rareSkills: ranked
      .filter((skill) => skill.count <= 2 && !topSkills.includes(skill))
      .sort((a, b) => a.count - b.count || a.name.localeCompare(b.name)),
    statusCounts,
    availablePercent: total ? Math.round((ready / total) * 100) : 0,
  };
}
