import Image from "next/image";
import Link from "next/link";
import type { Dictionary, Locale } from "@/i18n/dictionaries";
import { LocaleSwitch } from "./locale-switch";
import { ThemeToggle } from "./theme-toggle";

export function Navbar({ locale, t }: { locale: Locale; t: Dictionary }) {
  return (
    <header className="sticky top-0 z-40 bg-canvas/80 backdrop-blur-xl">
      <nav className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-6 lg:px-12">
        <Link href="/" aria-label={t.home} dir="ltr" className="flex items-center gap-2 rounded-nav">
          <Image src="/logo.svg" alt="" width={32} height={32} unoptimized loading="eager" />
          <span className="text-sm font-medium text-ink">SkillMap</span>
        </Link>
        <div className="flex items-center gap-2">
          <LocaleSwitch next={locale === "ar" ? "en" : "ar"} label={t.switchLanguage} />
          <ThemeToggle label={t.toggleTheme} />
        </div>
      </nav>
    </header>
  );
}
