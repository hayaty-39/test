import type { Metadata } from "next";
import { Geist, Geist_Mono, IBM_Plex_Sans_Arabic } from "next/font/google";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { MascotProvider } from "@/components/mascot/MascotProvider";
import { Navbar } from "@/components/navbar";
import { getI18n } from "@/i18n/server";
import { getUser } from "@/lib/auth";
import { parseTheme, THEME_COOKIE } from "@/lib/preferences";
import "./globals.css";

const sans = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });
const arabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500"],
  variable: "--font-arabic",
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: "SkillMap", description: t.description };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { locale, dir, t } = await getI18n();
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);
  const user = await getUser();

  return (
    <html
      lang={locale}
      dir={dir}
      data-theme={theme}
      className={`${sans.variable} ${mono.variable} ${arabic.variable}`}
    >
      <body className="min-h-dvh font-sans text-base antialiased">
        <MascotProvider locale={locale}>
          <Navbar locale={locale} t={t} signedIn={Boolean(user)} />
          {children}
        </MascotProvider>
      </body>
    </html>
  );
}
