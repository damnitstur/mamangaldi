import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { VillaPuncakClient } from "@/components/villa-puncak-client";
import { getHomeShowcaseData } from "@/lib/villas-source";

export const revalidate = 60;

interface VillaPuncakPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ type?: string }>;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    title: t("villaPuncakTitle"),
    description: t("villaPuncakDescription"),
  };
}

export default async function VillaPuncakPage({
  params,
  searchParams,
}: VillaPuncakPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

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
