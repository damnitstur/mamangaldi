import { Villa } from "@/api/VillaApiClient";
import { CalendarEvent } from "@/api/CalendarApiClient";
import { GalleryImage } from "@/api/GalleryApiClient";
import { BasePrice, PricingRule, Promotion } from "@/api/DynamicPricingApiClient";
import { Taxonomy } from "@/api/TaxonomyApiClient";
import { initialMockVillas } from "./data/mockVillas";
import { initialMockDashboardData, MockDashboardData } from "./data/mockDashboard";
import { initialMockCalendarEvents } from "./data/mockCalendar";
import { initialMockGalleryImages } from "./data/mockGallery";
import { initialMockBasePrices, initialMockPricingRules, initialMockPromotions } from "./data/mockPricing";
import { initialMockTaxonomies } from "./data/mockTaxonomies";

const STORAGE_KEYS = {
  VILLAS: "mock_data_villas",
  DASHBOARD: "mock_data_dashboard",
  CALENDAR: "mock_data_calendar_events",
  GALLERY: "mock_data_gallery_images",
  BASE_PRICES: "mock_data_base_prices",
  PRICING_RULES: "mock_data_pricing_rules",
  PROMOTIONS: "mock_data_promotions",
  TAXONOMIES: "mock_data_taxonomies",
  INITIALIZED: "mock_data_is_initialized",
};

function getStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    console.warn(`[MockStorage] Error reading ${key}, using fallback`, err);
    return fallback;
  }
}

function setStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`[MockStorage] Error writing ${key}`, err);
  }
}

export const MockStorage = {
  init() {
    if (!localStorage.getItem(STORAGE_KEYS.INITIALIZED)) {
      this.resetAll();
    } else {
      const existing = getStorage<CalendarEvent[]>(STORAGE_KEYS.CALENDAR, []);
      if (!existing || existing.length === 0) {
        setStorage(STORAGE_KEYS.CALENDAR, initialMockCalendarEvents);
      }
    }
  },

  resetAll() {
    console.log("[MockStorage] Resetting all mock data to defaults...");
    setStorage(STORAGE_KEYS.VILLAS, initialMockVillas);
    setStorage(STORAGE_KEYS.DASHBOARD, initialMockDashboardData);
    setStorage(STORAGE_KEYS.CALENDAR, initialMockCalendarEvents);
    setStorage(STORAGE_KEYS.GALLERY, initialMockGalleryImages);
    setStorage(STORAGE_KEYS.BASE_PRICES, initialMockBasePrices);
    setStorage(STORAGE_KEYS.PRICING_RULES, initialMockPricingRules);
    setStorage(STORAGE_KEYS.PROMOTIONS, initialMockPromotions);
    setStorage(STORAGE_KEYS.TAXONOMIES, initialMockTaxonomies);
    localStorage.setItem(STORAGE_KEYS.INITIALIZED, "true");
  },

  // --- Villas ---
  getVillas(): Villa[] {
    const villas = getStorage<Villa[]>(STORAGE_KEYS.VILLAS, initialMockVillas);
    return villas.map((v) => {
      const propId = Number(v.numeric_id || v.id);
      return {
        ...v,
        units: (v as any).units && (v as any).units.length > 0
          ? (v as any).units
          : [
              {
                id: propId,
                name: "Unit Utama",
                is_primary: true,
                max_guests: v.kapasitas || 10,
                bookedDates: [],
              },
            ],
      };
    });
  },
  getVillaByIdOrSlug(idOrSlug: string | number): Villa | undefined {
    const villas = this.getVillas();
    const str = String(idOrSlug).toLowerCase();
    return villas.find(
      (v) => String(v.id) === str || String(v.numeric_id) === str || v.slug.toLowerCase() === str
    );
  },
  saveVilla(villa: Partial<Villa> & { nama_villa: string }): Villa {
    const villas = this.getVillas();
    const existingIndex = villas.findIndex(
      (v) => (villa.id && v.id === villa.id) || (villa.slug && v.slug === villa.slug)
    );

    if (existingIndex >= 0) {
      const updated: Villa = {
        ...villas[existingIndex],
        ...villa,
        updated_at: new Date().toISOString(),
      };
      villas[existingIndex] = updated;
      setStorage(STORAGE_KEYS.VILLAS, villas);
      return updated;
    } else {
      const newId = Math.max(0, ...villas.map((v) => v.id)) + 1;
      const slug = villa.slug || villa.nama_villa.toLowerCase().replace(/\s+/g, "-");
      const created: Villa = {
        ...initialMockVillas[0],
        ...villa,
        id: newId,
        numeric_id: newId,
        slug,
        status: villa.status || "published",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      villas.push(created);
      setStorage(STORAGE_KEYS.VILLAS, villas);
      return created;
    }
  },
  deleteVilla(id: number): boolean {
    let villas = this.getVillas();
    const initialLen = villas.length;
    villas = villas.filter((v) => v.id !== id && v.numeric_id !== id);
    setStorage(STORAGE_KEYS.VILLAS, villas);
    return villas.length < initialLen;
  },

  // --- Dashboard ---
  getDashboard(): MockDashboardData {
    const data = getStorage<MockDashboardData>(STORAGE_KEYS.DASHBOARD, initialMockDashboardData);
    const villas = this.getVillas();
    return {
      ...data,
      villa_stats: {
        ...data.villa_stats,
        total: villas.length,
        published: villas.filter((v) => v.status === "published").length,
        draft: villas.filter((v) => v.status !== "published").length,
      },
    };
  },

  // --- Calendar ---
  getCalendarEvents(): CalendarEvent[] {
    const events = getStorage<CalendarEvent[]>(STORAGE_KEYS.CALENDAR, initialMockCalendarEvents);
    if (!events || events.length === 0) {
      setStorage(STORAGE_KEYS.CALENDAR, initialMockCalendarEvents);
      return initialMockCalendarEvents;
    }
    return events;
  },
  addCalendarBlock(block: {
    property_id: number | string;
    unit_id?: number;
    checkin_date: string;
    checkout_date: string;
    type?: string;
    reason?: string;
  }): CalendarEvent {
    const events = this.getCalendarEvents();
    const propId = Number(block.property_id);
    const villa = this.getVillaByIdOrSlug(propId);
    const s = new Date(block.checkin_date);
    const e = new Date(block.checkout_date);
    const nights = Math.max(1, Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)));
    const newEvent: CalendarEvent = {
      id: `blk-${Date.now()}`,
      booking_code: `BLK-${Date.now().toString().slice(-6)}`,
      title: block.reason || (block.type === "maintenance" ? "Maintenance" : "Booked"),
      villa_name: villa?.nama_villa || `Villa ${propId}`,
      property_id: propId,
      unit_id: block.unit_id || propId,
      start: block.checkin_date,
      end: block.checkout_date,
      nights,
      is_calendar_block: true,
      status: block.type || "maintenance",
      color: { bg: "#fee2e2", border: "#ef4444", text: "#b91c1c" },
    };
    events.push(newEvent);
    setStorage(STORAGE_KEYS.CALENDAR, events);
    return newEvent;
  },
  unblockCalendar(property_id: number | string, dates: string[] | { start_date: string; end_date: string }): void {
    let events = this.getCalendarEvents();
    const propId = Number(property_id);
    if (Array.isArray(dates)) {
      events = events.filter((e) => !(e.property_id === propId && e.is_calendar_block && dates.includes(e.start)));
    } else {
      events = events.filter(
        (e) =>
          !(
            e.property_id === propId &&
            e.is_calendar_block &&
            e.start >= dates.start_date &&
            e.end <= dates.end_date
          )
      );
    }
    setStorage(STORAGE_KEYS.CALENDAR, events);
  },

  // --- Gallery ---
  getGalleryImages(villaId?: number): GalleryImage[] {
    const all = getStorage<GalleryImage[]>(STORAGE_KEYS.GALLERY, initialMockGalleryImages);
    if (villaId) {
      return all.filter((img) => img.property_id === villaId);
    }
    return all;
  },
  saveGalleryImage(image: Partial<GalleryImage> & { property_id: number; url: string }): GalleryImage {
    const images = this.getGalleryImages();
    const newId = Math.max(0, ...images.map((i) => i.id)) + 1;
    const created: GalleryImage = {
      id: newId,
      property_id: image.property_id,
      url: image.url,
      image_url: image.url,
      alt_text: image.alt_text || "Foto Villa",
      title: image.title || "Foto Villa",
      category: image.category || "exterior",
      sort_order: images.length,
      is_featured: !!image.is_featured,
      is_cover: !!image.is_cover,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    images.push(created);
    setStorage(STORAGE_KEYS.GALLERY, images);
    return created;
  },
  deleteGalleryImage(id: number): boolean {
    let images = this.getGalleryImages();
    const initialLen = images.length;
    images = images.filter((i) => i.id !== id);
    setStorage(STORAGE_KEYS.GALLERY, images);
    return images.length < initialLen;
  },

  // --- Pricing ---
  getBasePrices(): BasePrice[] {
    return getStorage<BasePrice[]>(STORAGE_KEYS.BASE_PRICES, initialMockBasePrices);
  },
  updateBasePrice(villaId: number, prices: { weekday: number; friday: number; weekend: number }): BasePrice {
    const basePrices = this.getBasePrices();
    const idx = basePrices.findIndex((b) => b.villa_id === villaId);
    if (idx >= 0) {
      basePrices[idx].weekday_price = prices.weekday;
      basePrices[idx].friday_price = prices.friday;
      basePrices[idx].saturday_price = prices.weekend;
      setStorage(STORAGE_KEYS.BASE_PRICES, basePrices);
      return basePrices[idx];
    }
    const newPrice: BasePrice = {
      id: basePrices.length + 1,
      villa_id: villaId,
      weekday_price: prices.weekday,
      friday_price: prices.friday,
      saturday_price: prices.weekend,
      is_active: true,
    };
    basePrices.push(newPrice);
    setStorage(STORAGE_KEYS.BASE_PRICES, basePrices);
    return newPrice;
  },

  // --- Taxonomies ---
  getTaxonomies(type?: string): Taxonomy[] {
    const all = getStorage<Taxonomy[]>(STORAGE_KEYS.TAXONOMIES, initialMockTaxonomies);
    if (type) {
      return all.filter((t) => t.type === type);
    }
    return all;
  },
  saveTaxonomy(taxonomy: Partial<Taxonomy> & { name: string; type: any }): Taxonomy {
    const all = this.getTaxonomies();
    const existingIdx = all.findIndex((t) => t.id === taxonomy.id);
    if (existingIdx >= 0) {
      all[existingIdx] = { ...all[existingIdx], ...taxonomy, updated_at: new Date().toISOString() };
      setStorage(STORAGE_KEYS.TAXONOMIES, all);
      return all[existingIdx];
    }
    const newId = Math.max(0, ...all.map((t) => t.id)) + 1;
    const created: Taxonomy = {
      id: newId,
      type: taxonomy.type,
      name: taxonomy.name,
      slug: taxonomy.slug || taxonomy.name.toLowerCase().replace(/\s+/g, "-"),
      parent_id: taxonomy.parent_id || null,
      description: taxonomy.description || null,
      color: taxonomy.color || null,
      icon: taxonomy.icon || null,
      sort_order: taxonomy.sort_order || all.length + 1,
      is_active: taxonomy.is_active ?? true,
      metadata: taxonomy.metadata || null,
      properties_count: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    all.push(created);
    setStorage(STORAGE_KEYS.TAXONOMIES, all);
    return created;
  },
  deleteTaxonomy(id: number): boolean {
    let all = this.getTaxonomies();
    const len = all.length;
    all = all.filter((t) => t.id !== id);
    setStorage(STORAGE_KEYS.TAXONOMIES, all);
    return all.length < len;
  },
};
