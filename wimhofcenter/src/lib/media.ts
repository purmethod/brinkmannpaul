import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Private bucket → short-lived signed URLs (RLS decides who may sign). */
export async function signedMedia(
  supabase: SupabaseClient,
  paths: (string | null | undefined)[],
  expiresIn = 60 * 60,
): Promise<Record<string, string>> {
  const list = [...new Set(paths.filter((p): p is string => Boolean(p)))];
  if (list.length === 0) return {};
  const { data } = await supabase.storage.from("media").createSignedUrls(list, expiresIn);
  const out: Record<string, string> = {};
  for (const item of data ?? []) {
    if (item.path && item.signedUrl) out[item.path] = item.signedUrl;
  }
  return out;
}

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
export const MAX_UPLOAD = 4 * 1024 * 1024;

export function extensionFor(type: string): string {
  return (
    { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif", "application/pdf": "pdf", "image/heic": "heic", "image/heif": "heif" } as Record<string, string>
  )[type] ?? "bin";
}
