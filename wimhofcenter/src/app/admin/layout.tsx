import type { Metadata } from "next";
import { SubNav } from "@/components/sub-nav";
import { requireAdmin } from "@/lib/auth";
import { staleSince } from "@/lib/db";
import { SetupView, setupOpen } from "./setup";
import { WordsProvider } from "@/i18n/words";
import { uiEn } from "@/i18n/ui-en";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  // the house has no admin yet: /admin is where the first one sets up, once
  if (await setupOpen()) return <SetupView />;
  const viewer = await requireAdmin();
  const copy = staleSince();
  // the admin is in English, its forms too
  return (
    <WordsProvider words={{ ui: uiEn }}>
    <div lang="en" dir="ltr" className="wrap pb-28 pt-28 md:pt-36">
      <div className="mb-6 flex items-center justify-between gap-6">
        <p className="eyebrow text-mute">The house · {viewer.email}</p>
        <form action="/auth/signout" method="post">
          <button className="link text-[14px]" type="submit">Sign out</button>
        </form>
      </div>
      <SubNav
        label="Admin"
        items={[
          { href: "/admin", label: "Overview", exact: true },
          { href: "/admin/weekends", label: "Weekends" },
          { href: "/admin/registrations", label: "Sign-ups" },
          { href: "/admin/stays", label: "Stays" },
          { href: "/admin/airbnb", label: "Airbnb" },
          { href: "/admin/messages", label: "Messages" },
          { href: "/admin/mail", label: "Mail" },
          { href: "/admin/applications", label: "Applications" },
          { href: "/admin/instructors", label: "Instructors" },
          { href: "/admin/people", label: "Accounts" },
          { href: "/admin/build", label: "Build" },
        ]}
      />
      {copy ? (
        <p role="status" className="notice mt-8 text-[15px]">
          The data cannot be reached right now. You see the copy from{" "}
          {copy.length > 10 ? new Date(copy).toLocaleString("en-GB", { timeZone: "Europe/Warsaw", dateStyle: "medium", timeStyle: "short" }) : copy};
          changes wait until it is back. Sign-ups that come in meanwhile are kept and entered then.
        </p>
      ) : null}
      <div className="pt-12 md:pt-16">{children}</div>
    </div>
    </WordsProvider>
  );
}
