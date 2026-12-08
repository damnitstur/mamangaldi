import axios, { AxiosInstance } from 'axios';

export interface SpecialPriceDate {
  date: string;
  price: number;
  note?: string;
}

export interface VillaBasePrice {
  id: number;
  property_id: number;
  admin_id?: number | null;
  weekday_price: number;
  friday_price?: number;
  weekend_price?: number;
  special_price_dates?: SpecialPriceDate[] | null;
  created_at?: string;
  updated_at?: string;
  villa?: {
    id: number;
    nama_villa: string;
  };
  admin?: {
    id: number;
    name: string;
  };
}

export interface VillaBasePriceListResponse {
  data: VillaBasePrice[];
  current_page: number;
  last_page: number;
  total: number;
  per_page: number;
}

class VillaBasePriceApiClient {
  private api: AxiosInstance;
  private baseURL = '';
  private apiPath = '/api/v1/admin/villa-base-prices';

  constructor() {
    this.api = axios.create({
      baseURL: this.baseURL,
      timeout: 30000,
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

  getPrices = async (page = 1, filters?: { property_id?: number; admin_id?: number; search?: string }) => {
    const response = await this.api.get<VillaBasePriceListResponse>(this.apiPath, {
      params: { page, per_page: 10, ...filters },
    });
    return response.data;
  };

  getPrice = async (id: number) => {
    const response = await this.api.get<VillaBasePrice>(`${this.apiPath}/${id}`);
    return response.data;
  };

  createPrice = async (data: Partial<VillaBasePrice>) => {
    const response = await this.api.post<VillaBasePrice>(this.apiPath, data);
    return response.data;
  };

  updatePrice = async (id: number, data: Partial<VillaBasePrice>) => {
    const response = await this.api.put<VillaBasePrice>(`${this.apiPath}/${id}`, data);
    return response.data;
  };

  deletePrice = async (id: number) => {
    await this.api.delete(`${this.apiPath}/${id}`);
  };
}

export default new VillaBasePriceApiClient();
