"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { FieldGroup } from "@/components/ui/field";
import { inputClass } from "@/components/ui/styles";
import type { Dictionary } from "@/i18n/dictionaries";

type Props = { value: string[]; onChange: (interests: string[]) => void; t: Dictionary["profile"] };

export function InterestsField({ value, onChange, t }: Props) {
  const [draft, setDraft] = useState("");

  function commit() {
    const interest = draft.trim();
    if (!interest || value.length >= 12) return;
    const exists = value.some((item) => item.toLowerCase() === interest.toLowerCase());
    if (!exists) onChange([...value, interest]);
    setDraft("");
  }

  return (
    <FieldGroup label={t.interests} hint={t.interestsHint}>
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {value.map((interest) => (
            <li key={interest} className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-caption text-ink shadow-ring">
              <bdi>{interest}</bdi>
              <button
                type="button"
                aria-label={`${t.remove} ${interest}`}
                onClick={() => onChange(value.filter((item) => item !== interest))}
                className="cursor-pointer text-ink-muted hover:text-ink"
              >
                <X aria-hidden size={12} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        dir="auto"
        maxLength={30}
        aria-label={t.interests}
        disabled={value.length >= 12}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          // Enter that only confirms an IME composition must not add a tag.
          if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
          event.preventDefault();
          commit();
        }}
        className={inputClass}
      />
    </FieldGroup>
  );
}
