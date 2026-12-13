import type { Metadata } from "next";
import { TextPage } from "@/components/text-page";
import { site } from "@/content/site";
import { getMessages } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.imprint.title };
}

// To be completed: legal entity, address, registration and VAT number.
export default async function ImprintPage() {
  const { t } = await getMessages();
  return (
    <TextPage eyebrow={t.imprint.eyebrow} title={t.imprint.title}>
      <p>{site.foundation}</p>
      <p>
        {site.name}, {t.imprint.where}
      </p>
      <p>
        <a className="link" href={`mailto:${site.contactEmail}`}>
          {site.contactEmail}
        </a>
      </p>
    </TextPage>
  );
}
