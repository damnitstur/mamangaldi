import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VillaDetailClient } from "@/components/villa-detail/villa-detail-client";
import { getVillaDetailData } from "@/lib/villas-source";

export const revalidate = 60;

interface VillaDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: VillaDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const villa = await getVillaDetailData(slug);

  if (!villa) {
    return {
      title: "Properti Tidak Ditemukan — Mamang Aldi",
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
  const { slug } = await params;
  const villa = await getVillaDetailData(slug);

  if (!villa) {
    notFound();
  }

  return (
    <main>
      <VillaDetailClient villa={villa} />
    </main>
  );
}
