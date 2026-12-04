import type { Metadata } from "next";
import { TextPage } from "@/components/text-page";
import { contraindications } from "@/content/site";

export const metadata: Metadata = { title: "Liability waiver" };

// DRAFT · to be reviewed by the house's lawyer before the first paid retreat.
export default function WaiverPage() {
  return (
    <TextPage eyebrow="Before you join" title="Liability waiver">
      <p className="notice">Draft. The final text is set by the house before registrations open.</p>
      <p>
        Breathing exercises and cold exposure place real demands on the body. By joining a retreat at the Wim Hof
        Center you confirm that you take part voluntarily and at your own risk.
      </p>
      <h2>Your health</h2>
      <p>
        You confirm that none of the following apply to you, or that a doctor has cleared you to take part:{" "}
        {contraindications.join(", ")}. If anything changes before the retreat, you tell the instructor.
      </p>
      <h2>Safety</h2>
      <p>
        Never practise the breathing exercises in or near water, while driving, or anywhere losing consciousness could
        harm you. You follow the instructions of your instructor, and you stop whenever your body tells you to.
      </p>
      <h2>Liability</h2>
      <p>
        To the extent permitted by law, the Wim Hof Center and its instructors are not liable for injury, illness or
        loss arising from your participation, except in case of intent or gross negligence.
      </p>
    </TextPage>
  );
}
