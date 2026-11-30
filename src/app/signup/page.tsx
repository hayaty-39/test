import { AuthForm } from "@/components/auth/auth-form";
import { AuthShell } from "@/components/auth/auth-shell";
import { getI18n } from "@/i18n/server";

export default async function SignupPage() {
  const { t } = await getI18n();

  return (
    <AuthShell t={t.auth} mode="signup" next="/profile/edit">
      <AuthForm t={t.auth} mode="signup" next="/profile/edit" />
    </AuthShell>
  );
}
