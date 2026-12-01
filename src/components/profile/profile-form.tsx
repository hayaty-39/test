"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import { saveProfile } from "@/app/profile/actions";
import { Field, FieldGroup } from "@/components/ui/field";
import { buttonClass, inputClass, textareaClass } from "@/components/ui/styles";
import type { Dictionary } from "@/i18n/dictionaries";
import { uploadAvatar } from "@/lib/profile/upload-avatar";
import { LINK_KEYS, SKILL_TYPES, type Profile, type ProfileInput, type Skill } from "@/lib/profile/types";
import type { ProfileError } from "@/lib/profile/validate";
import { AvailabilityField } from "./availability-field";
import { AvatarField } from "./avatar-field";
import { InterestsField } from "./interests-field";
import { LINK_LABELS } from "./link-labels";
import { SkillPicker } from "./skill-picker";

type Props = {
  userId: string;
  profile: Profile | null;
  catalog: Skill[];
  t: Dictionary["profile"];
};

const emptyProfile: ProfileInput = {
  full_name: "",
  avatar_url: null,
  role: "",
  bio: "",
  availability_status: "available",
  interests: [],
  social_links: {},
  skills: [],
};

export function ProfileForm({ userId, profile, catalog, t }: Props) {
  const [form, setForm] = useState<ProfileInput>(profile ?? emptyProfile);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<ProfileError>();
  const [pending, startTransition] = useTransition();

  const set = <K extends keyof ProfileInput>(key: K, value: ProfileInput[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    startTransition(async () => {
      const avatar_url = file ? await uploadAvatar(file, userId) : form.avatar_url;
      if (file && !avatar_url) return setError("upload");
      // On success the action redirects and never returns a result.
      const result = await saveProfile({ ...form, avatar_url });
      if (result?.error) setError(result.error);
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-8">
      <AvatarField
        userId={userId}
        name={form.full_name}
        url={form.avatar_url}
        file={file}
        onFile={(next) => {
          setError(undefined);
          setFile(next);
        }}
        onRemove={() => {
          setFile(null);
          set("avatar_url", null);
        }}
        onInvalid={() => setError("avatar")}
        t={t}
      />
      <Field label={t.fullName}>
        <input
          required
          dir="auto"
          maxLength={120}
          autoComplete="name"
          data-mascot-step="1"
          data-mascot-hint={t.mascot.name}
          value={form.full_name}
          onChange={(event) => set("full_name", event.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label={t.role} hint={t.roleHint}>
        <input
          required
          dir="auto"
          maxLength={80}
          data-mascot-hint={t.mascot.role}
          value={form.role}
          onChange={(event) => set("role", event.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label={t.bio}>
        <textarea
          dir="auto"
          maxLength={600}
          value={form.bio}
          onChange={(event) => set("bio", event.target.value)}
          className={textareaClass}
        />
      </Field>
      <AvailabilityField
        value={form.availability_status}
        onChange={(status) => set("availability_status", status)}
        t={t}
      />
      {SKILL_TYPES.map((type) => (
        <SkillPicker
          key={type}
          type={type}
          catalog={catalog}
          skills={form.skills}
          onChange={(skills) => set("skills", skills)}
          t={t}
        />
      ))}
      <InterestsField value={form.interests} onChange={(interests) => set("interests", interests)} t={t} />
      <FieldGroup label={t.links}>
        <div className="grid gap-3 sm:grid-cols-2">
          {LINK_KEYS.map((key) => {
            const label = LINK_LABELS[key] ?? t.portfolio;
            return (
              <input
                key={key}
                dir="ltr"
                inputMode="url"
                maxLength={300}
                aria-label={label}
                placeholder={label}
                value={form.social_links[key] ?? ""}
                onChange={(event) => set("social_links", { ...form.social_links, [key]: event.target.value })}
                className={inputClass}
              />
            );
          })}
        </div>
      </FieldGroup>

      {error && (
        <p role="alert" className="text-sm text-danger">
          {t.errors[error]}
        </p>
      )}
      <div className="flex gap-3">
        <button
          disabled={pending}
          data-mascot-step="3"
          data-mascot-hint={t.mascot.save}
          className={buttonClass.primary}
        >
          {pending ? t.saving : t.save}
        </button>
        {profile && (
          <Link href="/profile" className={buttonClass.ghost}>
            {t.cancel}
          </Link>
        )}
      </div>
    </form>
  );
}
