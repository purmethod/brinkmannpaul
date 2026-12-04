import type { Metadata } from "next";
import { TextPage } from "@/components/text-page";
import { site } from "@/content/site";

export const metadata: Metadata = { title: "Privacy" };

// DRAFT · complete with the controller's legal details before launch.
export default function PrivacyPage() {
  return (
    <TextPage eyebrow="Your data" title="Privacy">
      <p className="notice">Draft. The controller&rsquo;s full details are added before launch.</p>
      <p>We keep only what the house needs, and nothing more.</p>
      <h2>Participants</h2>
      <p>
        Name, e-mail and phone, the retreats you join and your confirmations (health statement, waiver). Your
        instructor sees the list of their own retreat. Nobody else does.
      </p>
      <h2>Instructors who apply</h2>
      <p>
        Your application and certificate are stored privately and read only by the house. Declined applications are
        deleted on request.
      </p>
      <h2>Where it lives</h2>
      <p>
        The site runs on Vercel, our host. Records such as accounts, applications and bookings are kept in a private
        database with Neon, connected through Vercel; files such as certificates and portraits are kept privately with
        Vercel. Your password is stored only as a salted hash, never as it is. Payments go through Stripe. We send no
        e-mail and set only the cookie that keeps you signed in.
      </p>
      <h2>Your rights</h2>
      <p>
        Ask for a copy, a correction or deletion at any time: <a className="link" href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>.
      </p>
    </TextPage>
  );
}
