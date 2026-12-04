import type { Metadata } from "next";
import { SubNav } from "@/components/sub-nav";
import { requireInstructor } from "@/lib/auth";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  const viewer = await requireInstructor();
  return (
    <div className="wrap pb-28 pt-28 md:pt-36">
      <div className="mb-6 flex items-center justify-between gap-6">
        <p className="eyebrow text-mute">Instructor · {viewer.instructor?.displayName}</p>
        <form action="/auth/signout" method="post">
          <button className="link text-[14px]" type="submit">Sign out</button>
        </form>
      </div>
      <SubNav
        label="Dashboard"
        items={[
          { href: "/dashboard", label: "Overview", exact: true },
          { href: "/dashboard/calendar", label: "House calendar" },
          { href: "/dashboard/retreats/new", label: "New retreat" },
          { href: "/dashboard/profile", label: "Profile" },
        ]}
      />
      <div className="pt-12 md:pt-16">{children}</div>
    </div>
  );
}
