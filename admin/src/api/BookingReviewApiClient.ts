import axios, { AxiosInstance } from 'axios';

export interface BookingReview {
  id: number;
  booking_code: string;
  guest_name: string;
  customer_email: string;
  property_id: number;
  villa_name?: string;
  rating: number;
  comment: string | null;
  review_status: 'pending' | 'approved' | 'rejected';
  is_approved: boolean;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface BookingReviewListResponse {
  data: BookingReview[];
  pagination: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

// Create axios instance (reuse this pattern or import from a shared file if exists)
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

export const bookingReviewApiClient = {
  /**
   * Get reviews with pagination and filters
   */
  async getReviews(
    page: number = 1,
    perPage: number = 10,
    filters?: {
      search?: string;
      review_status?: string;
    }
  ): Promise<BookingReviewListResponse> {
    const params = new URLSearchParams({
      page: page.toString(),
      per_page: perPage.toString(),
    });

    if (filters?.search) params.append('search', filters.search);
    if (filters?.review_status) params.append('review_status', filters.review_status);

    const response = await apiClient.get<BookingReviewListResponse>(
      `/v1/admin/booking-reviews?${params.toString()}`
    );
    return response.data;
  },

  /**
   * Get single review
   */
  async getReview(id: number): Promise<BookingReview> {
    const response = await apiClient.get<{ data: BookingReview }>(`/v1/admin/booking-reviews/${id}`);
    return response.data.data;
  },

  /**
   * Update review
   */
  async updateReview(id: number, data: Partial<BookingReview>): Promise<BookingReview> {
    const response = await apiClient.put<{ data: BookingReview }>(`/v1/admin/booking-reviews/${id}`, data);
    return response.data.data;
  },

  /**
   * Delete review
   */
  async deleteReview(id: number): Promise<void> {
    await apiClient.delete(`/v1/admin/booking-reviews/${id}`);
  },

  /**
   * Approve review
   */
  async approveReview(id: number): Promise<BookingReview> {
    const response = await apiClient.post<{ data: BookingReview }>(`/v1/admin/booking-reviews/${id}/approve`);
    return response.data.data;
  },

  /**
   * Reject review
   */
  async rejectReview(id: number): Promise<BookingReview> {
    const response = await apiClient.post<{ data: BookingReview }>(`/v1/admin/booking-reviews/${id}/reject`);
    return response.data.data;
  }
};

export default bookingReviewApiClient;
