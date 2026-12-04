import { getViewer } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getDriver } from "@/lib/db/store";
import { fileAccess } from "@/lib/db/views";

/** Uploaded files, after an access check: public portraits and covers, private certificates. */
export async function GET(_: Request, { params }: RouteContext<"/files/[...path]">) {
  const { path } = await params;
  const filePath = path.join("/");
  const driver = getDriver();
  if (!driver || !/^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,300}$/.test(filePath) || filePath.includes("..")) {
    return new Response("Not found", { status: 404 });
  }

  const db = await getDb();
  let access = fileAccess(db, filePath, null);
  if (!access) {
    const viewer = await getViewer();
    access = fileAccess(db, filePath, viewer ? { id: viewer.id, admin: viewer.role === "admin" } : null);
  }
  if (!access) return new Response("Not found", { status: 404 });

  const file = await driver.getFile(filePath).catch(() => null);
  if (!file) return new Response("Not found", { status: 404 });

  const headers = new Headers({
    "Content-Type": file.contentType,
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
    "Cache-Control": access === "public" ? "public, max-age=3600, s-maxage=86400" : "private, no-store",
    "Content-Disposition": "inline",
  });
  if (file.size !== null) headers.set("Content-Length", String(file.size));
  return new Response(file.body as BodyInit, { headers });
}
