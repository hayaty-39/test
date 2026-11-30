import { AuthForm } from "@/components/auth/auth-form";
import { AuthShell } from "@/components/auth/auth-shell";
import { getI18n } from "@/i18n/server";
import { safeNext } from "@/lib/auth";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { t } = await getI18n();
  const { error, next } = await searchParams;
  const initialError = error === "callback" || error === "generic" ? error : undefined;

  return (
    <AuthShell t={t.auth} mode="login" next={safeNext(next)}>
      <AuthForm t={t.auth} mode="login" next={safeNext(next)} initialError={initialError} />
    </AuthShell>
  );
}
