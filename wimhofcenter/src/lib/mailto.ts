/** A mail written out for the admin's own mail program: address, subject and text filled in. */
export function mailtoOf(m: { to_email: string; subject: string; body: string }, site: string): string {
  return `mailto:${m.to_email}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.body.replaceAll("{site}", site))}`;
}
