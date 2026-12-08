import axios, { AxiosInstance } from 'axios';

class DashboardApiClient {
  private api: AxiosInstance;
  private baseURL = '';
  private apiPath = '/api/v1/admin/dashboard';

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

  /**
   * Get all dashboard data in one request
   */
  async getDashboardData(fromDate?: string, toDate?: string) {
    try {
      const response = await this.api.get<{ success: boolean, data: any }>(this.apiPath, {
        params: {
          from_date: fromDate,
          to_date: toDate,
        }
      });
      return response.data.data;
    } catch (error: any) {
      console.error('[Dashboard] Error loading dashboard data:', error.response?.data?.message || error.message);
      throw error;
    }
  }
}

export default new DashboardApiClient();
