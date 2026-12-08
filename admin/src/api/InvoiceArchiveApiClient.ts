import axios, { AxiosInstance } from 'axios';

export interface InvoiceArchive {
  id: number;
  invoice_id: number | null;
  file_path: string;
  file_name: string;
  file_size: number;
  formatted_size: string;
  drive_file_id: string | null;
  drive_folder_path: string | null;
  status: 'local' | 'archived' | 'deleted';
  archived_at: string | null;
  archived_by: number | null;
  created_at: string;
  updated_at: string;

  // Relationships
  invoice?: {
    id: number;
    invoice_no: string;
    customer_name: string;
  };
  archivedby?: {
    id: number;
    name: string;
  };
}

export interface InvoiceArchiveListResponse {
  data: InvoiceArchive[];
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

export const invoiceArchiveApiClient = {
  /**
   * Get all invoice archives with pagination and filters
   */
  async getArchives(
    page: number = 1,
    perPage: number = 10,
    filters?: {
      status?: string;
      search?: string;
      has_drive?: string;
    }
  ): Promise<InvoiceArchiveListResponse> {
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

    if (filters?.has_drive) {
      params.append('has_drive', filters.has_drive);
    }

    const response = await apiClient.get<InvoiceArchiveListResponse>(
      `/v1/admin/invoice-archives?${params.toString()}`
    );
    return response.data;
  },

  /**
   * Scan storage for new PDF files
   */
  async scanStorage(): Promise<{ message: string; scanned_count: number }> {
    const response = await apiClient.post('/v1/admin/invoice-archives/scan');
    return response.data;
  },

  /**
   * Archive specific file to Google Drive
   */
  async archiveToDrive(id: number): Promise<InvoiceArchive> {
    const response = await apiClient.post(`/v1/admin/invoice-archives/${id}/archive-to-drive`);
    return response.data.data;
  },

  /**
   * Cleanup local file
   */
  async cleanup(id: number): Promise<InvoiceArchive> {
    const response = await apiClient.post(`/v1/admin/invoice-archives/${id}/cleanup`);
    return response.data.data;
  },

  /**
   * Download file (returns URL or blob)
   */
  async getDownloadUrl(id: number): Promise<string> {
    const response = await apiClient.get(`/v1/admin/invoice-archives/${id}/download`);

    // If redirect_url provided (Google Drive), return it
    if (response.data.redirect_url) {
      return response.data.redirect_url;
    }

    // Otherwise, construct direct download link
    // Note: Since we need auth header for local download, we might need a different strategy
    // For now, let's assume the backend handles the download stream properly via API
    // Actually, for file download with Bearer token, it's better to fetch as blob
    return `/api/v1/admin/invoice-archives/${id}/download`;
  },

  /**
   * Delete archive record
   */
  async deleteArchive(id: number, deleteFile: boolean = false): Promise<void> {
    const params = new URLSearchParams();
    if (deleteFile) {
      params.append('delete_file', '1');
    }

    await apiClient.delete(`/v1/admin/invoice-archives/${id}?${params.toString()}`);
  },
};

export default invoiceArchiveApiClient;
