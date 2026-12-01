import type { Filters, Member } from "./types";

/**
 * Folds case and the Arabic spelling variants people type interchangeably
 * (hamza forms, alef maqsura, ta marbuta, diacritics, tatweel).
 */
export function normalize(text: string): string {
  return text
    .toLocaleLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ًͯ-ٰٟـ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim();
}

/** Precomputed per member so each keystroke only does substring checks. */
export type Indexed = { member: Member; haystack: string; role: string };

export function indexMembers(members: Member[]): Indexed[] {
  return members.map((member) => ({
    member,
    role: normalize(member.role),
    haystack: normalize(
      [member.full_name, member.role, ...member.skills.map((s) => s.name), ...member.interests].join("\n"),
    ),
  }));
}

/** Distinct specialties, folded so "Frontend developer" and "frontend Developer" are one option. */
export function specialties(members: Member[]): { value: string; label: string }[] {
  const seen = new Map<string, string>();
  for (const { role } of members) {
    const key = normalize(role);
    if (key && !seen.has(key)) seen.set(key, role.trim());
  }
  return [...seen].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label));
}

export function isFiltering(filters: Filters): boolean {
  return Boolean(filters.query.trim() || filters.role || filters.category || filters.level || filters.statuses.length);
}

/**
 * Every active filter must hold. Category and level describe the same offered
 * skill, so "Design + Expert" means an expert-level design skill.
 */
export function applyFilters(index: Indexed[], filters: Filters): Member[] {
  const terms = normalize(filters.query).split(" ").filter(Boolean);
  const statuses = new Set(filters.statuses);

  return index
    .filter(({ member, haystack, role }) => {
      if (terms.some((term) => !haystack.includes(term))) return false;
      if (filters.role && role !== filters.role) return false;
      if (statuses.size && !statuses.has(member.availability_status)) return false;
      if (filters.category || filters.level) {
        return member.skills.some(
          (skill) =>
            skill.skill_type === "offered" &&
            (!filters.category || skill.category === filters.category) &&
            (!filters.level || skill.proficiency === filters.level),
        );
      }
      return true;
    })
    .map(({ member }) => member);
}
