"use client";

import { useRouter } from "next/navigation";
import { startTransition, useEffect, useState } from "react";
import { buttonClass } from "@/components/ui/styles";
import { dictionaries } from "@/i18n/dictionaries";

export default function ProfileError({ reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  const [t, setT] = useState(dictionaries.ar.profile);

  // Error boundaries get no server props; the document carries the locale.
  useEffect(() => {
    if (document.documentElement.lang === "en") setT(dictionaries.en.profile);
  }, []);

  const retry = () =>
    startTransition(() => {
      router.refresh();
      reset();
    });

  return (
    <main className="mx-auto grid max-w-xl justify-items-start gap-4 px-6 py-20">
      <p role="alert" className="text-ink">
        {t.loadError}
      </p>
      <button type="button" onClick={retry} className={buttonClass.primary}>
        {t.retry}
      </button>
    </main>
  );
}
