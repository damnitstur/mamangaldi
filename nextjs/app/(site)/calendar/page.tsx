import type { Metadata } from "next";
import { CalendarPageClient } from "@/components/calendar-page-client";
import { getAllVillaDetails } from "@/lib/villas-source";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Kalender Ketersediaan — Mamang Aldi",
  description:
    "Cek jadwal ketersediaan realtime dan estimasi tarif menginap seluruh Villa Puncak Mamang Aldi.",
};

export default async function CalendarPage() {
  const villas = await getAllVillaDetails();

  return (
    <main>
      <CalendarPageClient villas={villas} />
    </main>
  );
}
