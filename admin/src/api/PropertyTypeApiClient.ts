import axios, { AxiosInstance } from 'axios';

export interface PropertyTypeItem {
  id: number;
  slug: string;
  name: string;
  description: string;
  sort_order: number;
  is_active: boolean;
  property_count?: number;
}

class PropertyTypeApiClient {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: '/api/v1/admin/property-types',
      timeout: 15000,
    });

    this.api.interceptors.request.use((config) => {
      const token = localStorage.getItem('auth_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });
  }

  async list(includeAll = false): Promise<PropertyTypeItem[]> {
    const res = await this.api.get<{ success: boolean; data: PropertyTypeItem[] }>('', {
      params: includeAll ? { all: 'true' } : undefined,
    });
    return res.data?.data || [];
  }

  async create(payload: {
    name: string;
    slug?: string;
    description?: string;
    sort_order?: number;
    is_active?: boolean;
  }): Promise<PropertyTypeItem> {
    const res = await this.api.post<{ success: boolean; data: PropertyTypeItem }>('', payload);
    return res.data.data;
  }

  async update(
    id: number,
    payload: Partial<{
      name: string;
      slug: string;
      description: string;
      sort_order: number;
      is_active: boolean;
    }>
  ): Promise<PropertyTypeItem> {
    const res = await this.api.put<{ success: boolean; data: PropertyTypeItem }>(`/${id}`, payload);
    return res.data.data;
  }

  async remove(id: number): Promise<void> {
    await this.api.delete(`/${id}`);
  }
}

export const propertyTypeApiClient = new PropertyTypeApiClient();
