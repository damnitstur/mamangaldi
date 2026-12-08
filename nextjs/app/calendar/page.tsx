import { getTranslations } from 'next-intl/server';
import { fetchCalendarFromR2, fetchVillasFromR2, fetchCalendarThumbsFromR2 } from '@/app/lib/r2';
import { sortVillasElhafzFirst } from '@/app/lib/villa-sort';
import { VillaData } from '@/app/components/calendar/index';
import { Promotion } from '@/app/types/villa';
import CalendarClient from './CalendarClient';

export const revalidate = 0; // Always fetch fresh availability/calendar data
export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const t = await getTranslations('calendarPage');
  return {
    title: t('title'),
    description: t('subtitle'),
  };
}

const convertCalendarDataToVillaData = (
  calendarData: any,
  baseVilla?: any,
  thumbsData?: any,
): VillaData => {
  const dates = calendarData.dates || [];
  const bookedDates = dates
    .filter((d: any) => d.events?.is_booked || d.is_booked)
    .map((d: any) => d.date);

  const soldDates = dates
    .filter((d: any) => d.events?.is_sold || d.is_sold || d.status === 'sold')
    .map((d: any) => d.date);

  const maintenanceDates = dates
    .filter((d: any) => d.events?.is_maintenance || d.is_maintenance || d.status === 'maintenance')
    .map((d: any) => d.date);

  const discounts: Promotion[] = dates
    .filter((d: any) => (d.events?.has_discount && d.events?.discount) || d.has_discount)
    .map((d: any, index: number) => ({
      id: `promo-${index}`,
      name: 'Flash Sale',
      promo_type: 'general',
      discount_type: (d.events?.discount?.discount_type === 'fixed' ? 'fixed_amount' : 'percentage') as any,
      discount_value: d.events?.discount?.discount || d.discount_value,
      start_date: d.date,
      end_date: d.date,
    }));

  const datePrices: Record<string, { base: number; final: number; hasDiscount: boolean; rule?: any; promo?: any }> = {};

  dates.forEach((d: any) => {
    const basePriceNum = parseFloat((d.base_price ?? d.price ?? 0).toString());
    const finalPriceNum = parseFloat((d.final_price ?? d.price ?? 0).toString());

    datePrices[d.date] = {
      base: basePriceNum,
      final: finalPriceNum,
      hasDiscount: finalPriceNum < basePriceNum,
      rule: d.pricing_rule,
      promo: d.promotion,
    };
  });

  let slug = calendarData.slug || calendarData.villa_slug || baseVilla?.slug;
  if (!slug) {
    slug = (calendarData.villa_name || baseVilla?.name || '')
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '');
  }

  const galleryImages = thumbsData?.gallery || baseVilla?.gallery_images || baseVilla?.media?.gallery || baseVilla?.gallery || [];
  const thumbnail = calendarData.thumbnail || thumbsData?.header || baseVilla?.thumbnail || baseVilla?.media?.thumbnail || baseVilla?.media?.cover_image?.image_url;

  return {
    id: String(calendarData.id || baseVilla?.id),
    name: calendarData.villa_name || baseVilla?.name || '',
    slug: slug,
    pricing: {
      weekday: calendarData.pricing?.weekday || baseVilla?.pricing?.weekday || baseVilla?.price_weekday || 0,
      friday: calendarData.pricing?.friday || baseVilla?.pricing?.friday || baseVilla?.price_friday || 0,
      weekend: calendarData.pricing?.weekend || baseVilla?.pricing?.weekend || baseVilla?.price_weekend || 0,
      discounts: discounts,
    },
    bookedDates: bookedDates,
    soldDates: soldDates,
    maintenanceDates: maintenanceDates,
    datePrices: datePrices,
    lastCalendarUpdate:
      calendarData.lastCalendarUpdate ||
      calendarData.last_calendar_update ||
      calendarData.updated_at ||
      baseVilla?.lastCalendarUpdate ||
      baseVilla?.updatedAt ||
      baseVilla?.updated_at ||
      new Date().toISOString(),
    wifi: calendarData.wifi ?? baseVilla?.amenities?.wifi ?? true,
    kapasitas: calendarData.capacity ?? baseVilla?.capacity ?? baseVilla?.kapasitas ?? 0,
    bedroom: baseVilla?.bedrooms || baseVilla?.bedroom || 0,
    thumbnail_image: thumbnail,
    gallery_images: galleryImages,
  };
};

export default async function CalendarPage() {

  let calendarRaw: any[] = [];
  let villas: any[] = [];
  let thumbsMap: Record<string, any> = {};

  try {
    const [calData, villasData, thumbsData] = await Promise.all([
      fetchCalendarFromR2(),
      fetchVillasFromR2(),
      fetchCalendarThumbsFromR2(),
    ]);
    calendarRaw = calData;
    villas = villasData;
    thumbsMap = thumbsData;
  } catch (err) {
    console.error('Failed to load server calendar data:', err);
  }

  const villasMap = new Map((villas || []).map((v: any) => [String(v.id), v]));

  const initialVillas: VillaData[] = sortVillasElhafzFirst(
    (calendarRaw || []).map((cal: any) => {
      const villaId = String(cal.id);
      const baseVilla = villasMap.get(villaId) || (villas || []).find((v: any) => v.slug === cal.slug || v.slug === cal.villa_slug);
      const villaThumbs = thumbsMap[villaId];
      return convertCalendarDataToVillaData(cal, baseVilla, villaThumbs);
    })
  );

  return <CalendarClient initialVillas={initialVillas} />;
}
