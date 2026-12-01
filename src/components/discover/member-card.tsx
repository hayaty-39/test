import { BadgeCheck } from "lucide-react";
import { Avatar } from "@/components/profile/avatar";
import { LevelBars, StatusDot } from "@/components/profile/indicators";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Member } from "@/lib/discover/types";

const SHOWN_SKILLS = 4;
const SHOWN_INTERESTS = 3;

type Props = { member: Member; isSelf: boolean; t: Dictionary["discover"]; tp: Dictionary["profile"] };

export function MemberCard({ member, isSelf, t, tp }: Props) {
  const offered = member.skills.filter((skill) => skill.skill_type === "offered");
  const extraSkills = offered.length - SHOWN_SKILLS;
  const status = tp.status[member.availability_status];

  return (
    <article className="flex h-full flex-col gap-4 rounded-card bg-surface p-4 shadow-card">
      <header className="flex items-start gap-3">
        <Avatar userId={member.id} name={member.full_name} url={member.avatar_url} size={44} />
        <div className="min-w-0 flex-1">
          <h3 className="flex items-center gap-2 text-base font-medium text-ink">
            <bdi className="truncate">{member.full_name}</bdi>
            {isSelf && (
              <span className="shrink-0 rounded-full px-2 font-mono text-eyebrow uppercase text-ink-muted shadow-ring">
                {t.you}
              </span>
            )}
          </h3>
          <p className="truncate text-caption text-ink-body">
            <bdi>{member.role}</bdi>
          </p>
        </div>
        <span title={status} className="mt-2 flex items-center">
          <StatusDot status={member.availability_status} />
          <span className="sr-only">{status}</span>
        </span>
      </header>

      {offered.length > 0 && (
        <section aria-label={t.offers}>
          <ul className="grid gap-1.5">
            {offered.slice(0, SHOWN_SKILLS).map((skill) => (
              <li key={skill.skill_id} className="flex items-center justify-between gap-3 text-sm text-ink">
                <span className="flex min-w-0 items-center gap-1.5">
                  <bdi className="truncate">{skill.name}</bdi>
                  {skill.is_verified && (
                    <span title={t.verified} className="flex shrink-0">
                      <BadgeCheck aria-hidden size={14} className="text-ink" />
                      <span className="sr-only">{t.verified}</span>
                    </span>
                  )}
                </span>
                <LevelBars level={skill.proficiency} label={tp.levels[skill.proficiency]} />
              </li>
            ))}
          </ul>
          {extraSkills > 0 && (
            <p className="mt-1.5 font-mono text-eyebrow text-ink-muted">{t.moreSkills(extraSkills)}</p>
          )}
        </section>
      )}

      {member.interests.length > 0 && (
        <ul aria-label={tp.interests} className="mt-auto flex flex-wrap gap-1.5">
          {member.interests.slice(0, SHOWN_INTERESTS).map((interest) => (
            <li
              key={interest}
              className="max-w-full truncate rounded-full px-2.5 py-0.5 text-caption text-ink-body shadow-ring"
            >
              <bdi>{interest}</bdi>
            </li>
          ))}
          {member.interests.length > SHOWN_INTERESTS && (
            <li className="px-1 py-0.5 font-mono text-eyebrow text-ink-muted">
              {t.moreSkills(member.interests.length - SHOWN_INTERESTS)}
            </li>
          )}
        </ul>
      )}
    </article>
  );
}
