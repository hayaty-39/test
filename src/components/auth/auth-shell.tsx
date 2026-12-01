import Link from "next/link";
import type { ReactNode } from "react";
import { logInWithProvider } from "@/app/auth/actions";
import { MascotExplain } from "@/components/mascot/MascotExplain";
import { fill } from "@/lib/fill";
import { buttonClass } from "@/components/ui/styles";
import type { Dictionary } from "@/i18n/dictionaries";
import { enabledProviders } from "@/lib/oauth";

type Props = {
  t: Dictionary["auth"];
  mode: "login" | "signup";
  next: string;
  children: ReactNode;
};

const PROVIDER_NAMES = { google: "Google", github: "GitHub" };

export async function AuthShell({ t, mode, next, children }: Props) {
  const providers = await enabledProviders();
  const other = mode === "login" ? "signup" : "login";
  // What VOIDY says here matches what is rendered: providers only when enabled.
  const explain = [
    { text: t.explain[mode], target: 'main form input[type="email"]' },
    ...(providers.length
      ? [{ text: fill(t.explain.providers, { names: providers.map((p) => PROVIDER_NAMES[p]).join(" / ") }), target: 'main button[name="provider"]' }]
      : []),
    { text: mode === "login" ? t.explain.toSignup : t.explain.toLogin, target: `main a[href="/${other}"]` },
  ];

  return (
    <main className="mx-auto w-full max-w-sm px-6 py-16 md:py-24">
      <p className="mb-3 font-mono text-eyebrow uppercase text-ink">{t[mode].eyebrow}</p>
      <h1 className="mb-8 text-heading font-normal text-ink">{t[mode].title}</h1>

      {children}

      {providers.length > 0 && (
        <form action={logInWithProvider} className="mt-6 grid gap-3">
          <input type="hidden" name="next" value={next} />
          {providers.map((provider) => (
            <button key={provider} name="provider" value={provider} className={buttonClass.ghost}>
              {t.continueWith} {PROVIDER_NAMES[provider]}
            </button>
          ))}
        </form>
      )}

      <p className="mt-8 text-sm text-ink-muted">
        {t[mode].switchPrompt}{" "}
        <Link href={`/${other}`} className="text-ink underline underline-offset-4">
          {t[mode].switchLink}
        </Link>
      </p>
      <MascotExplain items={explain} />
    </main>
  );
}
