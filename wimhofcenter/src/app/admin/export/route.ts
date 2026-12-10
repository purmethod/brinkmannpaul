import { NextResponse, type NextRequest } from "next/server";
import { getViewer } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { registrationRows } from "@/lib/db/views";

function cell(value: unknown): string {
  const s = value == null ? "" : String(value);
  // keep spreadsheets from running formulas
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** All sign-ups (or one weekend's) as CSV, for the admin only. */
export async function GET(request: NextRequest) {
  const viewer = await getViewer();
  if (viewer?.role !== "admin") return new NextResponse("Not found", { status: 404 });

  const retreatId = request.nextUrl.searchParams.get("retreat");
  const data = [...registrationRows(await getDb(), retreatId)].reverse();

  const header = ["Weekend", "Start", "End", "Instructor", "Name", "E-mail", "Phone", "Status", "Payment", "Price", "Currency", "Health confirmed", "Waiver accepted", "Signed up", "Confirmed", "Cancelled", "Paid"];
  const lines = data.map((r) =>
    [
      r.retreat?.slug, r.retreat?.starts_on, r.retreat?.ends_on, r.retreat?.instructor?.display_name,
      r.full_name, r.email, r.phone, r.status, r.paid_status,
      r.retreat ? (r.retreat.price_cents / 100).toFixed(2) : "", r.retreat?.currency,
      r.health_confirmed ? "yes" : "no", r.waiver_accepted ? "yes" : "no",
      r.created_at, r.confirmed_at, r.cancelled_at, r.paid_at,
    ].map(cell).join(","),
  );
  const body = "﻿" + [header.map(cell).join(","), ...lines].join("\r\n");
  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="sign-ups-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
