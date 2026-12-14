import type { Metadata } from "next";
import { WeekendsSection } from "@/components/weekends-section";
import { placesFor } from "@/lib/db/rules";
import { todayIso } from "@/lib/format";
import { getBeds, getPlaces, getPrice, getWeekends } from "@/lib/queries";
import { fill } from "@/i18n/fill";
import { getMessages } from "@/i18n/server";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const [{ locale, t }, places] = await Promise.all([getMessages(), getPlaces()]);
  return { title: t.weekends.metaTitle, description: fill(t.weekends.metaDescription, { places }, locale) };
}

export default async function RetreatsPage() {
  const today = todayIso();
  const [weekends, beds, price, { locale }] = await Promise.all([getWeekends(56), getBeds(), getPrice(), getMessages()]);
  return (
    <div className="pt-[var(--head)]">
      <WeekendsSection weekends={weekends} today={today} places={placesFor(beds)} price={price} heading="h1" locale={locale} />
    </div>
  );
}
