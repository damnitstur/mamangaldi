import type { Metadata } from "next";
import { VillaPuncakClient } from "@/components/villa-puncak-client";
import { getHomeShowcaseData } from "@/lib/villas-source";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Villa Puncak — Mamang Aldi",
  description:
    "Katalog lengkap Villa Puncak, Glamping, Home Stay, dan Resort pilihan Mamang Aldi di Cisarua & Megamendung, Bogor.",
};

interface VillaPuncakPageProps {
  searchParams: Promise<{ type?: string }>;
}

export default async function VillaPuncakPage({
  searchParams,
}: VillaPuncakPageProps) {
  const [{ propertyGroups }, resolvedParams] = await Promise.all([
    getHomeShowcaseData(),
    searchParams,
  ]);

  return (
    <main>
      <VillaPuncakClient
        groups={propertyGroups}
        initialType={resolvedParams?.type}
      />
    </main>
  );
}
