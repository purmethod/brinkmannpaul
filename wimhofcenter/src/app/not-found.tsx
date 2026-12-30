import type { Metadata } from "next";
import Link from "next/link";
import { getMessages } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.notFound.title.replace(/[.!…]+$/, "") };
}

export default async function NotFound() {
  const { t } = await getMessages();
  return (
    <section className="wrap flex min-h-[80svh] flex-col justify-center pt-32">
      <p className="eyebrow mb-8 text-mute">404</p>
      <h1 className="headline max-w-[14ch]">{t.notFound.title}</h1>
      <Link href="/" className="arrow-link mt-12 self-start text-[15px]">
        {t.notFound.back} <span aria-hidden="true" className="flip-rtl">→</span>
      </Link>
    </section>
  );
}
