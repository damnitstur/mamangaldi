import axios, { AxiosInstance } from 'axios';


export interface Property {
  id: number;
  uuid: string;
  slug: string;
  name: string;
  description?: string;
  status: 'draft' | 'published' | 'archived' | 'suspended';
  property_type: string;
  timezone: string;
  max_guests: number;
  bedroom_count: number;
  bathroom_count: number;
  rating?: number;
  address?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
  base_price?: {
    price_weekday: number;
    price_friday: number;
    price_weekend: number;
    currency: string;
  };
  primary_unit?: { id: number; name: string };
  channel_connections?: ChannelConnection[];
}

export interface Channel {
  id: string;
  name: string;
  type: 'ota' | 'direct' | 'manual';
  supports_api: boolean;
  supports_ical: boolean;
  supports_webhook: boolean;
  commission_pct: string;
  logo_url?: string;
  is_active: boolean;
}

export interface ChannelConnection {
  id: number;
  channel_id: string;
  channel: string;
  external_url?: string;
  ical_url?: string;
  sync_enabled: boolean;
  sync_status: 'healthy' | 'warning' | 'failed' | 'disconnected';
  last_synced_at?: string;
  markup_pct: string;
}

export interface DailyRate {
  date: string;
  day_of_week: number;
  base_rate: number;
  final_rate: number;
  pricing_rule_id?: string;
  promotion_id?: string;
  steps: { step: string; rate: number; rule?: string }[];
}

export interface PricingResult {
  nights: number;
  total: number;
  avg_per_night: number;
  daily: DailyRate[];
  property_id: number;
  checkin: string;
  checkout: string;
}

export interface RateCalendarEntry {
  date: string;
  base_rate: number;
  adjusted_rate: number;
  final_rate: number;
  is_dirty: boolean;
}

export interface AvailabilityCalendar {
  property_id: number;
  property_name: string;
  year: number;
  month: number;
  occupied_dates: string[];
  total_days: number;
  occupied_count: number;
}

// ─── API Client ─────────────────────────────────────────────

export class OtaApiClient {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({ timeout: 30000 });

    this.api.interceptors.request.use((config) => {
      const token = localStorage.getItem('auth_token');
      if (token) config.headers.Authorization = `Bearer ${token}`;
      return config;
    });

    this.api.interceptors.response.use(
      (res) => res,
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('auth_token');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  // Properties
  async getProperties(params?: { status?: string; search?: string; per_page?: number; page?: number }) {
    const { data } = await this.api.get('/api/v1/ota/properties', { params });
    return data;
  }

  async getProperty(id: number): Promise<{ data: Property }> {
    const { data } = await this.api.get(`/api/v1/ota/properties/${id}`);
    return data;
  }

  async getPropertyPricing(id: number, checkin: string, checkout: string): Promise<{ data: PricingResult }> {
    const { data } = await this.api.get(`/api/v1/ota/properties/${id}/pricing`, {
      params: { checkin, checkout },
    });
    return data;
  }

  async getAvailabilityCalendar(id: number, year: number, month: number): Promise<{ data: AvailabilityCalendar }> {
    const { data } = await this.api.get(`/api/v1/ota/properties/${id}/availability`, {
      params: { year, month },
    });
    return data;
  }

  async getRateCalendar(id: number, from?: string, to?: string): Promise<{ data: RateCalendarEntry[]; property: { id: number; name: string } }> {
    const { data } = await this.api.get(`/api/v1/ota/properties/${id}/rate-calendar`, {
      params: { from, to },
    });
    return data;
  }

  async recomputeRates(id: number): Promise<{ message: string; days: number }> {
    const { data } = await this.api.post(`/api/v1/ota/properties/${id}/recompute-rates`);
    return data;
  }

  // Channels
  async getChannels(): Promise<{ data: Channel[] }> {
    const { data } = await this.api.get('/api/v1/ota/channels');
    return data;
  }

  async getPropertyChannels(propertyId: number): Promise<{ data: ChannelConnection[] }> {
    const { data } = await this.api.get(`/api/v1/ota/properties/${propertyId}/channels`);
    return data;
  }

  async upsertChannelConnection(
    propertyId: number,
    channelId: string,
    payload: { ical_url?: string; external_url?: string; markup_pct?: number; sync_enabled?: boolean }
  ) {
    const { data } = await this.api.put(`/api/v1/ota/properties/${propertyId}/channels/${channelId}`, payload);
    return data;
  }

  async syncIcal(propertyId: number, channelId: string) {
    const { data } = await this.api.post(`/api/v1/ota/properties/${propertyId}/channels/${channelId}/sync-ical`);
    return data;
  }
}
