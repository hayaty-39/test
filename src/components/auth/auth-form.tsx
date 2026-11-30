"use client";

import { useActionState } from "react";
import { logIn, signUp, type AuthError } from "@/app/auth/actions";
import { Field } from "@/components/ui/field";
import { buttonClass, inputClass } from "@/components/ui/styles";
import type { Dictionary } from "@/i18n/dictionaries";

type Props = {
  t: Dictionary["auth"];
  mode: "login" | "signup";
  next: string;
  initialError?: AuthError;
};

export function AuthForm({ t, mode, next, initialError }: Props) {
  const [state, action, pending] = useActionState(mode === "login" ? logIn : signUp, {
    error: initialError,
  });

  if (state.sent) {
    return (
      <div role="status" className="rounded-card bg-surface p-4 shadow-card">
        <p className="text-sm text-ink">{t.sentTitle}</p>
        <p className="mt-1 text-sm text-ink-body">
          {t.sentBody} <bdi className="font-mono text-caption">{state.email}</bdi>
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="next" value={next} />
      <Field label={t.email}>
        <input
          name="email"
          type="email"
          dir="ltr"
          required
          autoComplete="email"
          defaultValue={state.email}
          className={inputClass}
        />
      </Field>
      <Field label={t.password} hint={mode === "signup" ? t.passwordHint : undefined}>
        <input
          name="password"
          type="password"
          dir="ltr"
          required
          minLength={mode === "signup" ? 8 : undefined}
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          className={inputClass}
        />
      </Field>
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {t.errors[state.error]}
        </p>
      )}
      <button disabled={pending} className={buttonClass.primary}>
        {pending ? t.working : t[mode].submit}
      </button>
    </form>
  );
}
