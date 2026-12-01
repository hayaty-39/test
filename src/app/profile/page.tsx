import { Pencil } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MascotExplain } from "@/components/mascot/MascotExplain";
import { fill } from "@/lib/fill";
import { ProfileCard } from "@/components/profile/profile-card";
import { SavedCelebration } from "@/components/profile/saved-celebration";
import { buttonClass } from "@/components/ui/styles";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/lib/auth";
import { getProfile } from "@/lib/profile/queries";

type Props = { searchParams: Promise<{ saved?: string }> };

export default async function ProfilePage({ searchParams }: Props) {
  const user = await requireUser();
  const { saved } = await searchParams;
  const [profile, { t, locale }] = await Promise.all([getProfile(user.id), getI18n()]);
  if (!profile) redirect("/profile/edit");

  // VOIDY's "Explain this page": this profile's real state, and what would make it stronger.
  const tx = t.profile.explain;
  const offered = profile.skills.filter((skill) => skill.skill_type === "offered").length;
  const needed = profile.skills.length - offered;
  const missing = [
    !profile.bio && tx.missingBio,
    profile.interests.length === 0 && tx.missingInterests,
    offered === 0 && tx.missingOffered,
    Object.values(profile.social_links).every((link) => !link) && tx.missingLinks,
  ].filter((item): item is string => Boolean(item));
  const separator = locale === "ar" ? "، " : ", ";
  const explain = [
    {
      text: fill(tx.card, { name: profile.full_name, role: profile.role, status: t.profile.status[profile.availability_status] }),
      target: "main article",
    },
    { text: fill(tx.skills, { offered, needed }), target: "main article section" },
    { text: missing.length ? fill(tx.missing, { list: missing.join(separator) }) : tx.complete },
    { text: tx.edit, target: 'main a[href="/profile/edit"]' },
  ];

  return (
    <main className="mx-auto max-w-xl px-6 py-12 md:py-20">
      <div className="mb-6 flex items-center justify-between gap-4">
        <p className="font-mono text-eyebrow uppercase text-ink">{t.profile.eyebrow}</p>
        <Link
          href="/profile/edit"
          data-mascot-step="1"
          data-mascot-hint={t.profile.mascot.edit}
          className={buttonClass.ghost}
        >
          <Pencil aria-hidden size={14} />
          {t.profile.edit}
        </Link>
      </div>
      <ProfileCard profile={profile} t={t.profile} />
      {saved === "1" && <SavedCelebration />}
      <MascotExplain items={explain} />
    </main>
  );
}
