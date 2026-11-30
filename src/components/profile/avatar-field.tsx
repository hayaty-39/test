"use client";

import { useEffect, useRef, useState } from "react";
import { FieldGroup } from "@/components/ui/field";
import { buttonClass } from "@/components/ui/styles";
import type { Dictionary } from "@/i18n/dictionaries";
import { AVATAR_TYPES, isValidAvatar } from "@/lib/profile/upload-avatar";
import { Avatar } from "./avatar";

type Props = {
  userId: string;
  name: string;
  url: string | null;
  file: File | null;
  onFile: (file: File) => void;
  onRemove: () => void;
  onInvalid: () => void;
  t: Dictionary["profile"];
};

export function AvatarField({ userId, name, url, file, onFile, onRemove, onInvalid, t }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string>();

  useEffect(() => {
    if (!file) return setPreview(undefined);
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  return (
    <FieldGroup label={t.avatar} hint={t.avatarHint}>
      <div className="flex flex-wrap items-center gap-3">
        {preview ? (
          // A blob: preview has nothing for next/image to optimize.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" className="size-16 rounded-card object-cover" />
        ) : (
          <Avatar userId={userId} name={name} url={url} />
        )}
        <input
          ref={input}
          type="file"
          accept={AVATAR_TYPES.join(",")}
          aria-label={t.avatarChoose}
          tabIndex={-1}
          className="sr-only"
          onChange={(event) => {
            const next = event.target.files?.[0];
            event.target.value = "";
            if (!next) return;
            if (isValidAvatar(next)) onFile(next);
            else onInvalid();
          }}
        />
        <button type="button" onClick={() => input.current?.click()} className={buttonClass.ghost}>
          {t.avatarChoose}
        </button>
        {(file || url) && (
          <button type="button" onClick={onRemove} className={buttonClass.ghost}>
            {t.avatarRemove}
          </button>
        )}
      </div>
    </FieldGroup>
  );
}
