import axios, { AxiosInstance } from 'axios';

export interface OtaChannel {
  id?: number;
  channel: string; // 'airbnb' | 'booking' | 'agoda' | 'traveloka' | 'tiket' | 'other'
  channel_name: string;
  listing_url?: string;
  ical_url?: string;
  sync_enabled: boolean;
  sync_status?: string; // 'idle' | 'healthy' | 'failed'
  last_synced_at?: string | null;
  last_sync_error?: string | null;
  api_config?: any;
}

export interface VillaOtaData {
  property_id: number;
  property_name: string;
  slug: string;
  elhafz_ical_url: string;
  airbnb_link?: string;
  channels: OtaChannel[];
}

export interface OtaSyncResult {
  channel: string;
  name: string;
  status: 'success' | 'failed' | 'skipped';
  events_found?: number;
  dates_imported?: number;
  changed?: boolean;
  cleaned_past?: number;
  feed_stamp?: string | null;
  error?: string;
  reason?: string;
}

export interface OtaConflict {
  date: string;
  channelA: string;
  channelB: string;
  event: string;
}

export interface OtaSyncResponse {
  success: boolean;
  message: string;
  results: OtaSyncResult[];
  conflicts: OtaConflict[];
}

export interface OtaTestApiResponse {
  success: boolean;
  message: string;
  data: {
    status: string;
    timestamp: string;
    platform: string;
    client_id: string;
    property_mapped: {
      id: number;
      name: string;
      slug: string;
    };
    capabilities: string[];
    developer_notes: string;
  };
}

export class OtaSyncApiClient {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: '/api/v1/admin',
      timeout: 30000,
    });

    this.api.interceptors.request.use((config) => {
      const token = localStorage.getItem('auth_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });
  }

  async getVillaOta(idOrSlug: string | number): Promise<{ success: boolean; data: VillaOtaData }> {
    const res = await this.api.get(`/villas/${idOrSlug}/ota`);
    return res.data;
  }

  async updateVillaOta(
    idOrSlug: string | number,
    payload: { channels: OtaChannel[]; airbnb_link?: string }
  ): Promise<{ success: boolean; message: string }> {
    const res = await this.api.put(`/villas/${idOrSlug}/ota`, payload);
    return res.data;
  }

  async syncVillaOta(idOrSlug: string | number): Promise<OtaSyncResponse> {
    const res = await this.api.post(`/villas/${idOrSlug}/ota/sync`);
    return res.data;
  }

  async testApiSandbox(
    idOrSlug: string | number,
    payload: {
      platform?: string;
      apiKey?: string;
      clientId?: string;
      secret?: string;
      webhookUrl?: string;
    }
  ): Promise<OtaTestApiResponse> {
    const res = await this.api.post(`/villas/${idOrSlug}/ota/test-api`, payload);
    return res.data;
  }
}

export const otaSyncApiClient = new OtaSyncApiClient();
