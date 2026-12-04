import { StatusPill } from "@/components/status-pill";
import { formatDateTime, formatPrice } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { markIdea } from "../actions";
import { PlaqueForm, SpotForm } from "./build-admin-forms";

export default async function AdminBuildPage() {
  const supabase = await createClient();
  const [plaques, spots, ideas, support] = await Promise.all([
    supabase
      .from("plaques")
      .select("id, full_name, email, inscription, note, status, amount_cents, currency, paid_at, created_at, spot_info:plaque_spots(label)")
      .in("status", ["paid", "approved", "installed", "cancelled"])
      .order("paid_at", { ascending: false, nullsFirst: false })
      .limit(300),
    supabase.rpc("plaque_places"),
    supabase.from("ideas").select("id, full_name, email, idea, link, status, created_at").neq("status", "archived").order("created_at", { ascending: false }).limit(200),
    supabase.from("contributions").select("id, full_name, email, amount_cents, currency, created_at").order("created_at", { ascending: false }).limit(500),
  ]);

  const places = plaques.data ?? [];
  const toReview = places.filter((p) => p.status === "paid").length;
  const sold = places.filter((p) => p.status !== "cancelled");
  const contributions = support.data ?? [];
  const total = contributions.reduce((n, c) => n + c.amount_cents, 0) + sold.reduce((n, p) => n + p.amount_cents, 0);
  const newIdeas = (ideas.data ?? []).filter((i) => i.status === "new").length;

  const tiles = [
    { label: "Texts to review", value: String(toReview) },
    { label: "Places sold", value: String(sold.length) },
    { label: "Raised in all", value: formatPrice(total) },
    { label: "New ideas", value: String(newIdeas) },
  ];

  return (
    <div className="grid gap-24">
      <section className="grid grid-cols-2 gap-px overflow-hidden bg-line md:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="flex min-h-40 flex-col justify-between bg-paper p-5 md:min-h-52 md:p-7">
            <span className="eyebrow text-mute">{t.label}</span>
            <span className="font-serif text-[clamp(2.4rem,6vw,4.5rem)] leading-none">{t.value}</span>
          </div>
        ))}
      </section>

      <section aria-labelledby="places-title">
        <h2 id="places-title" className="title mb-2">Places on the house</h2>
        <p className="mb-8 max-w-[60ch] text-[15px] text-mute">
          Read each text before it goes into wood. Accepting it and marking it as on the house each send the buyer an e-mail.
          To cancel, refund the payment in Stripe first.
        </p>
        <div className="hairline">
          {places.length === 0 ? (
            <p className="py-8 text-mute">No place sold yet.</p>
          ) : (
            places.map((p) => (
              <article key={p.id} className="grid gap-6 border-b border-line py-7 md:grid-cols-12">
                <div className="md:col-span-4">
                  <div className="mb-3 flex items-center gap-3">
                    <StatusPill status={p.status} label={p.status === "paid" ? "To review" : p.status === "approved" ? "Accepted" : undefined} />
                    <span className="meta text-[12px] text-mute">{p.spot_info?.label}</span>
                  </div>
                  <p className="text-[16px]">{p.full_name}</p>
                  <a className="link text-[15px] text-mute" href={`mailto:${p.email}`}>{p.email}</a>
                  <p className="meta mt-2 text-[12px] text-mute">
                    {formatPrice(p.amount_cents, p.currency.toUpperCase())} · {p.paid_at ? formatDateTime(p.paid_at) : "—"}
                  </p>
                  {p.note ? <p className="mt-3 text-[14px] text-mute">“{p.note}”</p> : null}
                </div>
                <div className="min-w-0 md:col-span-8">
                  <PlaqueForm id={p.id} inscription={p.inscription} status={p.status} />
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      <section aria-labelledby="spots-title">
        <h2 id="spots-title" className="title mb-2">Spots</h2>
        <p className="mb-6 max-w-[60ch] text-[15px] text-mute">How many plaques fit at each spot, and what a place costs.</p>
        <div className="hairline">
          {(spots.data ?? []).map((s) => (
            <SpotForm key={s.key} spotKey={s.key} label={s.label} places={s.places} euros={s.price_cents / 100} left={s.places_left} />
          ))}
        </div>
      </section>

      <section aria-labelledby="ideas-title">
        <h2 id="ideas-title" className="title mb-8">Ideas</h2>
        <div className="hairline">
          {(ideas.data ?? []).length === 0 ? (
            <p className="py-8 text-mute">No ideas yet.</p>
          ) : (
            ideas.data!.map((i) => (
              <article key={i.id} className="grid gap-4 border-b border-line py-7 md:grid-cols-12">
                <div className="md:col-span-3">
                  <div className="mb-3"><StatusPill status={i.status} /></div>
                  <p className="text-[16px]">{i.full_name}</p>
                  <a className="link text-[15px] text-mute" href={`mailto:${i.email}`}>{i.email}</a>
                  <p className="meta mt-2 text-[12px] text-mute">{formatDateTime(i.created_at)}</p>
                </div>
                <div className="min-w-0 md:col-span-7">
                  <p className="whitespace-pre-line text-[16px] leading-[1.65]">{i.idea}</p>
                  {i.link ? (
                    <a className="link mt-3 inline-block break-all text-[15px] text-mute" href={i.link} target="_blank" rel="noreferrer">{i.link}</a>
                  ) : null}
                </div>
                <div className="flex gap-3 md:col-span-2 md:flex-col md:items-end">
                  {i.status === "new" ? (
                    <form action={markIdea}>
                      <input type="hidden" name="id" value={i.id} />
                      <input type="hidden" name="status" value="read" />
                      <button className="btn btn-line btn-sm" type="submit">Mark read</button>
                    </form>
                  ) : null}
                  <form action={markIdea}>
                    <input type="hidden" name="id" value={i.id} />
                    <input type="hidden" name="status" value="archived" />
                    <button className="link text-[14px] text-mute" type="submit">Archive</button>
                  </form>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      <section aria-labelledby="support-title">
        <div className="mb-8 flex items-baseline justify-between gap-6">
          <h2 id="support-title" className="title">Support</h2>
          <p className="meta text-mute">{formatPrice(contributions.reduce((n, c) => n + c.amount_cents, 0))}</p>
        </div>
        {contributions.length === 0 ? (
          <p className="hairline py-8 text-mute">No support yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr><th>Date</th><th>Name</th><th>E-mail</th><th className="text-right">Amount</th></tr>
              </thead>
              <tbody>
                {contributions.map((c) => (
                  <tr key={c.id}>
                    <td className="meta whitespace-nowrap text-[13px]">{formatDateTime(c.created_at)}</td>
                    <td>{c.full_name ?? "—"}</td>
                    <td>{c.email ? <a className="link" href={`mailto:${c.email}`}>{c.email}</a> : "—"}</td>
                    <td className="text-right">{formatPrice(c.amount_cents, c.currency.toUpperCase())}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
