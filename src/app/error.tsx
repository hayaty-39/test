"use client";

import { useRouter } from "next/navigation";
import { startTransition, useEffect, useState } from "react";
import { buttonClass } from "@/components/ui/styles";
import { dictionaries } from "@/i18n/dictionaries";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  const [t, setT] = useState(pick("ar"));

  // Error boundaries get no server props; the document carries the locale.
  useEffect(() => {
    if (document.documentElement.lang === "en") setT(pick("en"));
  }, []);

  const retry = () =>
    startTransition(() => {
      router.refresh();
      reset();
    });

  return (
    <main className="mx-auto grid max-w-xl justify-items-start gap-4 px-6 py-20">
      <p role="alert" className="text-ink">
        {t.message}
      </p>
      <button type="button" onClick={retry} className={buttonClass.primary}>
        {t.retry}
      </button>
    </main>
  );
}

// Also the boundary for routes without their own, so the message stays generic.
function pick(locale: "ar" | "en") {
  const t = dictionaries[locale];
  return { message: t.auth.errors.generic, retry: t.discover.retry };
}
