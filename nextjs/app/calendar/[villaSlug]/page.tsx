import { fetchCalendarFromR2, fetchVillaDetailFromR2 } from '@/app/lib/r2';
import { VillaData } from '@/app/components/calendar/index';
import { Promotion } from '@/app/types/villa';
import CalendarSlugClient from './CalendarSlugClient';

const convertCalendarDataToVillaData = (calendarData: any, baseVilla?: any): VillaData => {
  const dates = calendarData.dates || [];
  const bookedDates = dates
    .filter((d: any) => d.events?.is_booked || d.is_booked)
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
  const thumbnail = calendarData.thumbnail || baseVilla?.thumbnail || baseVilla?.media?.thumbnail || baseVilla?.media?.cover_image?.image_url;
  const galleryImages = baseVilla?.gallery_images || baseVilla?.media?.gallery || baseVilla?.gallery || [];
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
    soldDates: [],
    maintenanceDates: maintenanceDates,
    datePrices: datePrices,
    dates: dates,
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
  } as any;
};

export default async function SingleVillaCalendarPage({ params }: { params: Promise<{ villaSlug: string }> }) {
  const { villaSlug } = await params;

  let villaData: VillaData | null = null;
  let error: string | null = null;

  try {
    const calendarRaw = await fetchCalendarFromR2();
    const villaCalendarData = (calendarRaw || []).find(
      (villa: any) =>
        villa.villa_slug === villaSlug ||
        villa.slug === villaSlug ||
        (villa.villa_name || '').toLowerCase().replace(/\s+/g, '-') === villaSlug
    );

    if (!villaCalendarData) {
      error = `Villa "${villaSlug}" not found`;
    } else {
      let villaDetail: any = undefined;
      try {
        villaDetail = await fetchVillaDetailFromR2(villaSlug);
      } catch {
        villaDetail = undefined;
      }
      villaData = convertCalendarDataToVillaData(villaCalendarData, villaDetail);
    }
  } catch (err) {
    error = err instanceof Error ? err.message : 'Failed to load calendar';
  }

  return <CalendarSlugClient villaData={villaData} error={error} />;
}