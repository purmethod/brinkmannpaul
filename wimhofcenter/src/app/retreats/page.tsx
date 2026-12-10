import type { Metadata } from "next";
import { WeekendsSection } from "@/components/weekends-section";
import { placesFor } from "@/lib/db/rules";
import { todayIso } from "@/lib/format";
import { getBeds, getPrice, getWeekends } from "@/lib/queries";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Retreats",
  description:
    "Weekend retreats in the Wim Hof house at the foot of Śnieżka, Poland: Thursday to Sunday, only 17 places a weekend. See which weekends are free and apply free.",
};

export default async function RetreatsPage() {
  const today = todayIso();
  const [weekends, beds, price] = await Promise.all([getWeekends(56), getBeds(), getPrice()]);
  return (
    <div className="pt-16 md:pt-20">
      <WeekendsSection weekends={weekends} today={today} places={placesFor(beds)} price={price} heading="h1" />
    </div>
  );
}
