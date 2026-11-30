import { createClient } from "@/lib/supabase/client";

const EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

/** Mirrors the bucket limits in schema.sql, which are what actually enforce them. */
export const AVATAR_TYPES = Object.keys(EXTENSIONS);
export const isValidAvatar = (file: File) => file.type in EXTENSIONS && file.size <= 2 * 1024 * 1024;

/** A fresh name per upload keeps the CDN from serving the previous photo. */
export async function uploadAvatar(file: File, userId: string): Promise<string | null> {
  const bucket = createClient().storage.from("avatars");
  const path = `${userId}/${Date.now()}.${EXTENSIONS[file.type]}`;
  const { error } = await bucket.upload(path, file, { contentType: file.type });
  return error ? null : bucket.getPublicUrl(path).data.publicUrl;
}
