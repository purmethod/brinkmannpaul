import { StatusPill } from "@/components/status-pill";
import { site } from "@/content/site";
import { formatDateTime } from "@/lib/format";
import { getDb } from "@/lib/db";
import { deleteMessage, markMessage } from "../actions";
import { requireAdmin } from "@/lib/auth";

const reply = (email: string, name: string, text: string) => {
  const quoted = text.split("\n").map((l) => `> ${l}`).join("\n");
  const body = `Hello ${name.split(/\s+/)[0]},\n\n\n\n${site.name}\n\n${quoted}`;
  return `mailto:${email}?subject=${encodeURIComponent(`Your message to the ${site.name}`)}&body=${encodeURIComponent(body)}`;
};

/** Questions from the contact page: answered by e-mail, then marked. */
export default async function AdminMessagesPage() {
  await requireAdmin(); // every admin page checks for itself, not only the layout
  const db = await getDb();
  const list = db.messages
    .filter((m) => m.status !== "archived")
    .sort((a, b) => (a.status === b.status ? (a.created_at < b.created_at ? 1 : -1) : a.status === "new" ? -1 : 1));
  return (
    <section aria-labelledby="messages-title" className="min-w-0">
      <h1 id="messages-title" className="title mb-3">Messages</h1>
      <p className="mb-8 max-w-[60ch] text-[15px] text-mute">
        From the contact page. Answer from your own mailbox: “Reply” opens a prepared e-mail. Then mark it answered. Advertising: “Delete” removes it for good.
      </p>
      <div className="hairline">
        {list.length === 0 ? (
          <p className="py-8 text-mute">No messages.</p>
        ) : (
          list.map((m) => (
            <article key={m.id} className="grid gap-4 border-b border-line py-7 md:grid-cols-12">
              <div className="md:col-span-3">
                <div className="mb-3"><StatusPill status={m.status} /></div>
                <p className="text-[16px]">{m.full_name}</p>
                <a className="link break-all text-[15px] text-mute" href={`mailto:${m.email}`}>{m.email}</a>
                <p className="meta mt-2 text-[12px] text-mute">{formatDateTime(m.created_at)}</p>
              </div>
              <div className="min-w-0 md:col-span-7">
                <p className="whitespace-pre-line break-words text-[16px] leading-[1.65]">{m.message}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3 md:col-span-2 md:flex-col md:items-end">
                <a className="btn btn-ink btn-sm" href={reply(m.email, m.full_name, m.message)}>
                  Reply <span aria-hidden="true">↗</span>
                </a>
                {m.status === "new" ? (
                  <form action={markMessage}>
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="status" value="answered" />
                    <button className="btn btn-line btn-sm" type="submit">Mark answered</button>
                  </form>
                ) : null}
                <form action={markMessage}>
                  <input type="hidden" name="id" value={m.id} />
                  <input type="hidden" name="status" value="archived" />
                  <button className="link text-[14px] text-mute" type="submit">Archive</button>
                </form>
                <form action={deleteMessage}>
                  <input type="hidden" name="id" value={m.id} />
                  <button className="link text-[14px] text-mute" type="submit" aria-label={`Delete the message from ${m.full_name}`}>Delete</button>
                </form>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
