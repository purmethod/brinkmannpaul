const TONES: Record<string, { label: string; tone?: string }> = {
  draft: { label: "Draft", tone: "off" },
  pending: { label: "In review", tone: "wait" },
  approved: { label: "Public", tone: "live" },
  rejected: { label: "Not approved", tone: "off" },
  cancelled: { label: "Cancelled", tone: "off" },
  requested: { label: "Requested", tone: "wait" },
  confirmed: { label: "Confirmed", tone: "live" },
  declined: { label: "Declined", tone: "off" },
  waitlisted: { label: "Waitlist", tone: "wait" },
  unpaid: { label: "Unpaid", tone: "off" },
  paid: { label: "Paid", tone: "live" },
  refunded: { label: "Refunded", tone: "off" },
  waived: { label: "Waived", tone: "off" },
  held: { label: "In checkout", tone: "wait" },
  expired: { label: "Not finished", tone: "off" },
  installed: { label: "On the house", tone: "live" },
  new: { label: "New", tone: "wait" },
  read: { label: "Read", tone: "off" },
  answered: { label: "Answered", tone: "live" },
  archived: { label: "Archived", tone: "off" },
};

export function StatusPill({ status, label }: { status: string; label?: string }) {
  const t = TONES[status] ?? { label: status };
  return (
    <span className="pill" data-tone={t.tone}>
      {label ?? t.label}
    </span>
  );
}
