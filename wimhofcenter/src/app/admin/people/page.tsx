import { getDb } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { Forget } from "./forget";
import { ResetPassword } from "./reset-password";
import { SignInLink } from "./sign-in-link";
import { requireAdmin } from "@/lib/auth";

const ROLE = { admin: "Admin", instructor: "Instructor", participant: "Guest" } as const;

/** Every account of the house. Who cannot get in gets a sign-in link, or a new password, from the admin. */
export default async function PeoplePage({ searchParams }: PageProps<"/admin/people">) {
  await requireAdmin(); // every admin page checks for itself, not only the layout
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim().toLowerCase() : "";
  const db = await getDb();
  const people = db.users
    .filter((u) => !query || u.email.includes(query) || (u.full_name ?? "").toLowerCase().includes(query))
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .map((u) => ({ id: u.id, email: u.email, name: u.full_name, phone: u.phone, role: u.role, created_at: u.created_at, newsletter: Boolean(u.newsletter_at) }));
  // the newsletter, once a month: everyone who said yes, ready to copy into the mail program
  const readers = db.users.filter((u) => u.newsletter_at).map((u) => u.email);

  return (
    <div>
      <h1 className="headline mb-4">Accounts</h1>
      <p className="mb-10 max-w-[56ch] text-mute">
        Someone cannot get in? Send them a sign-in link from your own mail: it works for 7 days, and with it they set a password.
        Or make a new password here and pass it on.
      </p>
      <details className="mb-10 max-w-xl">
        <summary className="link cursor-pointer text-[15px]">
          Newsletter: {readers.length === 1 ? "1 address" : `${readers.length} addresses`}
        </summary>
        {readers.length ? (
          <textarea className="input mt-4 min-h-32 font-mono text-[13px]" readOnly value={readers.join(", ")} aria-label="Newsletter addresses" />
        ) : (
          <p className="mt-4 text-mute">Nobody has said yes yet.</p>
        )}
      </details>
      <form className="mb-10 max-w-xl" action="/admin/people">
        <label className="field">
          <span className="field-label">Find</span>
          <input className="input" name="q" defaultValue={query} placeholder="Name or e-mail" />
        </label>
      </form>
      <div className="hairline">
        {people.length === 0 ? (
          <p className="py-8 text-mute">No account found.</p>
        ) : (
          people.map((p) => (
            <div key={p.id} className="grid grid-cols-12 items-center gap-3 border-b border-line py-5">
              <div className="col-span-12 sm:col-span-5">
                <p className="text-[17px]">{p.name ?? "—"}</p>
                <a className="link text-[15px] text-mute" href={`mailto:${p.email}`}>{p.email}</a>
              </div>
              <span className="meta col-span-4 sm:col-span-2">
                {ROLE[p.role]}
                {p.newsletter ? <span className="block text-mute">Newsletter</span> : null}
              </span>
              <span className="meta col-span-8 text-mute sm:col-span-2">{formatDateTime(p.created_at).split(",")[0]}</span>
              <div className="col-span-12 flex flex-col gap-2 sm:col-span-3 sm:items-end sm:text-right">
                <SignInLink id={p.id} name={p.name} email={p.email} />
                <ResetPassword id={p.id} name={p.name ?? p.email} />
                {p.role === "participant" ? <Forget id={p.id} name={p.name ?? p.email} /> : null}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
