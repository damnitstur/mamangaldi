import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CalendarPageClient } from "@/components/calendar-page-client";
import { getAllVillaDetails } from "@/lib/villas-source";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    title: t("calendarTitle"),
    description: t("calendarDescription"),
  };
}

export default async function CalendarPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const villas = await getAllVillaDetails();

  return (
    <main>
      <CalendarPageClient villas={villas} />
    </main>
  );
}
