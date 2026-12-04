import { NextResponse, type NextRequest } from "next/server";
import { getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

function cell(value: unknown): string {
  const s = value == null ? "" : String(value);
  // keep spreadsheets from running formulas
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** All registrations (or one retreat's) as CSV, for the admin only. */
export async function GET(request: NextRequest) {
  const viewer = await getViewer();
  if (viewer?.role !== "admin") return new NextResponse("Not found", { status: 404 });

  const retreatId = request.nextUrl.searchParams.get("retreat");
  const supabase = await createClient();
  let query = supabase
    .from("registrations")
    .select("full_name, email, phone, status, paid_status, health_confirmed, waiver_accepted, created_at, confirmed_at, cancelled_at, retreat:retreats(title, starts_on, ends_on, price_cents, currency, instructor:instructors(display_name))")
    .order("created_at");
  if (retreatId) query = query.eq("retreat_id", retreatId);
  const { data, error } = await query;
  if (error) return new NextResponse(error.message, { status: 500 });

  const header = ["Retreat", "Start", "End", "Instructor", "Name", "E-mail", "Phone", "Status", "Payment", "Price", "Currency", "Health confirmed", "Waiver accepted", "Registered", "Confirmed", "Cancelled"];
  const lines = (data ?? []).map((r) =>
    [
      r.retreat?.title, r.retreat?.starts_on, r.retreat?.ends_on, r.retreat?.instructor?.display_name,
      r.full_name, r.email, r.phone, r.status, r.paid_status,
      r.retreat ? (r.retreat.price_cents / 100).toFixed(2) : "", r.retreat?.currency,
      r.health_confirmed ? "yes" : "no", r.waiver_accepted ? "yes" : "no",
      r.created_at, r.confirmed_at, r.cancelled_at,
    ].map(cell).join(","),
  );
  const body = "﻿" + [header.map(cell).join(","), ...lines].join("\r\n");
  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="registrations-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
