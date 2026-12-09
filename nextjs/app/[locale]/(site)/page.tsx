import { setRequestLocale } from "next-intl/server";
import { HomeShowcase } from "@/components/home-showcase";
import { HomeHighlights } from "@/components/home-highlights";
import { HomeReviews } from "@/components/home-reviews";
import { HomeCta } from "@/components/home-cta";
import { getHomeShowcaseData } from "@/lib/villas-source";

export const revalidate = 60;

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const { heroItems, propertyGroups, reviewsSummary } =
    await getHomeShowcaseData();

  return (
    <main>
      <HomeShowcase heroItems={heroItems} propertyGroups={propertyGroups} />
      <HomeHighlights />
      <HomeReviews summary={reviewsSummary} />
      <HomeCta />
    </main>
  );
}
