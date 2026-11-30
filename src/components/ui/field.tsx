import type { ReactNode } from "react";

type Props = { label: string; hint?: string; children: ReactNode };

export function Field({ label, hint, children }: Props) {
  return (
    <label className="grid gap-2">
      <span className="font-mono text-eyebrow uppercase text-ink-body">{label}</span>
      {children}
      {hint && <span className="text-caption text-ink-muted">{hint}</span>}
    </label>
  );
}

/** For groups of controls, where a single <label> would be wrong. */
export function FieldGroup({ label, hint, children }: Props) {
  return (
    <fieldset className="grid min-w-0 gap-2">
      <legend className="mb-2 font-mono text-eyebrow uppercase text-ink-body">{label}</legend>
      {children}
      {hint && <p className="text-caption text-ink-muted">{hint}</p>}
    </fieldset>
  );
}
