import axios, { AxiosInstance } from 'axios';
import { BedConfiguration, RoomConfiguration, Discount, Advantage, Disadvantage, FaqItem } from '@/types/Katalog';

/**
 * Villa API Client
 * Handles all villa CRUD operations
 */

export interface Villa {
  id: number;
  numeric_id?: number;
  nama_villa: string;
  slug: string;
  tentang_villa?: string;
  kapasitas: number;
  kapasitas_max?: number | string;
  kapasitas_rekomendasi?: number | string;
  max_capacity?: number;
  recommended_guests?: number;
  bedroom: number;
  bathroom: number;
  rooms?: RoomConfiguration[];
  bed_configuration?: BedConfiguration[];
  biaya_extrabed?: number | string;
  extra_bed_fee?: number | string;
  max_extrabed?: number | string;
  extra_bed_capacity?: number | string;
  // Pool info
  private_pool?: boolean;
  pool_type?: string;
  pool_length?: number | string;
  pool_width?: number | string;
  pool_depth_shallow?: number | string;
  pool_depth_deep?: number | string;
  pool_rules?: string;
  floaties?: boolean;
  floaties_included?: boolean;
  floaties_is_free?: boolean;
  floaties_fee?: number;
  // Building info
  jumlah_bangunan?: number | string;
  luas_total?: number | string;
  jumlah_lantai?: number | string;
  detail_lantai?: string;
  // Facilities
  karaoke?: boolean;
  wifi?: boolean;
  water_heater?: boolean;
  kitchen_set?: boolean;
  alat_bbq?: boolean;
  biliard?: boolean;
  tenis?: boolean;
  gathering_space?: boolean;
  playground?: boolean;
  smart_tv?: boolean;
  custom_facilities?: string[];
  custom_amenities?: string[];
  // Location & access
  maps_text?: string;
  maps_url?: string;
  gmaps?: string;
  alamat?: string;
  latitude?: number | string;
  longitude?: number | string;
  dari_jalan_utama?: string;
  parkir?: string;
  parkir_mobil?: string | number;
  parkir_motor?: string | number;
  parking_cars?: number;
  parking_motorcycles?: number;
  pemandangan?: string;
  // Booking & pricing
  airbnb_link?: string;
  airbnb_html?: string;
  ical_url?: string;
  harga_minggu_kamis?: string | number;
  harga_jumat?: string | number;
  harga_sabtu?: string | number;
  base_price?: {
    price_weekday: number;
    price_friday: number;
    price_weekend: number;
  };
  public_base_price?: {
    price_weekday: number;
    price_friday: number;
    price_weekend: number;
  };
  diskon?: Discount[];
  discounts?: Discount[];
  additional?: string;
  // Details & Policies
  house_rules?: string;
  cancellation_policy?: string;
  // Operations
  checkin_time?: string;
  checkout_time?: string;
  pic_name?: string;
  pic_phone?: string;
  rating?: string | number;
  status: string;
  property_type?: string;
  timezone?: string;
  thumbnail?: string;
  media?: any;
  gallery_images?: any[];
  // Meta
  kelebihan?: Advantage[];
  kekurangan?: Disadvantage[];
  faqs?: FaqItem[];
  created_at: string;
  updated_at: string;
}

export interface VillaPaginatedResponse {
  success: boolean;
  message: string;
  data: {
    items: Villa[];
    pagination: {
      total: number;
      per_page: number;
      current_page: number;
      last_page: number;
      from: number;
      to: number;
      has_more: boolean;
    };
  };
}

export interface VillaSingleResponse {
  success: boolean;
  message: string;
  data: Villa;
}

export interface CreateVillaPayload {
  nama_villa: string;
  tentang_villa?: string;
  kapasitas: number;
  bedroom: number;
  bathroom: number;
  status?: string;
  harga_minggu_kamis?: number;
  harga_jumat?: number;
  harga_sabtu?: number;
  gmaps?: string;
  maps_text?: string;
  // Pool info
  private_pool?: boolean;
  pool_length?: number;
  pool_width?: number;
  pool_depth_shallow?: number;
  pool_depth_deep?: number;
  // Building info
  jumlah_bangunan?: number;
  luas_total?: number;
  jumlah_lantai?: number;
  bed_configuration?: BedConfiguration[];
  detail_lantai?: string;
  // Facilities
  wifi?: boolean;
  water_heater?: boolean;
  kitchen_set?: boolean;
  alat_bbq?: boolean;
  biliard?: boolean;
  tenis?: boolean;
  gathering_space?: boolean;
  playground?: boolean;
  floaties?: boolean;
  smart_tv?: boolean;
  karaoke?: boolean;
  // Location access
  latitude?: number;
  longitude?: number;
  dari_jalan_utama?: string;
  parkir?: string;
  pemandangan?: string;
  // Other
  airbnb_link?: string;
  airbnb_html?: string;
  ical_url?: string;
  additional?: string;
  // Details & Policies
  house_rules?: string;
  cancellation_policy?: string;
  // Operations
  checkin_time?: string;
  checkout_time?: string;
  pic_name?: string;
  pic_phone?: string;
  diskon?: Discount[];
  kelebihan?: Advantage[];
  kekurangan?: Disadvantage[];
  property_type?: string;
  timezone?: string;
}

export interface UpdateVillaPayload extends Partial<CreateVillaPayload> {
  id: number;
}

class VillaApiClient {
  private api: AxiosInstance;
  private baseURL = '';
  private apiPath = '/api/v1/admin/villas';

  constructor() {
    this.api = axios.create({
      baseURL: this.baseURL,
      timeout: 30000, // Increased from 10000ms to 30000ms (30 seconds)
    });

    // Add token to all requests
    this.api.interceptors.request.use((config) => {
      const token = localStorage.getItem('auth_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Handle errors
    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('auth_token');
          window.location.href = '/login';
        }
        throw error;
      }
    );
  }

  /**
   * Get all villas with pagination
   */
  async getVillas(page = 1, perPage = 50, filters?: Record<string, any>): Promise<VillaPaginatedResponse> {
    try {
      const params: any = {
        page,
        per_page: perPage,
      };

      // Add filters if provided
      // NOTE: backend expects `status` as top-level query param (?status=all),
      // not as filter[status]. Forward it directly so admin catalog can fetch drafts.
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value) {
            if (key === 'status') {
              params[key] = value;
            } else {
              params[`filter[${key}]`] = value;
            }
          }
        });
      }

      const response = await this.api.get<any>(
        this.apiPath,
        { params }
      );

      const raw = response.data;
      let itemsList: any[] = [];
      let total = 0;
      let lastPage = 1;

      if (Array.isArray(raw?.data)) {
        itemsList = raw.data;
        total = raw.meta?.total ?? itemsList.length;
        lastPage = raw.meta?.last_page ?? 1;
      } else if (Array.isArray(raw?.data?.items)) {
        itemsList = raw.data.items;
        total = raw.data.pagination?.total ?? itemsList.length;
        lastPage = raw.data.pagination?.last_page ?? 1;
      }

      const normalizedItems: Villa[] = itemsList.map((v: any) => {
        const weekday = Number(v.pricing?.weekday ?? v.public_base_price?.price_weekday ?? v.harga_minggu_kamis ?? 0);
        const friday = Number(v.pricing?.friday ?? v.public_base_price?.price_friday ?? v.harga_jumat ?? 0);
        const weekend = Number(v.pricing?.weekend ?? v.public_base_price?.price_weekend ?? v.harga_sabtu ?? 0);
        return {
          ...v,
          id: v.numeric_id || (typeof v.id === 'number' ? v.id : parseInt(v.id) || 1),
          nama_villa: v.name || v.nama_villa || 'Villa',
          slug: v.slug || '',
          tentang_villa: v.description || v.tentang_villa || '',
          kapasitas: v.capacity || v.kapasitas || 2,
          bedroom: v.bedrooms || v.bedroom || 1,
          bathroom: v.bathrooms || v.bathroom || 1,
          rating: v.rating || '5.0',
          status: v.status || (v.isActive ? 'published' : 'draft'),
          harga_minggu_kamis: weekday,
          harga_jumat: friday,
          harga_sabtu: weekend,
          public_base_price: {
            price_weekday: weekday,
            price_friday: friday,
            price_weekend: weekend,
          },
          base_price: {
            price_weekday: weekday,
            price_friday: friday,
            price_weekend: weekend,
          },
          created_at: v.created_at || new Date().toISOString(),
          updated_at: v.updated_at || new Date().toISOString(),
        };
      });

      return {
        success: true,
        message: 'Success',
        data: {
          items: normalizedItems,
          pagination: {
            total,
            per_page: perPage,
            current_page: page,
            last_page: lastPage,
            from: (page - 1) * perPage + 1,
            to: Math.min(page * perPage, total),
            has_more: page < lastPage,
          },
        },
      };
    } catch (error) {
      console.error('Error fetching villas:', error);
      throw error;
    }
  }

  /**
   * Get single villa by ID
   */
  async getVilla(id: number) {
    try {
      const response = await this.api.get<any>(
        `${this.apiPath}/${id}`
      );
      const v = response.data.data;
      const weekday = Number(v.pricing?.weekday ?? v.public_base_price?.price_weekday ?? v.harga_minggu_kamis ?? 0);
      const friday = Number(v.pricing?.friday ?? v.public_base_price?.price_friday ?? v.harga_jumat ?? 0);
      const weekend = Number(v.pricing?.weekend ?? v.public_base_price?.price_weekend ?? v.harga_sabtu ?? 0);
      return {
        ...v,
        id: v.numeric_id || (typeof v.id === 'number' ? v.id : parseInt(v.id) || id),
        nama_villa: v.name || v.nama_villa || '',
        kapasitas: v.capacity || v.kapasitas || 2,
        bedroom: v.bedrooms || v.bedroom || 1,
        bathroom: v.bathrooms || v.bathroom || 1,
        tentang_villa: v.description || v.tentang_villa || '',
        rating: v.rating || '5.0',
        review_count: v.review_count ?? v.reviews_count ?? '',
        status: v.status || (v.isActive ? 'published' : 'draft'),
        alamat: v.alamat || v.address || v.location?.address || '',
        maps_text: v.maps_text || v.gmaps_text || v.location?.maps_text || '',
        maps_url: v.maps_url || v.gmaps_url || v.gmaps || v.location?.maps_url || '',
        gmaps: v.gmaps || v.maps_url || v.gmaps_url || v.location?.gmaps || '',
        latitude: v.latitude || v.location?.latitude || '',
        longitude: v.longitude || v.location?.longitude || '',
        dari_jalan_utama: v.dari_jalan_utama || v.distance_from_main_road || v.location?.dari_jalan_utama || '',
        parkir: v.parkir || v.parking || v.location?.parkir || '',
        pemandangan: v.pemandangan || v.view_type || v.location?.pemandangan || '',
        // Amenities flat fallback
        private_pool: v.private_pool ?? !!v.amenities?.private_pool,
        wifi: v.wifi ?? !!v.amenities?.wifi,
        kitchen_set: v.kitchen_set ?? !!v.amenities?.kitchen_set,
        karaoke: v.karaoke ?? !!v.amenities?.karaoke,
        water_heater: v.water_heater ?? !!v.amenities?.water_heater,
        alat_bbq: v.alat_bbq ?? !!v.amenities?.alat_bbq,
        biliard: v.biliard ?? !!v.amenities?.biliard,
        tenis: v.tenis ?? !!v.amenities?.tenis,
        gathering_space: v.gathering_space ?? !!v.amenities?.gathering_space,
        playground: v.playground ?? !!v.amenities?.playground,
        floaties: v.floaties ?? !!v.amenities?.floaties,
        smart_tv: v.smart_tv ?? !!v.amenities?.smart_tv,
        // Specs flat fallback
        luas_total: v.luas_total || v.property?.luas_total || '',
        jumlah_bangunan: v.jumlah_bangunan || v.property?.jumlah_bangunan || '1',
        jumlah_lantai: v.jumlah_lantai || v.property?.jumlah_lantai || '1',
        pool_length: v.pool_length || v.pool?.length || '',
        pool_width: v.pool_width || v.pool?.width || '',
        pool_depth_shallow: v.pool_depth_shallow || v.pool?.depth_shallow || '',
        pool_depth_deep: v.pool_depth_deep || v.pool?.depth_deep || '',
        // Operational & Rules flat fallback
        checkin_time: v.checkin_time || v.operational?.checkin_time || '14:00',
        checkout_time: v.checkout_time || v.operational?.checkout_time || '12:00',
        pic_name: v.pic_name || v.operational?.pic_name || '',
        pic_phone: v.pic_phone || v.operational?.pic_phone || '',
        house_rules: v.house_rules || v.rules?.house_rules || '',
        cancellation_policy: v.cancellation_policy || v.rules?.cancellation_policy || '',
        additional: v.additional || v.rules?.additional_notes || '',
        harga_minggu_kamis: weekday,
        harga_jumat: friday,
        harga_sabtu: weekend,
        public_base_price: {
          price_weekday: weekday,
          price_friday: friday,
          price_weekend: weekend,
        },
        base_price: {
          price_weekday: weekday,
          price_friday: friday,
          price_weekend: weekend,
        },
      };
    } catch (error) {
      console.error('Error fetching villa:', error);
      throw error;
    }
  }

  /**
   * Get villa by slug (for admin edit with human-readable URLs)
   */
  async getVillaBySlug(slug: string) {
    try {
      const response = await this.api.get<any>(
        `${this.apiPath}/${slug}`
      );
      const v = response.data.data;
      const weekday = Number(v.pricing?.weekday ?? v.public_base_price?.price_weekday ?? v.harga_minggu_kamis ?? 0);
      const friday = Number(v.pricing?.friday ?? v.public_base_price?.price_friday ?? v.harga_jumat ?? 0);
      const weekend = Number(v.pricing?.weekend ?? v.public_base_price?.price_weekend ?? v.harga_sabtu ?? 0);
      return {
        ...v,
        id: v.numeric_id || (typeof v.id === 'number' ? v.id : parseInt(v.id) || 1),
        nama_villa: v.name || v.nama_villa || '',
        kapasitas: v.capacity || v.kapasitas || 2,
        bedroom: v.bedrooms || v.bedroom || 1,
        bathroom: v.bathrooms || v.bathroom || 1,
        tentang_villa: v.description || v.tentang_villa || '',
        rating: v.rating || '5.0',
        review_count: v.review_count ?? v.reviews_count ?? '',
        status: v.status || (v.isActive ? 'published' : 'draft'),
        alamat: v.alamat || v.address || v.location?.address || '',
        maps_text: v.maps_text || v.gmaps_text || v.location?.maps_text || '',
        maps_url: v.maps_url || v.gmaps_url || v.location?.maps_url || '',
        gmaps: v.gmaps || v.location?.gmaps || '',
        latitude: v.latitude || v.location?.latitude || '',
        longitude: v.longitude || v.location?.longitude || '',
        dari_jalan_utama: v.dari_jalan_utama || v.distance_from_main_road || v.location?.dari_jalan_utama || '',
        parkir: v.parkir || v.parking || v.location?.parkir || '',
        pemandangan: v.pemandangan || v.view_type || v.location?.pemandangan || '',
        // Amenities flat fallback
        private_pool: v.private_pool ?? !!v.amenities?.private_pool,
        wifi: v.wifi ?? !!v.amenities?.wifi,
        kitchen_set: v.kitchen_set ?? !!v.amenities?.kitchen_set,
        karaoke: v.karaoke ?? !!v.amenities?.karaoke,
        water_heater: v.water_heater ?? !!v.amenities?.water_heater,
        alat_bbq: v.alat_bbq ?? !!v.amenities?.alat_bbq,
        biliard: v.biliard ?? !!v.amenities?.biliard,
        tenis: v.tenis ?? !!v.amenities?.tenis,
        gathering_space: v.gathering_space ?? !!v.amenities?.gathering_space,
        playground: v.playground ?? !!v.amenities?.playground,
        floaties: v.floaties ?? !!v.amenities?.floaties,
        smart_tv: v.smart_tv ?? !!v.amenities?.smart_tv,
        // Specs flat fallback
        luas_total: v.luas_total || v.property?.luas_total || '',
        jumlah_bangunan: v.jumlah_bangunan || v.property?.jumlah_bangunan || '1',
        jumlah_lantai: v.jumlah_lantai || v.property?.jumlah_lantai || '1',
        pool_length: v.pool_length || v.pool?.length || '',
        pool_width: v.pool_width || v.pool?.width || '',
        pool_depth_shallow: v.pool_depth_shallow || v.pool?.depth_shallow || '',
        pool_depth_deep: v.pool_depth_deep || v.pool?.depth_deep || '',
        // Operational & Rules flat fallback
        checkin_time: v.checkin_time || v.operational?.checkin_time || '14:00',
        checkout_time: v.checkout_time || v.operational?.checkout_time || '12:00',
        pic_name: v.pic_name || v.operational?.pic_name || '',
        pic_phone: v.pic_phone || v.operational?.pic_phone || '',
        house_rules: v.house_rules || v.rules?.house_rules || '',
        cancellation_policy: v.cancellation_policy || v.rules?.cancellation_policy || '',
        additional: v.additional || v.rules?.additional_notes || '',
        harga_minggu_kamis: weekday,
        harga_jumat: friday,
        harga_sabtu: weekend,
        public_base_price: {
          price_weekday: weekday,
          price_friday: friday,
          price_weekend: weekend,
        },
        base_price: {
          price_weekday: weekday,
          price_friday: friday,
          price_weekend: weekend,
        },
      };
    } catch (error) {
      console.error('Error fetching villa by slug:', error);
      throw error;
    }
  }

  /**
   * Create new villa
   */
  async createVilla(payload: CreateVillaPayload) {
    try {
      const response = await this.api.post<VillaSingleResponse>(
        this.apiPath,
        payload
      );
      return response.data.data;
    } catch (error) {
      console.error('Error creating villa:', error);
      throw error;
    }
  }

  /**
   * Update villa
   */
  async updateVilla(id: number | string, payload: Partial<CreateVillaPayload>) {
    try {
      const response = await this.api.put<VillaSingleResponse>(
        `${this.apiPath}/${id}`,
        payload
      );
      return response.data.data;
    } catch (error) {
      console.error('Error updating villa:', error);
      throw error;
    }
  }

  /**
   * Delete villa
   */
  async deleteVilla(id: number) {
    try {
      const response = await this.api.delete(
        `${this.apiPath}/${id}`
      );
      return response.data;
    } catch (error) {
      console.error('Error deleting villa:', error);
      throw error;
    }
  }

  /**
   * Search villas
   */
  async searchVillas(query: string) {
    try {
      const response = await this.api.get<VillaPaginatedResponse>(
        `${this.apiPath}/search`,
        { params: { q: query } }
      );
      return response.data;
    } catch (error) {
      console.error('Error searching villas:', error);
      throw error;
    }
  }

  /**
   * Get villa statistics
   */
  async getStats() {
    try {
      const response = await this.api.get<{ success: boolean, data: any }>(
        `${this.apiPath}/stats`
      );
      return response.data.data;
    } catch (error) {
      console.error('Error fetching villa stats:', error);
      throw error;
    }
  }

  /**
   * Fetch location details from Google Maps using Apify
   */
  async fetchLocationFromMaps(params: { url?: string; search?: string }) {
    try {
      const response = await this.api.post<{
        success: boolean;
        message?: string;
        data: {
          title: string;
          address: string;
          latitude: string;
          longitude: string;
          maps_url: string;
          gmaps: string;
          city: string;
          postalCode: string;
          rating?: string;
          review_count?: number;
          reviews_count?: number;
          reviews?: Array<{
            author_name: string;
            author_photo_url?: string;
            rating: number;
            review_text: string;
            review_date?: string;
            review_url?: string;
          }>;
        };
      }>(`${this.apiPath}/fetch-location`, params, {
        timeout: 120000, // 120s timeout untuk scraping Google Maps
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching location from maps:', error);
      throw error;
    }
  }

  /**
   * Sync Google Reviews for a villa
   */
  async syncVillaReviews(idOrSlug: string | number) {
    try {
      const response = await this.api.post<{
        success: boolean;
        message: string;
        data: {
          property_id: number;
          rating: string;
          review_count: number;
          reviews_count: number;
          reviews: any[];
        };
      }>(`${this.apiPath}/${idOrSlug}/sync-reviews`, {}, {
        timeout: 120000, // 120s timeout untuk scraping Google Maps
      });
      return response.data;
    } catch (error) {
      console.error('Error syncing villa reviews:', error);
      throw error;
    }
  }
}

export const villaApiClient = new VillaApiClient();
