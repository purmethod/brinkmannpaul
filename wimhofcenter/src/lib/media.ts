import "server-only";
import { getDriver } from "@/lib/db/store";

/**
 * Uploaded files live in the house's private store and are served by /files/… after an access check.
 *   media/<user id>/…           portraits and retreat covers (public once the instructor is approved)
 *   applications/<id>/…         certificates and portraits sent with an application (admin only)
 */

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
export const MAX_UPLOAD = 4 * 1024 * 1024;

export function extensionFor(type: string): string {
  return (
    { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif", "application/pdf": "pdf", "image/heic": "heic", "image/heif": "heif" } as Record<string, string>
  )[type] ?? "bin";
}

export async function storeFile(filePath: string, file: File): Promise<void> {
  const d = getDriver();
  if (!d) throw new Error("The store is not set up.");
  await d.putFile(filePath, new Uint8Array(await file.arrayBuffer()), file.type);
}

export async function removeFiles(paths: string[]): Promise<void> {
  const d = getDriver();
  if (!d) return;
  await Promise.all(paths.map((p) => d.deleteFile(p).catch(() => undefined)));
}

export async function copyStoredFile(from: string, to: string): Promise<boolean> {
  const d = getDriver();
  if (!d) return false;
  try {
    await d.copyFile(from, to);
    return true;
  } catch (error) {
    console.error("[files] copy", error);
    return false;
  }
}

/** An optional image from a form: checked, stored under `base`, its path returned. */
export async function uploadImage(file: FormDataEntryValue | null, base: string): Promise<{ path?: string; error?: string }> {
  if (!(file instanceof File) || file.size === 0) return {};
  if (!IMAGE_TYPES.includes(file.type)) return { error: "Images can be JPG, PNG, WebP or AVIF." };
  if (file.size > MAX_UPLOAD) return { error: "Images can be 4 MB at most." };
  const filePath = `${base}-${Date.now()}.${extensionFor(file.type)}`;
  try {
    await storeFile(filePath, file);
  } catch (error) {
    console.error("[files] upload", error);
    return { error: "The image could not be uploaded." };
  }
  return { path: filePath };
}
