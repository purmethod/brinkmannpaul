/** A mail written out for the admin's own mail program: address, subject and text filled in. */
export function mailtoOf(m: { to_email: string; subject: string; body: string }, site: string): string {
  return `mailto:${m.to_email}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.body.replaceAll("{site}", site))}`;
}

/**
 * One e-mail to everyone with a place, from one's own mail app: the addresses in BCC, so nobody sees
 * another's. Null when there is nobody to write to.
 */
export function mailEveryone(emails: string[], subject: string): string | null {
  const list = [...new Set(emails.map((e) => e.trim().toLowerCase()).filter(Boolean))];
  if (!list.length) return null;
  return `mailto:?bcc=${list.map(encodeURIComponent).join(",")}&subject=${encodeURIComponent(subject)}`;
}
