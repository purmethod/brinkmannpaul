/** Structured data for search engines: what a page is about, in schema.org terms. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  // "<" escaped, so no text in the data can close the script
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
