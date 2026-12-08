import axios, { AxiosInstance } from 'axios';

export interface Property {
  id: number;
  slug: string;
  nama_villa: string;
  kapasitas: number;
  bedroom: number;
  bathroom: number;
  wifi: boolean;
  private_pool?: boolean;
  thumbnail_image: string | null;
  prices: {
    prices_minggu_kamis: number;
    prices_jumat: number;
    prices_sabtu: number;
  };
  units: Array<{
    id: number;
    name: string;
    is_primary: boolean;
    max_guests: number;
    bookedDates: string[];
  }>;
  last_calendar_update: string | null;
}

export interface PropertyListResponse {
  villas: Property[];
  count: number;
}

class PropertyApiClient {
  private api: AxiosInstance;
  private baseURL = '';
  private apiPath = '/api/villas';

  constructor() {
    this.api = axios.create({
      baseURL: this.baseURL,
      timeout: 30000,
    });

    this.api.interceptors.request.use((config) => {
      const token = localStorage.getItem('auth_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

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

  async getProperties(search?: string): Promise<PropertyListResponse> {
    try {
      const response = await this.api.get<any>(this.apiPath, {
        params: search ? { search } : undefined,
      });

      // Safely extract items list from various API response shapes
      const rawData = response.data?.data;
      let rawList: any[] = [];
      if (Array.isArray(rawData)) {
        rawList = rawData;
      } else if (rawData && Array.isArray(rawData.items)) {
        rawList = rawData.items;
      } else if (rawData && Array.isArray(rawData.data)) {
        rawList = rawData.data;
      } else if (Array.isArray(response.data)) {
        rawList = response.data;
      } else if (response.data && Array.isArray((response.data as any).villas)) {
        rawList = (response.data as any).villas;
      }

      // Map API response: rawList → villas[] with normalized field names
      const villas: Property[] = rawList.map((v: any) => {
        const propId = Number(v.numeric_id ?? v.id);
        const units = (Array.isArray(v.units) && v.units.length > 0)
          ? v.units
          : [
              {
                id: propId,
                name: 'Unit Utama',
                is_primary: true,
                max_guests: Number(v.capacity ?? v.kapasitas ?? 10),
                bookedDates: [],
              },
            ];

        return {
          id: propId,
          slug: v.slug ?? '',
          nama_villa: v.name ?? v.nama_villa ?? '',
          kapasitas: Number(v.capacity ?? v.kapasitas ?? 0),
          bedroom: Number(v.bedrooms ?? v.bedroom ?? 0),
          bathroom: Number(v.bathrooms ?? v.bathroom ?? 0),
          wifi: Boolean(v.wifi ?? false),
          private_pool: v.private_pool !== undefined ? Boolean(v.private_pool) : true,
          thumbnail_image: v.thumbnail_image ?? v.cover_image ?? null,
          prices: {
            prices_minggu_kamis: Number(v.pricing?.weekday ?? v.prices?.prices_minggu_kamis ?? v.harga_minggu_kamis ?? v.public_base_price?.price_weekday ?? 0),
            prices_jumat: Number(v.pricing?.friday ?? v.prices?.prices_jumat ?? v.harga_jumat ?? v.public_base_price?.price_friday ?? 0),
            prices_sabtu: Number(v.pricing?.weekend ?? v.prices?.prices_sabtu ?? v.harga_sabtu ?? v.public_base_price?.price_weekend ?? 0),
          },
          units,
          last_calendar_update: v.last_calendar_update ?? null,
        };
      });

      return { villas, count: villas.length };
    } catch (error) {
      console.error('PropertyApiClient.getProperties error:', error);
      throw error;
    }
  }
}

export const propertyApiClient = new PropertyApiClient();
