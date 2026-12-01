import { Suspense } from "react";
import { Discovery } from "@/components/discover/discovery";
import { DiscoverySkeleton } from "@/components/discover/discovery-skeleton";
import { Hero } from "@/components/home/hero";
import { getI18n } from "@/i18n/server";
import { getUser } from "@/lib/auth";
import { getMembers } from "@/lib/discover/queries";

/** Signed-in people land on the talent directory; visitors get the introduction. */
export default async function HomePage() {
  const [user, { locale, t }] = await Promise.all([getUser(), getI18n()]);
  if (!user) return <Hero t={t} />;

  return (
    <Suspense fallback={<DiscoverySkeleton />}>
      <DirectoryData userId={user.id} locale={locale} />
    </Suspense>
  );
}

async function DirectoryData({ userId, locale }: { userId: string; locale: "ar" | "en" }) {
  const { members, categories } = await getMembers();
  return (
    <Discovery
      members={members}
      categories={categories}
      selfId={userId}
      hasProfile={members.some((member) => member.id === userId)}
      locale={locale}
    />
  );
}
