import { Pencil } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ProfileCard } from "@/components/profile/profile-card";
import { buttonClass } from "@/components/ui/styles";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/lib/auth";
import { getProfile } from "@/lib/profile/queries";

export default async function ProfilePage() {
  const user = await requireUser();
  const [profile, { t }] = await Promise.all([getProfile(user.id), getI18n()]);
  if (!profile) redirect("/profile/edit");

  return (
    <main className="mx-auto max-w-xl px-6 py-12 md:py-20">
      <div className="mb-6 flex items-center justify-between gap-4">
        <p className="font-mono text-eyebrow uppercase text-ink">{t.profile.eyebrow}</p>
        <Link href="/profile/edit" className={buttonClass.ghost}>
          <Pencil aria-hidden size={14} />
          {t.profile.edit}
        </Link>
      </div>
      <ProfileCard profile={profile} t={t.profile} />
    </main>
  );
}
