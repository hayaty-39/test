"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { Locale } from "@/i18n/dictionaries";
import { LOCALE_COOKIE, savePreference } from "@/lib/preferences";

export function LocaleSwitch({ next, label }: { next: Locale; label: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      lang={next}
      disabled={pending}
      onClick={() => {
        savePreference(LOCALE_COOKIE, next);
        startTransition(() => router.refresh());
      }}
      className="h-9 cursor-pointer rounded-button px-3 text-sm text-ink-body shadow-ring transition-colors hover:text-ink disabled:opacity-50"
    >
      {label}
    </button>
  );
}
