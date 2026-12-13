import type { Metadata } from "next";
import { SubNav } from "@/components/sub-nav";
import { requireInstructor } from "@/lib/auth";
import { getMessages } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.dashboard.title, robots: { index: false } };
}

export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  const viewer = await requireInstructor();
  const { t } = await getMessages();
  const d = t.dashboard;
  return (
    <div className="wrap pb-28 pt-28 md:pt-36">
      <div className="mb-6 flex items-center justify-between gap-6">
        <p className="eyebrow text-mute">
          {d.instructor} · {viewer.instructor?.displayName}
        </p>
        <form action="/auth/signout" method="post">
          <button className="link text-[14px]" type="submit">
            {t.me.signOut}
          </button>
        </form>
      </div>
      <SubNav
        label={d.title}
        items={[
          { href: "/dashboard", label: d.weekends, exact: true },
          { href: "/dashboard/profile", label: d.profile },
        ]}
      />
      <div className="pt-12 md:pt-16">{children}</div>
    </div>
  );
}
