import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/site-footer";
import { VillaDetailClient } from "@/components/villa-detail/villa-detail-client";
import { getVillaDetailData } from "@/lib/villas-source";

export const revalidate = 60;

interface VillaDetailPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({
  params,
}: VillaDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const villa = await getVillaDetailData(slug);

  if (!villa) {
    const t = await getTranslations({ locale, namespace: "meta" });
    return {
      title: t("notFoundTitle"),
    };
  }

  return {
    title: villa.seoTitle,
    description: villa.seoDescription,
    openGraph: {
      title: villa.seoTitle,
      description: villa.seoDescription,
      type: "website",
      ...(villa.coverImage ? { images: [{ url: villa.coverImage }] } : {}),
    },
  };
}

export default async function VillaDetailPage({
  params,
}: VillaDetailPageProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const villa = await getVillaDetailData(slug);

  if (!villa) {
    notFound();
  }

  return (
    <div className="flex min-h-screen flex-col">
      <main className="flex-1">
        <VillaDetailClient villa={villa} />
      </main>
      <div className="bg-black pb-16 md:pb-0">
        <SiteFooter />
      </div>
    </div>
  );
}
