import type { Metadata } from "next";
import Link from "next/link";
import { TextPage } from "@/components/text-page";
import { site } from "@/content/site";

export const metadata: Metadata = { title: "Privacy" };

// DRAFT · complete with the controller's legal details before launch.
export default function PrivacyPage() {
  return (
    <TextPage eyebrow="Your data" title="Privacy">
      <p>We keep only what the house needs, and nothing more.</p>
      <h2>Participants</h2>
      <p>
        Name, e-mail and phone, the weekends you sign up for, your confirmations (health statement, waiver) and whether
        you have paid. The instructors of your weekend see its list of participants. Nobody else does.
      </p>
      <h2>Instructors who apply</h2>
      <p>
        Your application (your name, your e-mail, what you teach and the link you give) is stored privately and read
        only by the house. Declined applications are deleted on request.
      </p>
      <h2>Messages</h2>
      <p>
        What you write through the contact page (your name, your e-mail and your message) is read only by the house, to
        answer you, and deleted on request.
      </p>
      <h2>Building the house</h2>
      <p>
        An idea, a support or a plaque keeps your name, your e-mail and what you send, read only by the house. Of a
        plaque, only its text is shown on this site, once the house has approved it.
      </p>
      <h2>Where it lives</h2>
      <p>
        The site runs on Vercel, our host. Records such as accounts, applications and sign-ups are kept in a private
        database with Neon, connected through Vercel; files such as certificates and portraits are kept privately with
        Vercel. Your password is stored only as a salted hash, never as it is. Payments go through Stripe. We set only
        the cookie that keeps you signed in.
      </p>
      <h2>E-mail</h2>
      <p>
        The house writes to you only about your weekends: when you apply and can pay, when a place frees up for you,
        when a held place goes on, when you move or pay, and if a weekend is cancelled. Instructors hear when a weekend is full. The mails
        are sent from the house&apos;s own mailbox; a copy is kept for four months.
      </p>
      <h2>Your rights</h2>
      <p>
        Ask for a copy, a correction or deletion at any time: <a className="link" href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>,
        or through the <Link className="link" href="/contact">contact page</Link>. On deletion your account goes with
        everything the house holds about you; a paid place or a paid support stays on record only as long as the law
        asks it of the books. The daily backups are kept for 30 days, then deleted. If the database cannot be reached
        when you send a form, what you sent is kept privately with Vercel until it is entered, at most 30 days.
      </p>
    </TextPage>
  );
}
