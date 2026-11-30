import Image from "next/image";
import Link from "next/link";
import type { Dictionary, Locale } from "@/i18n/dictionaries";
import { LocaleSwitch } from "./locale-switch";
import { NavAccount } from "./nav-account";
import { ThemeToggle } from "./theme-toggle";

type Props = { locale: Locale; t: Dictionary; signedIn: boolean };

export function Navbar({ locale, t, signedIn }: Props) {
  return (
    <header className="sticky top-0 z-40 bg-canvas/80 backdrop-blur-xl">
      <nav className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-2 px-4 sm:px-6 lg:px-12">
        <Link href="/" aria-label={t.home} dir="ltr" className="flex shrink-0 items-center gap-2 rounded-nav">
          <Image src="/logo.svg" alt="" width={32} height={32} unoptimized loading="eager" />
          <span className="hidden text-sm font-medium text-ink sm:inline">SkillMap</span>
        </Link>
        <div className="flex items-center gap-1 sm:gap-2">
          <NavAccount signedIn={signedIn} t={t.nav} />
          <LocaleSwitch next={locale === "ar" ? "en" : "ar"} label={t.switchLanguage} />
          <ThemeToggle label={t.toggleTheme} />
        </div>
      </nav>
    </header>
  );
}
