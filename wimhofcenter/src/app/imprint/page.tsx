import type { Metadata } from "next";
import { TextPage } from "@/components/text-page";
import { site } from "@/content/site";

export const metadata: Metadata = { title: "Imprint" };

// To be completed: legal entity, address, registration and VAT number.
export default function ImprintPage() {
  return (
    <TextPage eyebrow="Legal" title="Imprint">
      <p>{site.name}</p>
      <p>Śnieżka, Poland</p>
      <p>
        <a className="link" href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>
      </p>
      <p className="notice">Legal entity, address, registration and VAT number follow.</p>
    </TextPage>
  );
}
