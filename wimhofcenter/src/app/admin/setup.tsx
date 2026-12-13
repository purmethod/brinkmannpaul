import { getDb, hasStore } from "@/lib/db";
import { InEnglish } from "@/components/in-english";
import { SetupForm } from "./setup-form";

/** Open only while the house has no admin yet, and only with a setup code in the server's settings. */
export async function setupOpen() {
  if (!hasStore() || !process.env.ADMIN_SETUP_CODE) return false;
  return !(await getDb()).users.some((u) => u.role === "admin");
}

/** Once, at /admin: the first account of the house becomes its admin. */
export function SetupView() {
  return (
    <InEnglish>
      <section className="wrap grid min-h-[80svh] content-center gap-14 pb-24 pt-36 md:grid-cols-12 md:pt-48">
        <div className="md:col-span-6">
          <p className="eyebrow mb-8 text-mute">Once</p>
          <h1 className="headline">Set up the house</h1>
          <p className="mt-8 max-w-[36ch] text-[18px] text-mute">
            The first account of the house becomes its admin. Use the setup code from the server&apos;s settings.
          </p>
        </div>
        <div className="md:col-span-5 md:col-start-8">
          <SetupForm />
        </div>
      </section>
    </InEnglish>
  );
}
