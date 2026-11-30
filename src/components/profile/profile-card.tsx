import type { Dictionary } from "@/i18n/dictionaries";
import { LINK_KEYS, SKILL_TYPES, type Profile } from "@/lib/profile/types";
import { toWebUrl } from "@/lib/profile/urls";
import { Avatar } from "./avatar";
import { AvailabilityBadge, LevelBars } from "./indicators";
import { LINK_LABELS } from "./link-labels";

export function ProfileCard({ profile, t }: { profile: Profile; t: Dictionary["profile"] }) {
  const links = LINK_KEYS.flatMap((key) => {
    const href = toWebUrl(profile.social_links[key]);
    return href ? [{ key, href, label: LINK_LABELS[key] ?? t.portfolio }] : [];
  });

  return (
    <article className="grid gap-6 rounded-card bg-surface p-6 shadow-card">
      <header className="flex items-start gap-4">
        <Avatar userId={profile.id} name={profile.full_name} url={profile.avatar_url} />
        <div className="min-w-0 flex-1">
          <h1 className="text-heading font-normal break-words text-ink">
            <bdi>{profile.full_name}</bdi>
          </h1>
          <p className="mt-1 text-sm break-words text-ink-body">
            <bdi>{profile.role}</bdi>
          </p>
        </div>
      </header>

      <div>
        <AvailabilityBadge
          status={profile.availability_status}
          label={t.status[profile.availability_status]}
        />
      </div>

      {profile.bio && (
        <p dir="auto" className="text-sm break-words whitespace-pre-line text-ink-body">
          {profile.bio}
        </p>
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        {SKILL_TYPES.map((type) => {
          const skills = profile.skills.filter((skill) => skill.skill_type === type);
          return (
            <section key={type}>
              <h2 className="mb-3 font-mono text-eyebrow uppercase text-ink">{t[type]}</h2>
              {skills.length === 0 && <p className="text-caption text-ink-muted">{t.noSkills}</p>}
              <ul className="grid gap-2">
                {skills.map((skill) => (
                  <li key={skill.skill_id} className="flex items-center justify-between gap-3 text-sm text-ink">
                    <bdi>{skill.name}</bdi>
                    <LevelBars level={skill.proficiency} label={t.levels[skill.proficiency]} />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      {profile.interests.length > 0 && (
        <section>
          <h2 className="mb-3 font-mono text-eyebrow uppercase text-ink">{t.interests}</h2>
          <ul className="flex flex-wrap gap-2">
            {profile.interests.map((interest) => (
              <li key={interest} className="max-w-full rounded-full px-3 py-1 text-caption break-words text-ink-body shadow-ring">
                <bdi>{interest}</bdi>
              </li>
            ))}
          </ul>
        </section>
      )}

      {links.length > 0 && (
        <ul className="flex flex-wrap gap-4">
          {links.map(({ key, href, label }) => (
            <li key={key}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="text-sm text-ink underline underline-offset-4"
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
