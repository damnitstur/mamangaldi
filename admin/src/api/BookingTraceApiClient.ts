import axios, { AxiosInstance } from 'axios';

export interface BookingTrace {
  id: number;
  booking_code: string;
  guest_name: string;
  customer_email: string;
  villa_name: string;
  checkin_date: string;
  checkout_date: string;
  created_at: string;
  updated_at: string;

  // Relations
  review?: {
    id: number;
    rating: number;
    comment: string | null;
    is_approved: boolean;
  };
}

export interface BookingTraceListResponse {
  data: BookingTrace[];
  pagination: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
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

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export const bookingTraceApiClient = {
  /**
   * Get traces with pagination and search
   */
  async getTraces(
    page: number = 1,
    perPage: number = 10,
    search?: string
  ): Promise<BookingTraceListResponse> {
    const params = new URLSearchParams({
      page: page.toString(),
      per_page: perPage.toString(),
    });

    if (search) params.append('search', search);

    const response = await apiClient.get<BookingTraceListResponse>(
      `/v1/admin/booking-traces?${params.toString()}`
    );
    return response.data;
  },

  /**
   * Get single trace details
   */
  async getTrace(id: number): Promise<BookingTrace> {
    const response = await apiClient.get<{ data: BookingTrace }>(`/v1/admin/booking-traces/${id}`);
    return response.data.data;
  }
};

export default bookingTraceApiClient;
