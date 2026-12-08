import axios, { AxiosInstance } from 'axios';

// Types
export interface FixedPriceQuote {
  id: number;
  customer_id: number;
  villa_id: number;
  admin_id: number;
  checkin_date: string;
  checkout_date: string;
  quoted_price: number;
  uang_muka?: number;
  tanggal_dp?: string;
  tanggal_pelunasan?: string;
  payment_type: 'dp' | 'full';
  payment_status?: string;
  notes?: string;
  status: 'pending' | 'accepted' | 'rejected' | 'expired';
  expires_at?: string;
  created_at: string;
  updated_at: string;
  deleted_at?: string;

  // Relationships
  customer?: {
    id: number;
    name: string;
    email: string;
  };
  villa?: {
    id: number;
    nama_villa: string;
  };
  admin?: {
    id: number;
    name: string;
    email: string;
  };
}

export interface FixedPriceQuoteFormData {
  customer_id: number;
  villa_id: number;
  checkin_date: string;
  checkout_date: string;
  quoted_price: number;
  payment_type: 'dp' | 'full';
  uang_muka?: number;
  expires_at?: string;
  notes?: string;
  status?: 'pending' | 'accepted' | 'rejected' | 'expired';
}

export interface FixedPriceQuoteListResponse {
  data: FixedPriceQuote[];
  pagination: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface FixedPriceQuoteResponse {
  data: FixedPriceQuote;
  message?: string;
}

// Create axios instance
const apiClient: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  withCredentials: true,
});

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('auth_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// API Client
const FixedPriceQuoteApiClient = {
  /**
   * Get all fixed price quotes with pagination and filters
   */
  async getQuotes(
    page: number = 1,
    perPage: number = 15,
    filters?: {
      status?: string;
      search?: string;
    }
  ): Promise<FixedPriceQuoteListResponse> {
    const params = new URLSearchParams({
      page: page.toString(),
      per_page: perPage.toString(),
    });

    if (filters?.status) {
      params.append('status', filters.status);
    }

    if (filters?.search) {
      params.append('search', filters.search);
    }

    const response = await apiClient.get<FixedPriceQuoteListResponse>(
      `/v1/admin/fixed-price-quotes?${params.toString()}`
    );
    return response.data;
  },

  /**
   * Get a single fixed price quote by ID
   */
  async getQuote(id: number): Promise<FixedPriceQuote> {
    const response = await apiClient.get<FixedPriceQuoteResponse>(
      `/v1/admin/fixed-price-quotes/${id}`
    );
    return response.data.data;
  },

  /**
   * Create a new fixed price quote
   */
  async createQuote(data: FixedPriceQuoteFormData): Promise<FixedPriceQuote> {
    const response = await apiClient.post<FixedPriceQuoteResponse>(
      '/v1/admin/fixed-price-quotes',
      data
    );
    return response.data.data;
  },

  /**
   * Update an existing fixed price quote
   */
  async updateQuote(id: number, data: Partial<FixedPriceQuoteFormData>): Promise<FixedPriceQuote> {
    const response = await apiClient.put<FixedPriceQuoteResponse>(
      `/v1/admin/fixed-price-quotes/${id}`,
      data
    );
    return response.data.data;
  },

  /**
   * Delete a fixed price quote
   */
  async deleteQuote(id: number): Promise<void> {
    await apiClient.delete(`/v1/admin/fixed-price-quotes/${id}`);
  },

  /**
   * Accept a quote
   */
  async acceptQuote(id: number): Promise<FixedPriceQuote> {
    const response = await apiClient.post<FixedPriceQuoteResponse>(
      `/v1/admin/fixed-price-quotes/${id}/accept`
    );
    return response.data.data;
  },

  /**
   * Reject a quote
   */
  async rejectQuote(id: number): Promise<FixedPriceQuote> {
    const response = await apiClient.post<FixedPriceQuoteResponse>(
      `/v1/admin/fixed-price-quotes/${id}/reject`
    );
    return response.data.data;
  },
};

export default FixedPriceQuoteApiClient;
