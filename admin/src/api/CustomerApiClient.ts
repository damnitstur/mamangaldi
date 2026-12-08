import axios, { AxiosInstance } from 'axios';
import { Customer } from '@/types/customer';

export interface CustomerResponse {
  success: boolean;
  message: string;
  data: {
    customer?: Customer;
    customers?: Customer[];
    pagination?: {
      total: number;
      per_page: number;
      current_page: number;
      last_page: number;
    };
    stats?: {
      total_customers: number;
      active_customers: number;
      inactive_customers: number;
    };
  };
}

class CustomerApiClient {
  private api: AxiosInstance;
  private baseURL = import.meta.env.VITE_API_URL || '/api';
  private apiPath = '/v1/admin/customers';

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

  async getCustomers(page: number = 1, limit: number = 20, filters?: Record<string, any>) {
    try {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', limit.toString());

      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== null && value !== undefined && value !== '') {
            params.append(key, String(value));
          }
        });
      }

      const response = await this.api.get<CustomerResponse>(this.apiPath, { params });
      return response.data.data;
    } catch (error: any) {
      console.error('[Customers] Error loading customers:', error.response?.data?.message || error.message);
      throw error;
    }
  }

  async getCustomer(id: number) {
    try {
      const response = await this.api.get<CustomerResponse>(`${this.apiPath}/${id}`);
      return response.data.data.customer;
    } catch (error: any) {
      console.error('[Customers] Error loading customer:', error.response?.data?.message || error.message);
      throw error;
    }
  }

  async updateCustomer(id: number, data: Partial<Customer>) {
    try {
      const response = await this.api.put<CustomerResponse>(`${this.apiPath}/${id}`, data);
      return response.data.data.customer;
    } catch (error: any) {
      console.error('[Customers] Error updating customer:', error.response?.data?.message || error.message);
      throw error;
    }
  }

  async deleteCustomer(id: number) {
    try {
      const response = await this.api.delete<CustomerResponse>(`${this.apiPath}/${id}`);
      return response.data;
    } catch (error: any) {
      console.error('[Customers] Error deleting customer:', error.response?.data?.message || error.message);
      throw error;
    }
  }

  async getStats() {
    try {
      const response = await this.api.get<CustomerResponse>(`${this.apiPath}/stats`);
      return response.data.data.stats;
    } catch (error: any) {
      console.error('[Customers] Error get stats:', error.response?.data?.message || error.message);
      throw error;
    }
  }
}

export const customerApiClient = new CustomerApiClient();
export default customerApiClient;
