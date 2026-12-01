"use client";

import { X } from "lucide-react";
import { FieldGroup } from "@/components/ui/field";
import { inputClass } from "@/components/ui/styles";
import type { Dictionary } from "@/i18n/dictionaries";
import { LEVELS, type Level, type ProfileSkill, type Skill, type SkillType } from "@/lib/profile/types";

type Props = {
  type: SkillType;
  catalog: Skill[];
  /** Both lists: a skill used in one is not offered in the other. */
  skills: ProfileSkill[];
  onChange: (skills: ProfileSkill[]) => void;
  t: Dictionary["profile"];
};

export function SkillPicker({ type, catalog, skills, onChange, t }: Props) {
  const chosen = skills.filter((skill) => skill.skill_type === type);
  const available = catalog.filter((item) => !skills.some((skill) => skill.skill_id === item.id));
  const categories = [...new Set(available.map((item) => item.category))].sort();
  const nameOf = (id: string) => catalog.find((item) => item.id === id)?.name ?? "";

  const setLevel = (id: string, proficiency: Level) =>
    onChange(skills.map((skill) => (skill.skill_id === id ? { ...skill, proficiency } : skill)));

  return (
    <FieldGroup label={t[type]}>
      {chosen.length > 0 && (
        <ul className="grid gap-2">
          {chosen.map(({ skill_id, proficiency }) => (
            <li key={skill_id} className="flex items-center gap-2">
              <bdi className="min-w-0 flex-1 truncate text-sm text-ink">{nameOf(skill_id)}</bdi>
              <select
                aria-label={`${t.level}: ${nameOf(skill_id)}`}
                value={proficiency}
                onChange={(event) => setLevel(skill_id, event.target.value as Level)}
                className={`${inputClass} max-w-36`}
              >
                {LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {t.levels[level]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                aria-label={`${t.remove} ${nameOf(skill_id)}`}
                onClick={() => onChange(skills.filter((skill) => skill.skill_id !== skill_id))}
                className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-button text-ink-body shadow-ring hover:text-ink"
              >
                <X aria-hidden size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <select
        aria-label={`${t.addSkill} ${t[type]}`}
        data-mascot-step={type === "offered" ? "2" : undefined}
        data-mascot-hint={t.mascot[type]}
        value=""
        disabled={chosen.length >= 20 || available.length === 0}
        onChange={(event) =>
          onChange([...skills, { skill_id: event.target.value, skill_type: type, proficiency: "beginner" }])
        }
        className={inputClass}
      >
        <option value="" disabled>
          {t.addSkill}
        </option>
        {categories.map((category) => (
          <optgroup key={category} label={category}>
            {available
              .filter((item) => item.category === category)
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
          </optgroup>
        ))}
      </select>
    </FieldGroup>
  );
}
