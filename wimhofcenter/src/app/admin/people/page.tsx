import { getDb } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { ResetPassword } from "./reset-password";

const ROLE = { admin: "Admin", instructor: "Instructor", participant: "Guest" } as const;

/** Every account of the house. Forgotten passwords are reset here and passed on by the admin. */
export default async function PeoplePage({ searchParams }: PageProps<"/admin/people">) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim().toLowerCase() : "";
  const db = await getDb();
  const people = db.users
    .filter((u) => !query || u.email.includes(query) || (u.full_name ?? "").toLowerCase().includes(query))
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .map((u) => ({ id: u.id, email: u.email, name: u.full_name, phone: u.phone, role: u.role, created_at: u.created_at }));

  return (
    <div>
      <h1 className="headline mb-4">Accounts</h1>
      <p className="mb-10 max-w-[56ch] text-mute">
        Someone forgot their password? Make a new one here and pass it on. They can change it in their account.
      </p>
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
              <span className="meta col-span-4 sm:col-span-2">{ROLE[p.role]}</span>
              <span className="meta col-span-8 text-mute sm:col-span-2">{formatDateTime(p.created_at).split(",")[0]}</span>
              <div className="col-span-12 sm:col-span-3 sm:text-right">
                <ResetPassword id={p.id} name={p.name ?? p.email} />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
