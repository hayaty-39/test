import { DeleteProfile } from "@/components/profile/delete-profile";
import { ProfileForm } from "@/components/profile/profile-form";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/lib/auth";
import { getProfile, getSkillCatalog } from "@/lib/profile/queries";

export default async function EditProfilePage() {
  const user = await requireUser();
  const [profile, catalog, { t }] = await Promise.all([getProfile(user.id), getSkillCatalog(), getI18n()]);

  return (
    <main className="mx-auto max-w-xl px-6 py-12 md:py-20">
      <p className="mb-3 font-mono text-eyebrow uppercase text-ink">{t.profile.eyebrow}</p>
      <h1 className="mb-8 text-heading font-normal text-ink">
        {profile ? t.profile.editTitle : t.profile.createTitle}
      </h1>
      <ProfileForm userId={user.id} profile={profile} catalog={catalog} t={t.profile} />
      {profile && <DeleteProfile t={t.profile} />}
    </main>
  );
}
