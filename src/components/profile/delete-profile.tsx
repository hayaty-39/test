"use client";

import { useRef, useState, useTransition } from "react";
import { deleteProfile } from "@/app/profile/actions";
import { buttonClass } from "@/components/ui/styles";
import type { Dictionary } from "@/i18n/dictionaries";

export function DeleteProfile({ t }: { t: Dictionary["profile"] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  const confirm = () =>
    startTransition(async () => {
      const result = await deleteProfile();
      setFailed(Boolean(result?.error));
    });

  return (
    <section className="mt-24">
      <h2 className="mb-2 font-mono text-eyebrow uppercase text-ink">{t.dangerTitle}</h2>
      <p className="mb-4 text-sm text-ink-body">{t.dangerBody}</p>
      <button type="button" onClick={() => dialog.current?.showModal()} className={buttonClass.danger}>
        {t.dangerTitle}
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="delete-profile-title"
        className="m-auto w-[calc(100%-32px)] max-w-sm rounded-card bg-surface p-6 text-ink shadow-ring backdrop:bg-black/50"
      >
        <h3 id="delete-profile-title" className="text-base">
          {t.confirmTitle}
        </h3>
        <p className="mt-1 mb-6 text-sm text-ink-body">{t.confirmBody}</p>
        {failed && (
          <p role="alert" className="mb-4 text-sm text-danger">
            {t.errors.generic}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <button type="button" autoFocus onClick={() => dialog.current?.close()} className={buttonClass.ghost}>
            {t.confirmNo}
          </button>
          <button type="button" disabled={pending} onClick={confirm} className={buttonClass.danger}>
            {t.confirmYes}
          </button>
        </div>
      </dialog>
    </section>
  );
}
