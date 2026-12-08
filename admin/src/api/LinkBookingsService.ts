import axios, { AxiosInstance } from 'axios';
import { BookingLink, BookingLinkListResponse, AvailabilityCheckRequest, AvailabilityResult, GenerateLinkRequest, GenerateLinkResponse, RegenerateTokenRequest, RegenerateTokenResponse, BookingLinkPricing, CalculateSuggestionRequest, CalculateSuggestionResponse, CreatePricingRequest, CreatePricingResponse } from '@/types/booking-link';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export class LinkBookingsService {
  private axios: AxiosInstance;

  constructor() {
    this.axios = axios.create({
      baseURL: `${API_BASE_URL}/v1/admin`,
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    });

    // Add token to all requests
    this.axios.interceptors.request.use((config) => {
      const token = localStorage.getItem('auth_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Handle errors
    this.axios.interceptors.response.use(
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
   * Set authorization token for all requests
   */
  setToken(token: string): void {
    this.axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }

  /**
   * Get all booking links for current user
   */
  async getBookingLinks(page = 1, perPage = 20, search = '', uniqueVillas = false): Promise<BookingLinkListResponse> {
    try {
      const params: Record<string, any> = {
        page,
        per_page: perPage,
      };

      if (search) {
        params.search = search;
      }
      
      if (uniqueVillas) {
        params.unique_villas = true;
      }

      const response = await this.axios.get<BookingLinkListResponse>('/booking-links', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching booking links:', error);
      throw error;
    }
  }

  /**
   * Get single booking link details
   */
  async getBookingLink(id: number): Promise<BookingLink> {
    try {
      const response = await this.axios.get<BookingLink>(`/booking-links/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching booking link ${id}:`, error);
      throw error;
    }
  }

  /**
   * Regenerate token for a booking link
   */
  async regenerateToken(id: number, data: RegenerateTokenRequest): Promise<RegenerateTokenResponse> {
    try {
      const response = await this.axios.post<RegenerateTokenResponse>(
        `/booking-links/${id}/regenerate`,
        data
      );
      return response.data;
    } catch (error) {
      console.error(`Error regenerating token for booking link ${id}:`, error);
      throw error;
    }
  }

  /**
   * Check villa availability for a date range
   */
  async checkAvailability(data: AvailabilityCheckRequest): Promise<AvailabilityResult> {
    try {
      const response = await this.axios.post<AvailabilityResult>('/booking-links/check-availability', data);
      return response.data;
    } catch (error) {
      console.error('Error checking availability:', error);
      throw error;
    }
  }

  /**
   * Generate links for multiple villas
   */
  async generateMultipleLinks(data: GenerateLinkRequest): Promise<GenerateLinkResponse> {
    try {
      const response = await this.axios.post<GenerateLinkResponse>('/booking-links/generate-multiple', data);
      return response.data;
    } catch (error) {
      console.error('Error generating multiple links:', error);
      throw error;
    }
  }

  /**
   * Toggle booking link active status
   */
  async toggleActive(id: number, isActive: boolean): Promise<BookingLink> {
    try {
      const response = await this.axios.patch<BookingLink>(`/booking-links/${id}`, {
        is_active: isActive,
      });
      return response.data;
    } catch (error) {
      console.error(`Error toggling link ${id}:`, error);
      throw error;
    }
  }

  /**
   * Delete a booking link
   */
  async deleteBookingLink(id: number): Promise<{ success: boolean }> {
    try {
      const response = await this.axios.delete<{ success: boolean }>(`/booking-links/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Error deleting booking link ${id}:`, error);
      throw error;
    }
  }

  /**
   * Bulk regenerate tokens
   */
  async bulkRegenerateTokens(ids: number[]): Promise<{ success: boolean; count: number }> {
    try {
      const response = await this.axios.post<{ success: boolean; count: number }>(
        '/booking-links/bulk-regenerate',
        { ids }
      );
      return response.data;
    } catch (error) {
      console.error('Error bulk regenerating tokens:', error);
      throw error;
    }
  }

  /**
   * Copy booking links (for display purposes)
   */
  async copyBookingLinks(ids: number[]): Promise<{ links: Array<{ villa_name: string; url: string }> }> {
    try {
      const response = await this.axios.post<{ links: Array<{ villa_name: string; url: string }> }>(
        '/booking-links/copy',
        { ids }
      );
      return response.data;
    } catch (error) {
      console.error('Error copying booking links:', error);
      throw error;
    }
  }

  /**
   * Calculate smart price suggestion for fixed pricing
   * Works with or without existing booking link
   */
  async calculatePricingSuggestion(linkId: number | undefined, data: CalculateSuggestionRequest): Promise<CalculateSuggestionResponse> {
    try {
      // If no link ID, use endpoint that doesn't require existing booking link
      const endpoint = linkId
        ? `/booking-links/${linkId}/pricing/calculate-suggestion`
        : `/booking-links/pricing/calculate-suggestion`;

      const response = await this.axios.post<CalculateSuggestionResponse>(
        endpoint,
        data
      );
      return response.data;
    } catch (error) {
      console.error(`Error calculating pricing suggestion:`, error);
      throw error;
    }
  }

  /**
   * Get all pricing records for a booking link
   */
  async getBookingLinkPricings(linkId: number): Promise<BookingLinkPricing[]> {
    try {
      const response = await this.axios.get<{ success: boolean; data: BookingLinkPricing[] }>(
        `/booking-links/${linkId}/pricing`
      );
      return response.data.data;
    } catch (error) {
      console.error(`Error fetching pricing for link ${linkId}:`, error);
      throw error;
    }
  }

  /**
   * Get single pricing record
   */
  async getBookingLinkPricing(linkId: number, priceId: number): Promise<BookingLinkPricing> {
    try {
      const response = await this.axios.get<{ success: boolean; data: BookingLinkPricing }>(
        `/booking-links/${linkId}/pricing/${priceId}`
      );
      return response.data.data;
    } catch (error) {
      console.error(`Error fetching pricing ${priceId}:`, error);
      throw error;
    }
  }

  /**
   * Create new fixed pricing for booking link
   */
  async createBookingLinkPricing(linkId: number, data: CreatePricingRequest): Promise<CreatePricingResponse> {
    try {
      const response = await this.axios.post<CreatePricingResponse>(
        `/booking-links/${linkId}/pricing`,
        data
      );
      return response.data;
    } catch (error) {
      console.error(`Error creating pricing for link ${linkId}:`, error);
      throw error;
    }
  }

  /**
   * Update pricing record
   */
  async updateBookingLinkPricing(linkId: number, priceId: number, data: Partial<CreatePricingRequest>): Promise<CreatePricingResponse> {
    try {
      const response = await this.axios.patch<CreatePricingResponse>(
        `/booking-links/${linkId}/pricing/${priceId}`,
        data
      );
      return response.data;
    } catch (error) {
      console.error(`Error updating pricing ${priceId}:`, error);
      throw error;
    }
  }

  /**
   * Delete pricing record
   */
  async deleteBookingLinkPricing(linkId: number, priceId: number): Promise<{ success: boolean; message: string }> {
    try {
      const response = await this.axios.delete<{ success: boolean; message: string }>(
        `/booking-links/${linkId}/pricing/${priceId}`
      );
      return response.data;
    } catch (error) {
      console.error(`Error deleting pricing ${priceId}:`, error);
      throw error;
    }
  }
}

export const linkBookingsService = new LinkBookingsService();
