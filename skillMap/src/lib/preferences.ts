export type Theme = "light" | "dark";

export const LOCALE_COOKIE = "skillmap-locale";
export const THEME_COOKIE = "skillmap-theme";

export function parseTheme(value: string | undefined): Theme | undefined {
  return value === "light" || value === "dark" ? value : undefined;
}

export function savePreference(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`;
}
