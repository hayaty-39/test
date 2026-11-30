"use client";

import { LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logOut } from "@/app/auth/actions";
import type { Dictionary } from "@/i18n/dictionaries";

const link = "flex h-9 items-center rounded-button px-3 text-sm whitespace-nowrap";

/** Hides every link whose destination is already offered by the current page. */
export function NavAccount({ signedIn, t }: { signedIn: boolean; t: Dictionary["nav"] }) {
  const pathname = usePathname();

  if (!signedIn) {
    if (pathname === "/login" || pathname === "/signup") return null;
    return (
      <>
        <Link href="/login" className={`${link} text-ink`}>
          {t.login}
        </Link>
        <Link href="/signup" className={`${link} bg-ink text-canvas`}>
          {t.signup}
        </Link>
      </>
    );
  }

  return (
    <>
      {!pathname.startsWith("/profile") && (
        <Link href="/profile" className={`${link} text-ink`}>
          {t.profile}
        </Link>
      )}
      <form action={logOut}>
        <button
          aria-label={t.logout}
          title={t.logout}
          className="grid size-9 cursor-pointer place-items-center rounded-button text-ink-body shadow-ring hover:text-ink"
        >
          <LogOut aria-hidden size={16} className="rtl:-scale-x-100" />
        </button>
      </form>
    </>
  );
}
