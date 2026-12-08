import axios, { AxiosInstance } from 'axios';

export interface GoogleCalendarStatus {
  property_id: number;
  property_name: string;
  connected: boolean;
  email: string | null;
  calendar_id: string;
  calendar_name: string;
  is_active: boolean;
  last_synced_at: string | null;
  last_sync_error: string | null;
  auth_url: string;
  api_client_id: string;
  redirect_uri: string;
  webhook_url: string;
}

export interface GoogleSyncResponse {
  success: boolean;
  importedCount: number;
  deletedCount: number;
  message: string;
}

export interface GoogleSimulateResponse {
  success: boolean;
  action: 'create_event' | 'delete_event';
  simulatedEventId?: string;
  blockedDates?: number;
  message: string;
}

export class GoogleCalendarApiClient {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: '/api/v1/admin/google-calendar',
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

  async getStatus(idOrSlug: string | number): Promise<{ success: boolean; data: GoogleCalendarStatus }> {
    const res = await this.api.get(`/status/${idOrSlug}`);
    return res.data;
  }

  async saveConfig(
    idOrSlug: string | number,
    payload: { apiClientId?: string; apiClientSecret?: string; calendarId?: string }
  ): Promise<{ success: boolean; message: string }> {
    const res = await this.api.put(`/config/${idOrSlug}`, payload);
    return res.data;
  }

  async getAuthUrl(idOrSlug: string | number): Promise<{ success: boolean; url: string }> {
    const res = await this.api.get(`/auth-url/${idOrSlug}`);
    return res.data;
  }

  async syncNow(idOrSlug: string | number): Promise<GoogleSyncResponse> {
    const res = await this.api.post(`/sync/${idOrSlug}`);
    return res.data;
  }

  async disconnect(idOrSlug: string | number): Promise<{ success: boolean; message: string }> {
    const res = await this.api.post(`/disconnect/${idOrSlug}`);
    return res.data;
  }

  async getUserCalendars(
    idOrSlug: string | number
  ): Promise<{ success: boolean; data: Array<{ id: string; summary: string; primary?: boolean }> }> {
    const res = await this.api.get(`/calendars/${idOrSlug}`);
    return res.data;
  }

  async createDedicatedCalendar(
    idOrSlug: string | number
  ): Promise<{ success: boolean; data: { calendarId: string; calendarName: string }; message: string }> {
    const res = await this.api.post(`/create-dedicated/${idOrSlug}`);
    return res.data;
  }

  async selectCalendar(
    idOrSlug: string | number,
    payload: { calendarId: string; calendarName: string }
  ): Promise<{ success: boolean; message: string }> {
    const res = await this.api.put(`/select-calendar/${idOrSlug}`, payload);
    return res.data;
  }

  async getSummaryAll(): Promise<{
    success: boolean;
    data: Array<{
      property_id: number;
      property_name: string;
      property_slug: string;
      connected: boolean;
      email: string | null;
      calendar_id: string;
      calendar_name: string;
      is_active: boolean;
      last_synced_at: string | null;
      last_sync_error: string | null;
      blocked_dates_count: number;
    }>;
    auth_url_all: string;
    redirect_uri: string;
  }> {
    const res = await this.api.get('/summary-all');
    return res.data;
  }

  async getAuthUrlAll(): Promise<{ success: boolean; url: string; redirect_uri: string }> {
    const res = await this.api.get('/auth-url-all');
    return res.data;
  }

  async pushBlocks(idOrSlug: string | number): Promise<{ success: boolean; pushedCount: number; message: string }> {
    const res = await this.api.post(`/push-blocks/${idOrSlug}`);
    return res.data;
  }

  async pushAllBlocks(): Promise<{ success: boolean; totalPushed: number; message: string; details: any[] }> {
    const res = await this.api.post('/push-all-blocks');
    return res.data;
  }

  async syncAll(): Promise<{ success: boolean; totalImported: number; message: string; details: any[] }> {
    const res = await this.api.post('/sync-all');
    return res.data;
  }

  async simulateEvent(
    idOrSlug: string | number,
    payload: {
      action: 'create_event' | 'delete_event';
      summary: string;
      startDate: string;
      endDate: string;
      blockType?: 'maintenance' | 'booked';
    }
  ): Promise<GoogleSimulateResponse> {
    const res = await this.api.post(`/simulate/${idOrSlug}`, payload);
    return res.data;
  }
}

export const googleCalendarApiClient = new GoogleCalendarApiClient();


