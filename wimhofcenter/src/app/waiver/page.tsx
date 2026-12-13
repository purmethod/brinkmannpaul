import type { Metadata } from "next";
import { TextPage } from "@/components/text-page";
import { site } from "@/content/site";
import { fill } from "@/i18n";
import { getMessages } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.waiver.title };
}

// DRAFT · to be reviewed by the house's lawyer before the first paid retreat.
export default async function WaiverPage() {
  const { t } = await getMessages();
  const w = t.waiver;
  return (
    <TextPage eyebrow={w.eyebrow} title={w.title}>
      <p>{w.intro}</p>
      <h2>{w.health}</h2>
      <p>{fill(w.healthText, { list: t.health.conditions.join(", ") })}</p>
      <h2>{w.safety}</h2>
      <p>{w.safetyText}</p>
      <h2>{w.liability}</h2>
      {/* the foundation by its legal name, in every language */}
      <p>{fill(w.liabilityText, { foundation: site.foundation })}</p>
    </TextPage>
  );
}
