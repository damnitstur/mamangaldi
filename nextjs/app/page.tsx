import { HomeShowcase } from "@/components/home-showcase";
import { getHomeShowcaseData } from "@/lib/villas-source";

export const revalidate = 60;

export default async function HomePage() {
  const { heroItems, propertyGroups } = await getHomeShowcaseData();

  return (
    <main>
      <HomeShowcase heroItems={heroItems} propertyGroups={propertyGroups} />
    </main>
  );
}
