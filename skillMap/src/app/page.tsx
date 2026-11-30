import { BrandMark } from "@/components/brand-mark";
import { getI18n } from "@/i18n/server";

export default async function HomePage() {
  const { t } = await getI18n();

  return (
    <main className="mx-auto grid max-w-[1280px] items-center gap-12 px-6 py-16 md:grid-cols-[1.4fr_1fr] md:py-32 lg:px-12">
      <div>
        <p className="mb-3 font-mono text-eyebrow uppercase text-ink">{t.eyebrow}</p>
        <h1 className="max-w-[12ch] text-[40px] leading-none font-w450 tracking-[-0.06em] text-balance text-ink md:text-heading-lg lg:text-display">
          {t.headline}
        </h1>
        <p className="mt-6 max-w-md text-base text-ink-body">{t.lead}</p>
      </div>
      <BrandMark className="mx-auto w-full max-w-60 md:max-w-sm" />
    </main>
  );
}
