import type { Metadata } from "next";
import { SubNav } from "@/components/sub-nav";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const viewer = await requireAdmin();
  return (
    <div className="wrap pb-28 pt-28 md:pt-36">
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
          { href: "/admin/messages", label: "Messages" },
          { href: "/admin/mail", label: "Mail" },
          { href: "/admin/applications", label: "Applications" },
          { href: "/admin/instructors", label: "Instructors" },
          { href: "/admin/people", label: "Accounts" },
          { href: "/admin/build", label: "Build" },
        ]}
      />
      <div className="pt-12 md:pt-16">{children}</div>
    </div>
  );
}
