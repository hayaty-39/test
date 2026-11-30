import { supabaseEnv } from "@/lib/supabase/env";

/** Returns a normalized http(s) URL, or null for anything else (javascript:, data:, junk). */
export function toWebUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (!text || text.length > 300) return null;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`);
    const isWeb = url.protocol === "https:" || url.protocol === "http:";
    return isWeb && url.hostname.includes(".") && !url.username ? url.href : null;
  } catch {
    return null;
  }
}

const avatarBase = () => `${supabaseEnv().url}/storage/v1/object/public/avatars/`;

/** Rows can be written through the API, so a stored avatar URL is trusted only in its owner's folder. */
export function ownAvatar(url: unknown, userId: string): string | null {
  const base = `${avatarBase()}${userId}/`;
  return typeof url === "string" && url.startsWith(base) && /^[\w-]+\.(png|jpg|webp)$/.test(url.slice(base.length))
    ? url
    : null;
}
