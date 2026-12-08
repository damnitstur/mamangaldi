import axios, { AxiosInstance } from 'axios';

export interface GalleryImage {
  id: number;
  property_id: number;
  url: string;
  image_url: string; // backward compatibility
  alt_text: string;
  title: string; // backward compatibility
  category: string;
  description?: string;
  sort_order: number;
  is_featured: boolean;
  is_cover: boolean;
  metadata?: Record<string, any>;
  sizes?: {
    thumbnail?: string;
    medium?: string;
    high?: string;
    original?: string;
  };
  created_at: string;
  updated_at: string;
}

export interface GalleryResponse {
  success: boolean;
  message: string;
  data: {
    villa_id: number;
    total: number;
    images: GalleryImage[];
  };
}

export interface GallerySingleResponse {
  success: boolean;
  message: string;
  data: GalleryImage;
}

export interface GalleryStatsResponse {
  success: boolean;
  message: string;
  data: {
    total: number;
    featured: number;
    cover: number;
    categories: Record<string, number>;
  };
}

export interface GoogleDriveFolder {
  id: string;
  name: string;
}

export interface GoogleDriveFoldersResponse {
  success: boolean;
  message: string;
  data: {
    folders: GoogleDriveFolder[];
    service_account_email: string;
  };
}

export interface GoogleDriveImportResponse {
  success: boolean;
  message: string;
  data: {
    imported_count: number;
    images: GalleryImage[];
  };
}

class GalleryApiClient {
  private api: AxiosInstance;
  private baseURL = import.meta.env.VITE_API_URL || '/api';
  private apiPath = '/v1/admin/villas';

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
   * Get all gallery images for a villa
   */
  async getGallery(villaId: number | string) {
    try {
      const response = await this.api.get<GalleryResponse>(
        `${this.apiPath}/${villaId}/gallery`
      )
      const images = response.data.data.images

      // Ensure data is always array
      const result = Array.isArray(images) ? images : []

      return result
    } catch (error: any) {
      console.error(`[Gallery] Error loading images:`, {
        status: error?.response?.status,
        message: error?.response?.data?.message || error?.message,
        fullError: error?.response?.data || error
      })
      throw error;
    }
  }

  /**
   * Get single gallery image
   */
  async getGalleryImage(villaId: number, imageId: number) {
    try {
      const response = await this.api.get<GallerySingleResponse>(
        `${this.apiPath}/${villaId}/gallery/${imageId}`
      );
      return response.data.data;
    } catch (error) {
      console.error('Error fetching gallery image:', error);
      throw error;
    }
  }

  /**
   * Upload image to gallery
   */
  async uploadGalleryImage(villaId: number, formData: FormData) {
    try {
      const response = await this.api.post<GallerySingleResponse>(
        `${this.apiPath}/${villaId}/gallery/upload`,
        formData,
        {
          timeout: 180000,
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      )
      return response.data.data
    } catch (error: any) {
      console.error(`[Gallery] Error uploading image:`, error?.response?.data || error?.message || error)
      throw error;
    }
  }

  /**
   * Upload multiple images to gallery (converted to WebP on client-side)
   * Supports batch upload with automatic format conversion
   */
  async uploadGalleryImages(villaId: number, formData: FormData) {
    try {
      const response = await this.api.post<any>(
        `${this.apiPath}/${villaId}/gallery/upload`,
        formData,
        {
          timeout: 180000,
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      )
      return response.data
    } catch (error: any) {
      console.error(`[Gallery] Error uploading images:`, error?.response?.data || error?.message || error)
      throw error;
    }
  }

  /**
   * Batch upload multiple photos (each with 4 sizes)
   */
  async batchUploadGallery(villaId: number, formData: FormData) {
    try {
      const response = await this.api.post<any>(
        `${this.apiPath}/${villaId}/gallery/batch-upload`,
        formData,
        {
          timeout: 180000,
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      return response.data;
    } catch (error: any) {
      console.error(`[Gallery] Error batch uploading:`, error?.response?.data || error?.message || error);
      throw error;
    }
  }

  /**
   * Update gallery image metadata
   */
  async updateGalleryImage(
    villaId: number,
    imageId: number,
    data: Partial<GalleryImage>
  ) {
    try {
      const response = await this.api.put<GallerySingleResponse>(
        `${this.apiPath}/${villaId}/gallery/${imageId}`,
        data
      );
      return response.data.data;
    } catch (error) {
      console.error('Error updating gallery image:', error);
      throw error;
    }
  }

  /**
   * Batch update multiple gallery images
   */
  async batchUpdateGalleryImages(
    villaId: number,
    images: Array<Partial<GalleryImage> & { id: number }>
  ) {
    try {
      const response = await this.api.put<any>(
        `${this.apiPath}/${villaId}/gallery/batch-update`,
        { images }
      );
      return response.data.data;
    } catch (error: any) {
      console.error(`[Gallery] Error batch updating images:`, error?.response?.data || error?.message || error);
      throw error;
    }
  }

  /**
   * Delete gallery image
   */
  async deleteGalleryImage(villaId: number, imageId: number) {
    try {
      const response = await this.api.delete(
        `${this.apiPath}/${villaId}/gallery/${imageId}`
      );
      return response.data;
    } catch (error) {
      console.error('Error deleting gallery image:', error);
      throw error;
    }
  }

  /**
   * Batch delete multiple gallery images
   */
  async batchDeleteGalleryImages(villaId: number, imageIds: number[]) {
    try {
      const response = await this.api.post(
        `${this.apiPath}/${villaId}/gallery/batch-delete`,
        { image_ids: imageIds }
      );
      return response.data;
    } catch (error: any) {
      console.error(`[Gallery] Error batch deleting images:`, error?.response?.data || error?.message || error);
      throw error;
    }
  }

  /**
   * Reorder gallery images
   */
  async reorderGallery(villaId: number, imageIds: number[]) {
    try {
      const response = await this.api.post(
        `${this.apiPath}/${villaId}/gallery/reorder`,
        { image_ids: imageIds }
      );
      return response.data;
    } catch (error) {
      console.error('Error reordering gallery:', error);
      throw error;
    }
  }

  /**
   * Get gallery statistics
   */
  async getGalleryStats(villaId: number) {
    try {
      const response = await this.api.get<GalleryStatsResponse>(
        `${this.apiPath}/${villaId}/gallery/stats`
      );
      return response.data.data;
    } catch (error) {
      console.error('Error fetching gallery stats:', error);
      throw error;
    }
  }

  /**
   * List Google Drive folders
   */
  async listGoogleDriveFolders() {
    try {
      const response = await this.api.get<GoogleDriveFoldersResponse>(
        '/v1/admin/gallery/google-drive/folders'
      );
      return response.data.data;
    } catch (error: any) {
      console.error('[GoogleDrive] Error listing folders:', error?.response?.data || error?.message || error);
      throw error;
    }
  }

  /**
   * Import images from Google Drive folder
   */
  async importFromGoogleDrive(villaId: number, folderId: string) {
    try {
      const response = await this.api.post<GoogleDriveImportResponse>(
        '/v1/admin/gallery/google-drive/import',
        {
          villa_id: villaId,
          property_id: villaId,
          folder_id: folderId,
        }
      );
      return response.data.data;
    } catch (error: any) {
      console.error('[GoogleDrive] Error importing:', error?.response?.data || error?.message || error);
      throw error;
    }
  }

  /**
   * Trigger Next.js API cache revalidation
   * Clears cached responses so next requests fetch fresh data
   */
  async triggerRevalidate(type: 'gallery' | 'villas' | 'all' = 'gallery') {
    try {
      const response = await this.api.post('/admin/revalidate', { type });
      console.log(`[Cache] Revalidation triggered for: ${type}`, response.data);
      return response.data;
    } catch (error: any) {
      console.warn(`[Cache] Revalidation failed for ${type}:`, error?.response?.data || error?.message || error);
      throw error;
    }
  }
}

export const galleryApiClient = new GalleryApiClient();
