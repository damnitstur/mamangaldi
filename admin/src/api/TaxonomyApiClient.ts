import axios, { AxiosInstance } from 'axios';

// ─── Types ────────────────────────────────────────────────────────────────────

export const TAXONOMY_TYPES = [
  'property_category',
  'unit_type',
  'media_category',
  'tag',
  'amenity_group',
  'property_segment',
] as const;

export type TaxonomyType = (typeof TAXONOMY_TYPES)[number];

export const TAXONOMY_TYPE_LABELS: Record<TaxonomyType, string> = {
  property_category: 'Property Category',
  unit_type: 'Unit Type',
  media_category: 'Media Category',
  tag: 'Tag',
  amenity_group: 'Amenity Group',
  property_segment: 'Property Segment',
};

export interface Taxonomy {
  id: number;
  type: TaxonomyType;
  name: string;
  slug: string;
  parent_id: number | null;
  description: string | null;
  color: string | null;
  icon: string | null;
  sort_order: number;
  is_active: boolean;
  metadata: Record<string, any> | null;
  created_at: string;
  updated_at: string;
  properties?: Array<{ id: number; name: string }>;
  // withCount
  properties_count?: number;
  units_count?: number;
  media_count?: number;
}

export interface CreateTaxonomyPayload {
  type: TaxonomyType;
  name: string;
  slug?: string;
  parent_id?: number | null;
  description?: string;
  color?: string;
  icon?: string;
  sort_order?: number;
  is_active?: boolean;
  metadata?: Record<string, any>;
  property_ids?: number[];
}

export type UpdateTaxonomyPayload = Partial<Omit<CreateTaxonomyPayload, 'type'>>;

// ─── Client ────────────────────────────────────────────────────────────────────

class TaxonomyApiClient {
  private api: AxiosInstance;
  private baseURL = import.meta.env.VITE_API_URL || '/api';
  private apiPath = '/v1/admin/taxonomies';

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

  async list(params?: { type?: TaxonomyType; active?: 'true' | 'false' | 'all' }): Promise<Taxonomy[]> {
    const response = await this.api.get<{ data: Taxonomy[] }>(this.apiPath, { params });
    return response.data.data;
  }

  async get(id: number): Promise<Taxonomy> {
    const response = await this.api.get<{ data: Taxonomy }>(`${this.apiPath}/${id}`);
    return response.data.data;
  }

  async create(payload: CreateTaxonomyPayload): Promise<Taxonomy> {
    const response = await this.api.post<{ data: Taxonomy; message: string }>(this.apiPath, payload);
    return response.data.data;
  }

  async update(id: number, payload: UpdateTaxonomyPayload): Promise<Taxonomy> {
    const response = await this.api.patch<{ data: Taxonomy; message: string }>(
      `${this.apiPath}/${id}`,
      payload
    );
    return response.data.data;
  }

  async destroy(id: number): Promise<{ message: string; action: 'deleted' | 'deactivated' }> {
    const response = await this.api.delete<{ message: string; action: 'deleted' | 'deactivated' }>(
      `${this.apiPath}/${id}`
    );
    return response.data;
  }
}

export default new TaxonomyApiClient();
