import type { Metadata } from "next";
import Link from "next/link";
import { TextPage } from "@/components/text-page";
import { site } from "@/content/site";
import { rich } from "@/i18n/rich";
import { getMessages } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.privacy.title };
}

// DRAFT · complete with the controller's legal details before launch.
export default async function PrivacyPage() {
  const { t } = await getMessages();
  const p = t.privacy;
  return (
    <TextPage eyebrow={p.eyebrow} title={p.title}>
      <p>{p.intro}</p>
      <h2>{p.participants}</h2>
      <p>{p.participantsText}</p>
      <h2>{p.applicants}</h2>
      <p>{p.applicantsText}</p>
      <h2>{p.messages}</h2>
      <p>{p.messagesText}</p>
      <h2>{p.build}</h2>
      <p>{p.buildText}</p>
      <h2>{p.where}</h2>
      <p>{p.whereText}</p>
      <h2>{p.mail}</h2>
      <p>{p.mailText}</p>
      <h2>{p.rights}</h2>
      <p>
        {rich(p.rightsText, {
          email: (
            <a className="link" href={`mailto:${site.contactEmail}`}>
              {site.contactEmail}
            </a>
          ),
          contact: (
            <Link className="link" href="/contact">
              {p.contact}
            </Link>
          ),
        })}
      </p>
    </TextPage>
  );
}
